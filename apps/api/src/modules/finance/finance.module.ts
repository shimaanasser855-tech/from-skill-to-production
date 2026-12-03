import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { LedgerDirection, LedgerEntryType, UserRole, WithdrawalStatus } from '@prisma/client';
import Decimal from 'decimal.js';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import { AuthenticatedUser, CurrentUser, Roles } from '../../common/decorators/auth.decorators';

@Injectable()
export class FinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getStudentSummary(studentId: string) {
    const credits = await this.prisma.financialLedger.aggregate({
      where: { userId: studentId, direction: LedgerDirection.CREDIT },
      _sum: { amount: true },
    });
    const debits = await this.prisma.financialLedger.aggregate({
      where: { userId: studentId, direction: LedgerDirection.DEBIT },
      _sum: { amount: true },
    });

    const totalEarned = new Decimal(credits._sum.amount?.toString() || '0');
    const totalWithdrawn = new Decimal(debits._sum.amount?.toString() || '0');
    const availableBalance = totalEarned.minus(totalWithdrawn).toDecimalPlaces(2);

    const ledger = await this.prisma.financialLedger.findMany({
      where: { userId: studentId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    const withdrawals = await this.prisma.withdrawalRequest.findMany({
      where: { userId: studentId },
      orderBy: { createdAt: 'desc' },
    });

    return {
      totalEarned: totalEarned.toFixed(2),
      totalWithdrawn: totalWithdrawn.toFixed(2),
      availableBalance: availableBalance.toFixed(2),
      ledger,
      withdrawals,
    };
  }

  async getInstitutionFinance(institutionId: string) {
    const inst = await this.prisma.institution.findUnique({ where: { id: institutionId } });
    if (!inst) throw new NotFoundException('المؤسسة غير موجودة');

    const orderItems = await this.prisma.orderItem.findMany({
      where: { institutionId, order: { status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] } } },
    });

    let grossSales = new Decimal(0);
    let studentEarnings = new Decimal(0);
    let institutionShare = new Decimal(0);
    let platformFees = new Decimal(0);

    for (const item of orderItems) {
      grossSales = grossSales.plus(item.lineTotal.toString());
      studentEarnings = studentEarnings.plus(item.studentEarning.toString());
      institutionShare = institutionShare.plus(item.institutionEarning.toString());
      platformFees = platformFees.plus(item.platformFee.toString());
    }

    const ledger = await this.prisma.financialLedger.findMany({
      where: { institutionId },
      include: { user: { select: { arabicName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const withdrawals = await this.prisma.withdrawalRequest.findMany({
      where: { institutionId },
      include: { user: { select: { arabicName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return {
      institution: inst,
      grossSales: grossSales.toFixed(2),
      studentEarnings: studentEarnings.toFixed(2),
      institutionShare: institutionShare.toFixed(2),
      platformFees: platformFees.toFixed(2),
      ledger,
      withdrawals,
    };
  }

  async getPlatformFinance() {
    const orderItems = await this.prisma.orderItem.findMany({
      where: { order: { status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] } } },
    });
    let grossVolume = new Decimal(0);
    let platformRevenue = new Decimal(0);
    let totalStudentPayouts = new Decimal(0);
    let totalInstitutionPayouts = new Decimal(0);

    for (const item of orderItems) {
      grossVolume = grossVolume.plus(item.lineTotal.toString());
      platformRevenue = platformRevenue.plus(item.platformFee.toString());
      totalStudentPayouts = totalStudentPayouts.plus(item.studentEarning.toString());
      totalInstitutionPayouts = totalInstitutionPayouts.plus(item.institutionEarning.toString());
    }

    const ledger = await this.prisma.financialLedger.findMany({
      include: {
        institution: { select: { nameAr: true } },
        user: { select: { arabicName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return {
      grossVolume: grossVolume.toFixed(2),
      platformRevenue: platformRevenue.toFixed(2),
      totalStudentPayouts: totalStudentPayouts.toFixed(2),
      totalInstitutionPayouts: totalInstitutionPayouts.toFixed(2),
      ledger,
    };
  }

  async requestWithdrawal(
    user: AuthenticatedUser,
    body: { amount: number | string; method: string; accountDetails: string },
  ) {
    if (!user.institutionId) throw new ForbiddenException('المؤسسة غير محددة');
    const reqAmount = new Decimal(body.amount || 0).toDecimalPlaces(2);
    if (reqAmount.lte(0)) throw new BadRequestException('مبلغ السحب يجب أن يكون أكبر من صفر');

    const summary = await this.getStudentSummary(user.id);
    const available = new Decimal(summary.availableBalance);
    if (reqAmount.gt(available)) {
      throw new BadRequestException('المبلغ المطلوب يتجاوز الرصيد المتاح للسحب');
    }

    return this.prisma.$transaction(async (tx) => {
      const wr = await tx.withdrawalRequest.create({
        data: {
          userId: user.id,
          institutionId: user.institutionId!,
          amount: reqAmount,
          method: body.method || 'INSTAPAY',
          accountDetails: body.accountDetails,
          status: WithdrawalStatus.PENDING,
        },
      });

      const nextBal = available.minus(reqAmount).toDecimalPlaces(2);
      await tx.financialLedger.create({
        data: {
          transactionRef: `WD-${Date.now()}`,
          institutionId: user.institutionId,
          userId: user.id,
          entryType: LedgerEntryType.WITHDRAWAL_REQUEST,
          direction: LedgerDirection.DEBIT,
          amount: reqAmount,
          balanceAfter: nextBal,
          descriptionAr: `طلب سحب أرباح (${body.method || 'INSTAPAY'})`,
        },
      });

      return wr;
    });
  }

  async processWithdrawal(id: string, status: WithdrawalStatus, user: AuthenticatedUser) {
    const wr = await this.prisma.withdrawalRequest.findUnique({ where: { id } });
    if (!wr) throw new NotFoundException('طلب السحب غير موجود');
    if (user.role !== UserRole.SUPER_ADMIN && wr.institutionId !== user.institutionId) {
      throw new ForbiddenException('غير مصرح');
    }

    const updated = await this.prisma.withdrawalRequest.update({
      where: { id },
      data: { status, processedById: user.id, processedAt: new Date() },
    });

    await this.audit.log({
      actorId: user.id,
      actorRole: user.role,
      institutionId: wr.institutionId,
      action: `WITHDRAWAL_${status}`,
      entityType: 'WithdrawalRequest',
      entityId: id,
    });

    return updated;
  }
}

@ApiTags('Finance')
@ApiBearerAuth()
@Controller('finance')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Roles(UserRole.STUDENT)
  @Get('student')
  studentFinance(@CurrentUser() user: AuthenticatedUser) {
    return this.financeService.getStudentSummary(user.id);
  }

  @Roles(UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Get('institution')
  institutionFinance(@CurrentUser() user: AuthenticatedUser) {
    if (!user.institutionId) throw new ForbiddenException('المؤسسة غير محددة');
    return this.financeService.getInstitutionFinance(user.institutionId);
  }

  @Roles(UserRole.SUPER_ADMIN)
  @Get('platform')
  platformFinance() {
    return this.financeService.getPlatformFinance();
  }

  @Roles(UserRole.STUDENT)
  @Post('withdrawals')
  withdraw(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { amount: number | string; method: string; accountDetails: string },
  ) {
    return this.financeService.requestWithdrawal(user, body);
  }

  @Roles(UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Patch('withdrawals/:id')
  processWithdrawal(
    @Param('id') id: string,
    @Body('status') status: WithdrawalStatus,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.financeService.processWithdrawal(id, status, user);
  }
}

@Module({
  controllers: [FinanceController],
  providers: [FinanceService],
  exports: [FinanceService],
})
export class FinanceModule {}
