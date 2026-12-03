import {
  BadRequestException,
  Body,
  ConflictException,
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
import {
  DeliveryMode,
  ExhibitionRegistrationStatus,
  ExhibitionStatus,
  ProductStatus,
  UserRole,
} from '@prisma/client';
import Decimal from 'decimal.js';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser, CurrentUser, Public, Roles } from '../../common/decorators/auth.decorators';

@Injectable()
export class ExhibitionsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user?: AuthenticatedUser) {
    const where: any =
      user && (user.role === UserRole.INSTITUTION_ADMIN || user.role === UserRole.TRAINER) && user.institutionId
        ? { institutionId: user.institutionId }
        : {};

    return this.prisma.exhibition.findMany({
      where,
      include: {
        institution: { select: { id: true, nameAr: true, city: true } },
        registrations: {
          include: {
            student: { select: { id: true, arabicName: true, displayName: true } },
            product: {
              select: {
                id: true,
                titleAr: true,
                primaryImageUrl: true,
                cost: { select: { sellingPrice: true } },
              },
            },
          },
        },
      },
      orderBy: { startDate: 'asc' },
    });
  }

  async create(body: any, user: AuthenticatedUser) {
    const institutionId = user.role === UserRole.SUPER_ADMIN ? body.institutionId : user.institutionId;
    if (!institutionId) throw new ForbiddenException('المؤسسة غير محددة');

    return this.prisma.exhibition.create({
      data: {
        institutionId,
        titleAr: body.titleAr,
        descriptionAr: body.descriptionAr,
        locationAr: body.locationAr,
        exhibitionType: body.exhibitionType || DeliveryMode.HYBRID,
        startDate: new Date(body.startDate),
        endDate: new Date(body.endDate),
        status: ExhibitionStatus.OPEN,
        bannerImageUrl: body.bannerImageUrl || '/images/exhibition-booth.jpg',
        totalBooths: Number(body.totalBooths || 24),
      },
    });
  }

  async registerProduct(
    exhibitionId: string,
    body: { productId: string; unitsReserved?: number },
    user: AuthenticatedUser,
  ) {
    const exhibition = await this.prisma.exhibition.findUnique({ where: { id: exhibitionId } });
    if (!exhibition) throw new NotFoundException('المعرض غير موجود');
    if (user.institutionId !== exhibition.institutionId) {
      throw new ForbiddenException('يمكنك التسجيل في معارض مؤسستك فقط');
    }

    const product = await this.prisma.product.findUnique({ where: { id: body.productId } });
    if (!product || product.studentId !== user.id) {
      throw new ForbiddenException('المنتج غير موجود أو لا يخصك');
    }
    if (product.status !== ProductStatus.APPROVED && product.status !== ProductStatus.PUBLISHED) {
      throw new BadRequestException('يجب اعتماد المنتج قبل حجز جناح بالمعرض');
    }

    const existing = await this.prisma.exhibitionRegistration.findUnique({
      where: {
        exhibitionId_studentId_productId: {
          exhibitionId,
          studentId: user.id,
          productId: body.productId,
        },
      },
    });
    if (existing) throw new ConflictException('تم تسجيل هذا المنتج في المعرض بالفعل');

    const count = await this.prisma.exhibitionRegistration.count({ where: { exhibitionId } });
    const boothCode = `B-${String(count + 1).padStart(2, '0')}`;

    return this.prisma.exhibitionRegistration.create({
      data: {
        exhibitionId,
        studentId: user.id,
        productId: body.productId,
        boothCode,
        status: ExhibitionRegistrationStatus.CONFIRMED,
        unitsReserved: Math.max(1, Number(body.unitsReserved || 5)),
      },
      include: { product: true },
    });
  }

  async updateRegistration(
    regId: string,
    body: { status?: ExhibitionRegistrationStatus; unitsSold?: number },
    user: AuthenticatedUser,
  ) {
    const reg = await this.prisma.exhibitionRegistration.findUnique({
      where: { id: regId },
      include: { exhibition: true, product: { include: { cost: true } } },
    });
    if (!reg) throw new NotFoundException('التسجيل غير موجود');
    if (user.role !== UserRole.SUPER_ADMIN && reg.exhibition.institutionId !== user.institutionId) {
      throw new ForbiddenException('غير مصرح');
    }

    const sold = body.unitsSold !== undefined ? body.unitsSold : reg.unitsSold;
    const price = new Decimal(reg.product.cost?.sellingPrice?.toString() || '0');
    const revenue = price.mul(sold).toDecimalPlaces(2);

    return this.prisma.exhibitionRegistration.update({
      where: { id: regId },
      data: {
        status: body.status ?? reg.status,
        unitsSold: sold,
        revenue,
      },
    });
  }
}

@ApiTags('Exhibitions')
@Controller('exhibitions')
export class ExhibitionsController {
  constructor(private readonly exhibitionsService: ExhibitionsService) {}

  @Public()
  @Get()
  list(@CurrentUser() user?: AuthenticatedUser) {
    return this.exhibitionsService.list(user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Post()
  create(@Body() body: any, @CurrentUser() user: AuthenticatedUser) {
    return this.exhibitionsService.create(body, user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.STUDENT)
  @Post(':id/register')
  register(
    @Param('id') id: string,
    @Body() body: { productId: string; unitsReserved?: number },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.exhibitionsService.registerProduct(id, body, user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.INSTITUTION_ADMIN, UserRole.TRAINER, UserRole.SUPER_ADMIN)
  @Patch('registrations/:regId')
  updateReg(
    @Param('regId') regId: string,
    @Body() body: { status?: ExhibitionRegistrationStatus; unitsSold?: number },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.exhibitionsService.updateRegistration(regId, body, user);
  }
}

@Module({
  controllers: [ExhibitionsController],
  providers: [ExhibitionsService],
  exports: [ExhibitionsService],
})
export class ExhibitionsModule {}
