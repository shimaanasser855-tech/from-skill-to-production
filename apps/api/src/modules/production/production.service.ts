import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApprovalDecision, ProductStatus, SkillCategory, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import { NotificationsService } from '../notifications/notifications.module';
import { AuthenticatedUser } from '../../common/decorators/auth.decorators';
import { calculateProductCostAndProfit, MaterialCostLineInput } from '../../common/finance-math';

export interface SaveProductInput {
  titleAr: string;
  descriptionAr: string;
  category: SkillCategory;
  skillId: string;
  workshopId?: string | null;
  images: string[];
  stockQty: number;
  materials: MaterialCostLineInput[];
  laborHours: number | string;
  laborRatePerHour: number | string;
  packagingCost: number | string;
  additionalCost: number | string;
  sellingPrice: number | string;
}

@Injectable()
export class ProductionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async listStudentProducts(user: AuthenticatedUser) {
    const where: any =
      user.role === UserRole.STUDENT
        ? { studentId: user.id }
        : user.role === UserRole.SUPER_ADMIN
          ? {}
          : { institutionId: user.institutionId };

    return this.prisma.product.findMany({
      where,
      include: {
        cost: true,
        skill: { select: { id: true, titleAr: true, category: true } },
        workshop: { select: { id: true, titleAr: true } },
        student: { select: { id: true, arabicName: true, displayName: true, avatarUrl: true } },
        approvals: { orderBy: { createdAt: 'desc' }, take: 3, include: { reviewer: { select: { arabicName: true } } } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getProductById(id: string, user: AuthenticatedUser) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        cost: true,
        skill: true,
        workshop: true,
        student: { select: { id: true, arabicName: true, displayName: true } },
        approvals: { orderBy: { createdAt: 'desc' }, include: { reviewer: { select: { arabicName: true } } } },
      },
    });
    if (!product) throw new NotFoundException('المنتج غير موجود');
    if (
      user.role !== UserRole.SUPER_ADMIN &&
      product.institutionId !== user.institutionId &&
      product.studentId !== user.id
    ) {
      throw new ForbiddenException('غير مصرح بالوصول إلى منتج مؤسسة أخرى');
    }
    return product;
  }

  async previewCost(input: any, user: AuthenticatedUser) {
    const inst = user.institutionId
      ? await this.prisma.institution.findUnique({ where: { id: user.institutionId } })
      : null;

    const studentSharePct = inst?.studentSharePct?.toString() || '75.00';
    const institutionSharePct = inst?.institutionSharePct?.toString() || '20.00';
    const platformSharePct = inst?.platformFeePct?.toString() || '5.00';

    try {
      const calc = calculateProductCostAndProfit({
        materials: input.materials || [],
        laborHours: input.laborHours ?? 0,
        laborRatePerHour: input.laborRatePerHour ?? 0,
        packagingCost: input.packagingCost ?? 0,
        additionalCost: input.additionalCost ?? 0,
        sellingPrice: input.sellingPrice ?? 1,
        studentSharePct,
        institutionSharePct,
        platformSharePct,
      });

      return {
        materialsBreakdown: calc.materialsBreakdown,
        rawMaterialCost: calc.rawMaterialCost.toFixed(2),
        laborCost: calc.laborCost.toFixed(2),
        packagingCost: calc.packagingCost.toFixed(2),
        additionalCost: calc.additionalCost.toFixed(2),
        totalProductionCost: calc.totalProductionCost.toFixed(2),
        sellingPrice: calc.sellingPrice.toFixed(2),
        expectedProfit: calc.expectedProfit.toFixed(2),
        profitMarginPct: calc.profitMarginPct.toFixed(2),
        studentSharePct,
        institutionSharePct,
        platformSharePct,
        studentRevenueEstimate: calc.studentRevenueEstimate.toFixed(2),
        institutionRevenueEstimate: calc.institutionRevenueEstimate.toFixed(2),
        platformFeeEstimate: calc.platformFeeEstimate.toFixed(2),
      };
    } catch (err: any) {
      throw new BadRequestException(err.message);
    }
  }

  async createProduct(dto: SaveProductInput, user: AuthenticatedUser) {
    if (!user.institutionId) throw new ForbiddenException('يجب الانتماء لمؤسسة تعليمية');
    const inst = await this.prisma.institution.findUnique({ where: { id: user.institutionId } });
    if (!inst) throw new NotFoundException('المؤسسة غير موجودة');

    const calc = this.computeOrThrow(dto, inst);
    const images = dto.images?.length ? dto.images : ['/images/prod-crochet-bag.jpg'];
    const slug = `prod-${user.id.slice(-4)}-${Date.now()}`;

    const product = await this.prisma.product.create({
      data: {
        institutionId: user.institutionId,
        studentId: user.id,
        workshopId: dto.workshopId || null,
        skillId: dto.skillId,
        titleAr: dto.titleAr,
        slug,
        descriptionAr: dto.descriptionAr,
        category: dto.category,
        status: ProductStatus.DRAFT,
        images,
        primaryImageUrl: images[0],
        stockQty: Math.max(1, Number(dto.stockQty || 1)),
        cost: {
          create: {
            materialsBreakdown: calc.materialsBreakdown,
            rawMaterialCost: calc.rawMaterialCost,
            laborHours: calc.laborHours,
            laborRatePerHour: calc.laborRatePerHour,
            laborCost: calc.laborCost,
            packagingCost: calc.packagingCost,
            additionalCost: calc.additionalCost,
            totalProductionCost: calc.totalProductionCost,
            sellingPrice: calc.sellingPrice,
            expectedProfit: calc.expectedProfit,
            profitMarginPct: calc.profitMarginPct,
            studentSharePct: inst.studentSharePct,
            institutionSharePct: inst.institutionSharePct,
            platformSharePct: inst.platformFeePct,
          },
        },
      },
      include: { cost: true },
    });

    await this.audit.log({
      actorId: user.id,
      actorRole: user.role,
      institutionId: user.institutionId,
      action: 'PRODUCT_CREATED',
      entityType: 'Product',
      entityId: product.id,
    });

    return product;
  }

  async updateProduct(id: string, dto: Partial<SaveProductInput>, user: AuthenticatedUser) {
    const existing = await this.prisma.product.findUnique({
      where: { id },
      include: { cost: true, institution: true },
    });
    if (!existing) throw new NotFoundException('المنتج غير موجود');
    if (existing.studentId !== user.id && user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('لا يمكنك تعديل منتج لا تملكه');
    }
    if (
      existing.status !== ProductStatus.DRAFT &&
      existing.status !== ProductStatus.REVISION_REQUESTED
    ) {
      throw new BadRequestException('لا يمكن تعديل المنتج بعد اعتماده أو أثناء المراجعة');
    }

    const merged: SaveProductInput = {
      titleAr: dto.titleAr ?? existing.titleAr,
      descriptionAr: dto.descriptionAr ?? existing.descriptionAr,
      category: dto.category ?? existing.category,
      skillId: dto.skillId ?? existing.skillId,
      workshopId: dto.workshopId !== undefined ? dto.workshopId : existing.workshopId,
      images: dto.images ?? (existing.images as string[]),
      stockQty: dto.stockQty ?? existing.stockQty,
      materials: dto.materials ?? ((existing.cost?.materialsBreakdown as any) || []),
      laborHours: dto.laborHours ?? existing.cost?.laborHours?.toString() ?? '0',
      laborRatePerHour: dto.laborRatePerHour ?? existing.cost?.laborRatePerHour?.toString() ?? '0',
      packagingCost: dto.packagingCost ?? existing.cost?.packagingCost?.toString() ?? '0',
      additionalCost: dto.additionalCost ?? existing.cost?.additionalCost?.toString() ?? '0',
      sellingPrice: dto.sellingPrice ?? existing.cost?.sellingPrice?.toString() ?? '1',
    };

    const calc = this.computeOrThrow(merged, existing.institution);
    const images = merged.images.length ? merged.images : [existing.primaryImageUrl];

    return this.prisma.product.update({
      where: { id },
      data: {
        titleAr: merged.titleAr,
        descriptionAr: merged.descriptionAr,
        category: merged.category,
        skillId: merged.skillId,
        workshopId: merged.workshopId,
        images,
        primaryImageUrl: images[0],
        stockQty: Math.max(1, Number(merged.stockQty)),
        cost: {
          upsert: {
            create: {
              materialsBreakdown: calc.materialsBreakdown,
              rawMaterialCost: calc.rawMaterialCost,
              laborHours: calc.laborHours,
              laborRatePerHour: calc.laborRatePerHour,
              laborCost: calc.laborCost,
              packagingCost: calc.packagingCost,
              additionalCost: calc.additionalCost,
              totalProductionCost: calc.totalProductionCost,
              sellingPrice: calc.sellingPrice,
              expectedProfit: calc.expectedProfit,
              profitMarginPct: calc.profitMarginPct,
              studentSharePct: existing.institution.studentSharePct,
              institutionSharePct: existing.institution.institutionSharePct,
              platformSharePct: existing.institution.platformFeePct,
            },
            update: {
              materialsBreakdown: calc.materialsBreakdown,
              rawMaterialCost: calc.rawMaterialCost,
              laborHours: calc.laborHours,
              laborRatePerHour: calc.laborRatePerHour,
              laborCost: calc.laborCost,
              packagingCost: calc.packagingCost,
              additionalCost: calc.additionalCost,
              totalProductionCost: calc.totalProductionCost,
              sellingPrice: calc.sellingPrice,
              expectedProfit: calc.expectedProfit,
              profitMarginPct: calc.profitMarginPct,
            },
          },
        },
      },
      include: { cost: true },
    });
  }

  async submitForApproval(id: string, user: AuthenticatedUser) {
    const product = await this.prisma.product.findUnique({ where: { id }, include: { cost: true } });
    if (!product) throw new NotFoundException('المنتج غير موجود');
    if (product.studentId !== user.id) throw new ForbiddenException('غير مصرح');
    if (
      product.status !== ProductStatus.DRAFT &&
      product.status !== ProductStatus.REVISION_REQUESTED
    ) {
      throw new BadRequestException('المنتج مقدم للمراجعة أو معتمد بالفعل');
    }
    if (!product.cost || Number(product.cost.sellingPrice) <= 0) {
      throw new BadRequestException('يرجى استكمال حساب التكلفة وسعر البيع قبل التقديم');
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: { status: ProductStatus.SUBMITTED },
    });

    // Notify institution trainers/admins
    const reviewers = await this.prisma.user.findMany({
      where: {
        institutionId: product.institutionId,
        role: { in: [UserRole.TRAINER, UserRole.INSTITUTION_ADMIN] },
      },
    });
    for (const r of reviewers) {
      await this.notifications.create({
        userId: r.id,
        titleAr: `منتج جديد بانتظار الاعتماد: ${product.titleAr}`,
        bodyAr: `قدّمت ${user.arabicName} منتجاً للمراجعة والنشر في المعرض.`,
        type: 'REVIEW',
        linkUrl: '/dashboard/trainer/approvals',
      });
    }

    return updated;
  }

  async reviewProduct(
    id: string,
    body: { decision: ApprovalDecision; feedbackAr: string; publishImmediately?: boolean },
    user: AuthenticatedUser,
  ) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('المنتج غير موجود');
    if (user.role !== UserRole.SUPER_ADMIN && product.institutionId !== user.institutionId) {
      throw new ForbiddenException('لا يمكن مراجعة منتج لمؤسسة أخرى');
    }
    if (product.status !== ProductStatus.SUBMITTED) {
      throw new BadRequestException('المنتج ليس في حالة انتظار المراجعة');
    }

    const nextStatus =
      body.decision === ApprovalDecision.APPROVED
        ? body.publishImmediately !== false
          ? ProductStatus.PUBLISHED
          : ProductStatus.APPROVED
        : body.decision === ApprovalDecision.REVISION_REQUESTED
          ? ProductStatus.REVISION_REQUESTED
          : ProductStatus.ARCHIVED;

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.productApproval.create({
        data: {
          productId: id,
          reviewerId: user.id,
          institutionId: product.institutionId,
          decision: body.decision,
          feedbackAr: body.feedbackAr,
        },
      });
      return tx.product.update({
        where: { id },
        data: { status: nextStatus },
        include: { cost: true, approvals: true },
      });
    });

    await this.notifications.create({
      userId: product.studentId,
      titleAr:
        body.decision === ApprovalDecision.APPROVED
          ? `تمت الموافقة على "${product.titleAr}"`
          : `ملاحظات مراجعة على "${product.titleAr}"`,
      bodyAr: body.feedbackAr,
      type: body.decision === ApprovalDecision.APPROVED ? 'SUCCESS' : 'INFO',
      linkUrl: '/dashboard/student/products',
    });

    await this.audit.log({
      actorId: user.id,
      actorRole: user.role,
      institutionId: product.institutionId,
      action: `PRODUCT_${body.decision}`,
      entityType: 'Product',
      entityId: id,
      metadata: { nextStatus },
    });

    return updated;
  }

  async publishApprovedProduct(id: string, user: AuthenticatedUser) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('المنتج غير موجود');
    if (product.studentId !== user.id && user.role !== UserRole.INSTITUTION_ADMIN && user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('غير مصرح بالنشر');
    }
    if (product.status !== ProductStatus.APPROVED) {
      throw new BadRequestException('يجب اعتماد المنتج من المدرب قبل نشره في المعرض');
    }
    return this.prisma.product.update({
      where: { id },
      data: { status: ProductStatus.PUBLISHED },
    });
  }

  private computeOrThrow(dto: SaveProductInput, inst: { studentSharePct: any; institutionSharePct: any; platformFeePct: any }) {
    try {
      return calculateProductCostAndProfit({
        materials: dto.materials || [],
        laborHours: dto.laborHours,
        laborRatePerHour: dto.laborRatePerHour,
        packagingCost: dto.packagingCost,
        additionalCost: dto.additionalCost,
        sellingPrice: dto.sellingPrice,
        studentSharePct: inst.studentSharePct.toString(),
        institutionSharePct: inst.institutionSharePct.toString(),
        platformSharePct: inst.platformFeePct.toString(),
      });
    } catch (err: any) {
      throw new BadRequestException(err.message);
    }
  }
}
