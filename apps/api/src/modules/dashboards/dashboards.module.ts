import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  Module,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { LedgerDirection, ProductStatus, SubscriptionPlan, SubscriptionStatus, UserRole } from '@prisma/client';
import Decimal from 'decimal.js';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import { AuthenticatedUser, CurrentUser, Public, Roles } from '../../common/decorators/auth.decorators';

@Injectable()
export class DashboardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getPublicLandingData() {
    const [skills, workshops, featuredProducts, exhibitions, statsCounts] = await Promise.all([
      this.prisma.skill.findMany({ take: 8, orderBy: { createdAt: 'asc' } }),
      this.prisma.workshop.findMany({
        where: { status: { in: ['PUBLISHED', 'IN_PROGRESS'] } },
        take: 4,
        include: {
          skill: { select: { titleAr: true, category: true } },
          trainer: { select: { arabicName: true, displayName: true } },
          institution: { select: { nameAr: true, city: true } },
        },
        orderBy: { startDate: 'asc' },
      }),
      this.prisma.product.findMany({
        where: { status: ProductStatus.PUBLISHED },
        take: 6,
        include: {
          cost: { select: { sellingPrice: true } },
          student: { select: { displayName: true } },
          institution: { select: { nameAr: true, city: true } },
        },
        orderBy: [{ featured: 'desc' }, { soldCount: 'desc' }],
      }),
      this.prisma.exhibition.findMany({
        take: 2,
        include: { institution: { select: { nameAr: true, city: true } } },
        orderBy: { startDate: 'asc' },
      }),
      Promise.all([
        this.prisma.user.count({ where: { role: UserRole.STUDENT } }),
        this.prisma.workshop.count(),
        this.prisma.product.count({ where: { status: ProductStatus.PUBLISHED } }),
        this.prisma.institution.count(),
      ]),
    ]);

    return {
      skills,
      workshops,
      featuredProducts,
      exhibitions,
      stats: {
        studentsCount: statsCounts[0],
        workshopsCount: statsCounts[1],
        publishedProductsCount: statsCounts[2],
        institutionsCount: statsCounts[3],
      },
    };
  }

  async getStudentDashboard(user: AuthenticatedUser) {
    const [
      profile,
      enrollments,
      products,
      recentOrderItems,
      credits,
      debits,
      certificates,
      achievements,
      portfolio,
      notifications,
      recommendedWorkshops,
      upcomingExhibitions,
    ] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: user.id },
        select: {
          id: true,
          email: true,
          arabicName: true,
          englishName: true,
          displayName: true,
          avatarUrl: true,
          studentProfile: true,
          institution: true,
        },
      }),
      this.prisma.enrollment.findMany({
        where: { studentId: user.id },
        include: {
          workshop: {
            include: {
              skill: { select: { id: true, titleAr: true, category: true } },
              trainer: { select: { arabicName: true, displayName: true } },
              lessons: { orderBy: { orderIndex: 'asc' } },
            },
          },
        },
        orderBy: { enrolledAt: 'desc' },
      }),
      this.prisma.product.findMany({
        where: { studentId: user.id },
        include: { cost: true, approvals: { orderBy: { createdAt: 'desc' }, take: 1 } },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.orderItem.findMany({
        where: { studentId: user.id },
        include: {
          product: { select: { titleAr: true, primaryImageUrl: true } },
          order: { select: { orderNumber: true, status: true, createdAt: true } },
        },
        orderBy: { order: { createdAt: 'desc' } },
        take: 10,
      }),
      this.prisma.financialLedger.aggregate({
        where: { userId: user.id, direction: LedgerDirection.CREDIT },
        _sum: { amount: true },
      }),
      this.prisma.financialLedger.aggregate({
        where: { userId: user.id, direction: LedgerDirection.DEBIT },
        _sum: { amount: true },
      }),
      this.prisma.certificate.findMany({
        where: { studentId: user.id },
        include: { workshop: { select: { titleAr: true } }, institution: { select: { nameAr: true } } },
      }),
      this.prisma.studentAchievement.findMany({
        where: { studentId: user.id },
        include: { achievement: true },
      }),
      this.prisma.portfolio.findUnique({ where: { studentId: user.id } }),
      this.prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      this.prisma.workshop.findMany({
        where: {
          institutionId: user.institutionId || undefined,
          status: { in: ['PUBLISHED', 'IN_PROGRESS'] },
          enrollments: { none: { studentId: user.id } },
        },
        include: {
          skill: { select: { titleAr: true, category: true } },
          trainer: { select: { displayName: true } },
        },
        take: 3,
      }),
      this.prisma.exhibition.findMany({
        where: { institutionId: user.institutionId || undefined },
        include: { registrations: { where: { studentId: user.id } } },
        take: 2,
      }),
    ]);

    const totalEarned = new Decimal(credits._sum.amount?.toString() || '0');
    const totalWithdrawn = new Decimal(debits._sum.amount?.toString() || '0');
    const availableBalance = totalEarned.minus(totalWithdrawn).toDecimalPlaces(2);

    const activeWorkshop = enrollments.find((e) => e.status === 'ACTIVE') || enrollments[0] || null;
    const completedWorkshops = enrollments.filter((e) => e.status === 'COMPLETED').length;
    const publishedProducts = products.filter((p) => p.status === 'PUBLISHED');
    const awaitingApproval = products.filter((p) => p.status === 'SUBMITTED');
    const draftProducts = products.filter((p) => p.status === 'DRAFT' || p.status === 'REVISION_REQUESTED');

    return {
      profile,
      stats: {
        enrolledWorkshopsCount: enrollments.length,
        completedWorkshopsCount: completedWorkshops,
        publishedProductsCount: publishedProducts.length,
        awaitingApprovalCount: awaitingApproval.length,
        draftProductsCount: draftProducts.length,
        totalEarned: totalEarned.toFixed(2),
        availableBalance: availableBalance.toFixed(2),
        certificatesCount: certificates.length,
        achievementsCount: achievements.length,
      },
      activeWorkshop,
      enrollments,
      products,
      recentOrderItems,
      certificates,
      achievements,
      portfolio,
      notifications,
      recommendedWorkshops,
      upcomingExhibitions,
    };
  }

  async getTrainerDashboard(user: AuthenticatedUser) {
    if (!user.institutionId) throw new ForbiddenException('المؤسسة غير محددة');

    const [workshops, pendingApprovals, pendingSubmissions, students] = await Promise.all([
      this.prisma.workshop.findMany({
        where: { institutionId: user.institutionId, ...(user.role === UserRole.TRAINER ? { trainerId: user.id } : {}) },
        include: {
          skill: { select: { titleAr: true } },
          lessons: { orderBy: { orderIndex: 'asc' } },
          enrollments: {
            include: {
              student: { select: { id: true, arabicName: true, email: true, avatarUrl: true } },
            },
          },
        },
      }),
      this.prisma.product.findMany({
        where: { institutionId: user.institutionId, status: ProductStatus.SUBMITTED },
        include: {
          cost: true,
          student: { select: { id: true, arabicName: true, displayName: true } },
          skill: { select: { titleAr: true } },
        },
        orderBy: { updatedAt: 'asc' },
      }),
      this.prisma.assignmentSubmission.findMany({
        where: {
          status: 'SUBMITTED',
          assignment: { workshop: { institutionId: user.institutionId } },
        },
        include: {
          student: { select: { arabicName: true } },
          assignment: { include: { workshop: { select: { titleAr: true } } } },
        },
      }),
      this.prisma.user.findMany({
        where: { institutionId: user.institutionId, role: UserRole.STUDENT },
        select: {
          id: true,
          arabicName: true,
          email: true,
          avatarUrl: true,
          studentProfile: { select: { educationStage: true, gradeOrFaculty: true } },
          _count: { select: { enrollments: true, products: true } },
        },
      }),
    ]);

    return { workshops, pendingApprovals, pendingSubmissions, students };
  }

  async getInstitutionDashboard(user: AuthenticatedUser) {
    if (!user.institutionId) throw new ForbiddenException('المؤسسة غير محددة');
    const instId = user.institutionId;

    const [institution, students, trainers, workshops, products, orders, exhibitions, withdrawals] =
      await Promise.all([
        this.prisma.institution.findUnique({ where: { id: instId }, include: { subscription: true } }),
        this.prisma.user.findMany({
          where: { institutionId: instId, role: UserRole.STUDENT },
          select: {
            id: true,
            arabicName: true,
            email: true,
            studentProfile: true,
            _count: { select: { enrollments: true, products: true } },
          },
        }),
        this.prisma.user.findMany({
          where: { institutionId: instId, role: UserRole.TRAINER },
          select: {
            id: true,
            arabicName: true,
            email: true,
            trainerProfile: true,
            _count: { select: { taughtWorkshops: true } },
          },
        }),
        this.prisma.workshop.findMany({
          where: { institutionId: instId },
          include: { trainer: { select: { arabicName: true } }, skill: { select: { titleAr: true } } },
        }),
        this.prisma.product.findMany({
          where: { institutionId: instId },
          include: { cost: true, student: { select: { arabicName: true } } },
          orderBy: { updatedAt: 'desc' },
        }),
        this.prisma.orderItem.findMany({
          where: { institutionId: instId },
          include: {
            order: { select: { orderNumber: true, status: true, createdAt: true } },
            product: { select: { titleAr: true } },
            student: { select: { arabicName: true } },
          },
          orderBy: { order: { createdAt: 'desc' } },
        }),
        this.prisma.exhibition.findMany({
          where: { institutionId: instId },
          include: { _count: { select: { registrations: true } } },
        }),
        this.prisma.withdrawalRequest.findMany({
          where: { institutionId: instId },
          include: { user: { select: { arabicName: true } } },
          orderBy: { createdAt: 'desc' },
        }),
      ]);

    return {
      institution,
      students,
      trainers,
      workshops,
      products,
      orders,
      exhibitions,
      withdrawals,
    };
  }

  async updateInstitutionSettings(
    user: AuthenticatedUser,
    body: {
      nameAr?: string;
      city?: string;
      studentSharePct?: number;
      institutionSharePct?: number;
      platformFeePct?: number;
    },
  ) {
    if (!user.institutionId) throw new ForbiddenException('المؤسسة غير محددة');
    if (
      body.studentSharePct !== undefined &&
      body.institutionSharePct !== undefined &&
      body.platformFeePct !== undefined
    ) {
      const sum = new Decimal(body.studentSharePct)
        .plus(body.institutionSharePct)
        .plus(body.platformFeePct);
      if (!sum.equals(100)) {
        throw new ForbiddenException('يجب أن يساوي مجموع نسب تقاسم العائد 100%');
      }
    }

    const updated = await this.prisma.institution.update({
      where: { id: user.institutionId },
      data: {
        ...(body.nameAr ? { nameAr: body.nameAr } : {}),
        ...(body.city ? { city: body.city } : {}),
        ...(body.studentSharePct !== undefined ? { studentSharePct: new Decimal(body.studentSharePct) } : {}),
        ...(body.institutionSharePct !== undefined ? { institutionSharePct: new Decimal(body.institutionSharePct) } : {}),
        ...(body.platformFeePct !== undefined ? { platformFeePct: new Decimal(body.platformFeePct) } : {}),
      },
    });

    await this.audit.log({
      actorId: user.id,
      actorRole: user.role,
      institutionId: user.institutionId,
      action: 'INSTITUTION_SETTINGS_UPDATED',
      entityType: 'Institution',
      entityId: user.institutionId,
      metadata: body,
    });

    return updated;
  }

  async getSuperAdminDashboard() {
    const [institutions, users, workshops, products, orders, auditLogs] = await Promise.all([
      this.prisma.institution.findMany({
        include: {
          subscription: true,
          _count: { select: { users: true, workshops: true, products: true, exhibitions: true } },
        },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.user.findMany({
        select: {
          id: true,
          email: true,
          arabicName: true,
          role: true,
          isActive: true,
          institution: { select: { nameAr: true } },
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.workshop.findMany({
        include: { institution: { select: { nameAr: true } }, trainer: { select: { arabicName: true } } },
      }),
      this.prisma.product.findMany({
        include: {
          cost: true,
          institution: { select: { nameAr: true } },
          student: { select: { arabicName: true } },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.order.findMany({
        include: { customer: { select: { arabicName: true } }, items: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.auditLog.findMany({
        include: { actor: { select: { arabicName: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
    ]);

    return { institutions, users, workshops, products, orders, auditLogs };
  }

  async createInstitution(
    body: {
      slug: string;
      nameAr: string;
      nameEn: string;
      type: string;
      city: string;
      plan?: SubscriptionPlan;
    },
    user: AuthenticatedUser,
  ) {
    const plan = body.plan || SubscriptionPlan.GROWTH;
    const price = plan === SubscriptionPlan.ENTERPRISE ? '9500.00' : plan === SubscriptionPlan.GROWTH ? '4500.00' : '1800.00';

    const inst = await this.prisma.institution.create({
      data: {
        slug: body.slug,
        nameAr: body.nameAr,
        nameEn: body.nameEn,
        type: body.type,
        city: body.city,
        subscription: {
          create: {
            plan,
            monthlyPrice: new Decimal(price),
            maxStudents: plan === SubscriptionPlan.ENTERPRISE ? 2500 : plan === SubscriptionPlan.GROWTH ? 600 : 150,
            status: SubscriptionStatus.ACTIVE,
            currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          },
        },
      },
      include: { subscription: true },
    });

    await this.audit.log({
      actorId: user.id,
      actorRole: user.role,
      institutionId: inst.id,
      action: 'INSTITUTION_CREATED',
      entityType: 'Institution',
      entityId: inst.id,
    });

    return inst;
  }
}

@ApiTags('Dashboards & Multi-Tenancy')
@Controller()
export class DashboardsController {
  constructor(private readonly dashboardsService: DashboardsService) {}

  @Public()
  @Get('public/home')
  publicHome() {
    return this.dashboardsService.getPublicLandingData();
  }

  @ApiBearerAuth()
  @Roles(UserRole.STUDENT)
  @Get('dashboards/student')
  student(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboardsService.getStudentDashboard(user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TRAINER, UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Get('dashboards/trainer')
  trainer(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboardsService.getTrainerDashboard(user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Get('dashboards/institution')
  institution(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboardsService.getInstitutionDashboard(user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Patch('institutions/settings')
  updateInstSettings(@CurrentUser() user: AuthenticatedUser, @Body() body: any) {
    return this.dashboardsService.updateInstitutionSettings(user, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN)
  @Get('dashboards/super-admin')
  superAdmin() {
    return this.dashboardsService.getSuperAdminDashboard();
  }

  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN)
  @Post('institutions')
  createInstitution(@Body() body: any, @CurrentUser() user: AuthenticatedUser) {
    return this.dashboardsService.createInstitution(body, user);
  }
}

@Module({
  controllers: [DashboardsController],
  providers: [DashboardsService],
})
export class DashboardsModule {}
