import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  LedgerDirection,
  LedgerEntryType,
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  ProductStatus,
  SkillCategory,
  UserRole,
} from '@prisma/client';
import * as crypto from 'crypto';
import Decimal from 'decimal.js';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import { NotificationsService } from '../notifications/notifications.module';
import { QueueService } from '../queue/queue.module';
import { AuthenticatedUser } from '../../common/decorators/auth.decorators';
import { splitRevenueLine } from '../../common/finance-math';

@Injectable()
export class MarketplaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly queue: QueueService,
  ) {}

  async browseProducts(query: {
    search?: string;
    category?: SkillCategory;
    sort?: string;
    institutionId?: string;
  }) {
    const orderBy: any =
      query.sort === 'price_asc'
        ? { cost: { sellingPrice: 'asc' } }
        : query.sort === 'price_desc'
          ? { cost: { sellingPrice: 'desc' } }
          : query.sort === 'popular'
            ? { soldCount: 'desc' }
            : { createdAt: 'desc' };

    const products = await this.prisma.product.findMany({
      where: {
        status: ProductStatus.PUBLISHED,
        ...(query.category ? { category: query.category } : {}),
        ...(query.institutionId ? { institutionId: query.institutionId } : {}),
        ...(query.search
          ? {
              OR: [
                { titleAr: { contains: query.search, mode: 'insensitive' } },
                { descriptionAr: { contains: query.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        cost: { select: { sellingPrice: true } },
        // Seller privacy protection: expose only first displayName & institution name, never email/phone
        student: {
          select: {
            id: true,
            displayName: true,
            studentProfile: { select: { educationStage: true } },
            portfolio: { select: { slug: true, isPublished: true } },
          },
        },
        institution: { select: { id: true, nameAr: true, city: true } },
        skill: { select: { id: true, slug: true, titleAr: true } },
      },
      orderBy,
    });

    return products;
  }

  async getProductPublicDetail(idOrSlug: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        status: ProductStatus.PUBLISHED,
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        cost: { select: { sellingPrice: true } },
        student: {
          select: {
            id: true,
            displayName: true,
            studentProfile: { select: { educationStage: true, gradeOrFaculty: true } },
            portfolio: { select: { slug: true, isPublished: true } },
          },
        },
        institution: { select: { id: true, nameAr: true, city: true } },
        skill: { select: { id: true, slug: true, titleAr: true } },
        workshop: { select: { id: true, slug: true, titleAr: true } },
        reviews: {
          include: { customer: { select: { displayName: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!product) throw new NotFoundException('المنتج غير موجود أو غير منشور');

    await this.prisma.product.update({
      where: { id: product.id },
      data: { viewCount: { increment: 1 } },
    });

    return product;
  }

  // Cart operations
  async getCart(userId: string) {
    const items = await this.prisma.cartItem.findMany({
      where: { userId },
      include: {
        product: {
          include: {
            cost: { select: { sellingPrice: true } },
            student: { select: { displayName: true } },
            institution: { select: { nameAr: true } },
          },
        },
      },
      orderBy: { addedAt: 'desc' },
    });

    let subtotal = new Decimal(0);
    for (const item of items) {
      const price = new Decimal(item.product.cost?.sellingPrice?.toString() || '0');
      subtotal = subtotal.plus(price.mul(item.quantity));
    }
    const shippingFee = items.length > 0 ? new Decimal('40.00') : new Decimal('0.00');
    const total = subtotal.plus(shippingFee);

    return {
      items,
      subtotal: subtotal.toFixed(2),
      shippingFee: shippingFee.toFixed(2),
      total: total.toFixed(2),
    };
  }

  async addToCart(userId: string, productId: string, quantity = 1) {
    if (quantity < 1) throw new BadRequestException('الكمية يجب أن تكون 1 على الأقل');
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product || product.status !== ProductStatus.PUBLISHED) {
      throw new NotFoundException('المنتج غير متاح للشراء');
    }
    if (product.stockQty < quantity) {
      throw new BadRequestException('الكمية المطلوبة غير متوفرة بالمخزون');
    }

    const existing = await this.prisma.cartItem.findUnique({
      where: { userId_productId: { userId, productId } },
    });
    const nextQty = (existing?.quantity || 0) + quantity;
    if (nextQty > product.stockQty) {
      throw new BadRequestException(`الحد الأقصى المتوفر هو ${product.stockQty} قطعة`);
    }

    return this.prisma.cartItem.upsert({
      where: { userId_productId: { userId, productId } },
      update: { quantity: nextQty },
      create: { userId, productId, quantity },
    });
  }

  async updateCartItem(userId: string, productId: string, quantity: number) {
    if (quantity <= 0) {
      await this.prisma.cartItem.deleteMany({ where: { userId, productId } });
      return { removed: true };
    }
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product || product.stockQty < quantity) {
      throw new BadRequestException('الكمية المطلوبة تتجاوز المتاح');
    }
    return this.prisma.cartItem.update({
      where: { userId_productId: { userId, productId } },
      data: { quantity },
    });
  }

  // Orders & Checkout
  async createOrderFromCartOrItems(
    user: AuthenticatedUser,
    body: {
      shippingName: string;
      shippingPhone: string;
      shippingCity: string;
      shippingAddress: string;
      notes?: string;
      items?: Array<{ productId: string; quantity: number }>;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      let requestedItems = body.items;
      if (!requestedItems || requestedItems.length === 0) {
        const cartItems = await tx.cartItem.findMany({ where: { userId: user.id } });
        requestedItems = cartItems.map((c) => ({ productId: c.productId, quantity: c.quantity }));
      }
      if (!requestedItems || requestedItems.length === 0) {
        throw new BadRequestException('سلة التسوق فارغة');
      }

      let subtotal = new Decimal(0);
      const orderItemsCreate: any[] = [];

      for (const reqItem of requestedItems) {
        if (reqItem.quantity < 1) throw new BadRequestException('كمية غير صالحة');
        const product = await tx.product.findUnique({
          where: { id: reqItem.productId },
          include: { cost: true, institution: true },
        });
        if (!product || product.status !== ProductStatus.PUBLISHED || !product.cost) {
          throw new BadRequestException(`المنتج ${reqItem.productId} غير متاح للبيع`);
        }
        if (product.stockQty < reqItem.quantity) {
          throw new BadRequestException(`المخزون لا يكفي للمنتج "${product.titleAr}"`);
        }

        const unitPrice = new Decimal(product.cost.sellingPrice.toString());
        const lineTotal = unitPrice.mul(reqItem.quantity).toDecimalPlaces(2);
        const split = splitRevenueLine(
          lineTotal,
          new Decimal(product.institution.studentSharePct.toString()),
          new Decimal(product.institution.institutionSharePct.toString()),
        );

        subtotal = subtotal.plus(lineTotal);
        orderItemsCreate.push({
          productId: product.id,
          studentId: product.studentId,
          institutionId: product.institutionId,
          quantity: reqItem.quantity,
          unitPrice,
          lineTotal,
          studentEarning: split.studentEarning,
          institutionEarning: split.institutionEarning,
          platformFee: split.platformFee,
        });
      }

      const shippingFee = new Decimal('40.00');
      const totalAmount = subtotal.plus(shippingFee).toDecimalPlaces(2);
      const orderNumber = `ORD-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
      const providerRef = `SBX-PAY-${Date.now()}`;

      const order = await tx.order.create({
        data: {
          orderNumber,
          customerId: user.id,
          status: OrderStatus.AWAITING_PAYMENT,
          subtotal,
          shippingFee,
          totalAmount,
          shippingName: body.shippingName,
          shippingPhone: body.shippingPhone,
          shippingCity: body.shippingCity,
          shippingAddress: body.shippingAddress,
          notes: body.notes,
          trackingCode: `TRK-EG-${Date.now().toString().slice(-5)}`,
          items: { create: orderItemsCreate },
          payments: {
            create: {
              provider: PaymentProvider.SANDBOX,
              providerRef,
              amount: totalAmount,
              currency: 'EGP',
              status: PaymentStatus.INITIATED,
            },
          },
        },
        include: { items: { include: { product: true } }, payments: true },
      });

      await tx.cartItem.deleteMany({ where: { userId: user.id } });

      await this.audit.log({
        actorId: user.id,
        actorRole: user.role,
        action: 'ORDER_CREATED',
        entityType: 'Order',
        entityId: order.id,
        metadata: { orderNumber, totalAmount: totalAmount.toFixed(2) },
      });

      return order;
    });
  }

  // Sandbox gateway simulator: creates a signed webhook payload and processes it cleanly
  async simulateSandboxPayment(orderId: string, outcome: 'SUCCESS' | 'FAILED', user: AuthenticatedUser) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    if (order.customerId !== user.id && user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('غير مصرح');
    }

    const payment = order.payments[0];
    if (!payment) throw new BadRequestException('لا توجد معاملة دفع مرتبطة');

    const payload = {
      providerRef: payment.providerRef,
      orderId: order.id,
      status: outcome === 'SUCCESS' ? 'CAPTURED' : 'FAILED',
      amount: order.totalAmount.toFixed(2),
      timestamp: new Date().toISOString(),
    };

    const secret = this.configService.get<string>('PAYMENT_WEBHOOK_SECRET') || '';
    const signature = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payload))
      .digest('hex');

    return this.handlePaymentWebhook(payload, signature);
  }

  async handlePaymentWebhook(payload: any, signature: string) {
    const secret = this.configService.get<string>('PAYMENT_WEBHOOK_SECRET') || '';
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payload))
      .digest('hex');

    if (!signature || signature.length !== expectedSig.length) {
      throw new UnauthorizedException('توقيع Webhook غير صالح');
    }
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) {
      throw new UnauthorizedException('فشل التحقق من توقيع بوابة الدفع');
    }

    const { providerRef, status } = payload;
    const payment = await this.prisma.payment.findUnique({
      where: { providerRef },
      include: { order: { include: { items: { include: { product: true } } } } },
    });
    if (!payment) throw new NotFoundException('معاملة الدفع غير موجودة');

    if (payment.status === PaymentStatus.CAPTURED) {
      return { idempotent: true, orderStatus: payment.order.status };
    }

    if (status === 'FAILED') {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.FAILED, verifiedSignature: true, rawWebhookPayload: payload },
      });
      return { orderId: payment.orderId, paymentStatus: PaymentStatus.FAILED };
    }

    // Atomic payment capture, stock decrement, and immutable ledger recording
    const result = await this.prisma.$transaction(async (tx) => {
      for (const item of payment.order.items) {
        const freshProd = await tx.product.findUnique({ where: { id: item.productId } });
        if (!freshProd || freshProd.stockQty < item.quantity) {
          throw new BadRequestException(`المخزون نفد للمنتج "${item.product.titleAr}"`);
        }
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockQty: { decrement: item.quantity },
            soldCount: { increment: item.quantity },
          },
        });
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.CAPTURED,
          verifiedSignature: true,
          rawWebhookPayload: payload,
        },
      });

      const paidOrder = await tx.order.update({
        where: { id: payment.orderId },
        data: { status: OrderStatus.PAID, paidAt: new Date() },
      });

      for (const item of payment.order.items) {
        // Compute current student balance from ledger
        const prevCredits = await tx.financialLedger.aggregate({
          where: { userId: item.studentId, direction: LedgerDirection.CREDIT },
          _sum: { amount: true },
        });
        const prevDebits = await tx.financialLedger.aggregate({
          where: { userId: item.studentId, direction: LedgerDirection.DEBIT },
          _sum: { amount: true },
        });
        const currentBal = new Decimal(prevCredits._sum.amount?.toString() || '0').minus(
          prevDebits._sum.amount?.toString() || '0',
        );
        const newBal = currentBal.plus(item.studentEarning.toString()).toDecimalPlaces(2);

        await tx.financialLedger.create({
          data: {
            transactionRef: `TX-${payment.order.orderNumber}-${item.id.slice(-4)}-S`,
            institutionId: item.institutionId,
            userId: item.studentId,
            orderId: payment.orderId,
            orderItemId: item.id,
            entryType: LedgerEntryType.STUDENT_EARNING,
            direction: LedgerDirection.CREDIT,
            amount: item.studentEarning,
            balanceAfter: newBal,
            descriptionAr: `عائد بيع ${item.quantity} × ${item.product.titleAr}`,
          },
        });

        await tx.financialLedger.create({
          data: {
            transactionRef: `TX-${payment.order.orderNumber}-${item.id.slice(-4)}-I`,
            institutionId: item.institutionId,
            orderId: payment.orderId,
            orderItemId: item.id,
            entryType: LedgerEntryType.INSTITUTION_SHARE,
            direction: LedgerDirection.CREDIT,
            amount: item.institutionEarning,
            balanceAfter: item.institutionEarning,
            descriptionAr: `حصة المؤسسة من طلب ${payment.order.orderNumber}`,
          },
        });

        await tx.financialLedger.create({
          data: {
            transactionRef: `TX-${payment.order.orderNumber}-${item.id.slice(-4)}-P`,
            orderId: payment.orderId,
            orderItemId: item.id,
            entryType: LedgerEntryType.PLATFORM_FEE,
            direction: LedgerDirection.CREDIT,
            amount: item.platformFee,
            balanceAfter: item.platformFee,
            descriptionAr: `رسوم المنصة من طلب ${payment.order.orderNumber}`,
          },
        });
      }

      return paidOrder;
    });

    for (const item of payment.order.items) {
      await this.notifications.create({
        userId: item.studentId,
        titleAr: `بيع جديد: ${item.product.titleAr}`,
        bodyAr: `تم تأكيد دفع طلب ${payment.order.orderNumber} وإضافة ${item.studentEarning} ج.م إلى أرباحك.`,
        type: 'EARNING',
        linkUrl: '/dashboard/student/finance',
      });
    }

    await this.queue.enqueue('order.paid', {
      orderId: payment.orderId,
      orderNumber: payment.order.orderNumber,
    });

    return { orderId: result.id, orderStatus: result.status, paymentStatus: PaymentStatus.CAPTURED };
  }

  async listOrdersForUser(user: AuthenticatedUser) {
    if (user.role === UserRole.CUSTOMER) {
      return this.prisma.order.findMany({
        where: { customerId: user.id },
        include: { items: { include: { product: true } }, payments: true },
        orderBy: { createdAt: 'desc' },
      });
    }
    if (user.role === UserRole.STUDENT) {
      return this.prisma.order.findMany({
        where: { items: { some: { studentId: user.id } } },
        include: {
          items: { where: { studentId: user.id }, include: { product: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
    }
    if (user.role === UserRole.INSTITUTION_ADMIN || user.role === UserRole.TRAINER) {
      return this.prisma.order.findMany({
        where: { items: { some: { institutionId: user.institutionId! } } },
        include: {
          customer: { select: { arabicName: true } },
          items: { where: { institutionId: user.institutionId! }, include: { product: true } },
          payments: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    }
    return this.prisma.order.findMany({
      include: {
        customer: { select: { arabicName: true, email: true } },
        items: { include: { product: true, institution: { select: { nameAr: true } } } },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateOrderStatus(orderId: string, status: OrderStatus, user: AuthenticatedUser) {
    const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.PENDING]: [OrderStatus.AWAITING_PAYMENT, OrderStatus.CANCELLED],
      [OrderStatus.AWAITING_PAYMENT]: [OrderStatus.PAID, OrderStatus.CANCELLED],
      [OrderStatus.PAID]: [OrderStatus.PROCESSING, OrderStatus.REFUNDED],
      [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
      [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
      [OrderStatus.DELIVERED]: [OrderStatus.REFUNDED],
      [OrderStatus.CANCELLED]: [],
      [OrderStatus.REFUNDED]: [],
    };

    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    if (!allowedTransitions[order.status].includes(status)) {
      throw new BadRequestException(`لا يمكن تحويل حالة الطلب من ${order.status} إلى ${status}`);
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { status },
    });

    await this.audit.log({
      actorId: user.id,
      actorRole: user.role,
      institutionId: user.institutionId,
      action: 'ORDER_STATUS_UPDATED',
      entityType: 'Order',
      entityId: orderId,
      metadata: { from: order.status, to: status },
    });

    return updated;
  }

  async addReview(productId: string, customerId: string, body: { rating: number; commentAr: string }) {
    if (body.rating < 1 || body.rating > 5) {
      throw new BadRequestException('التقييم يجب أن يكون من 1 إلى 5');
    }
    const review = await this.prisma.productReview.upsert({
      where: { productId_customerId: { productId, customerId } },
      update: { rating: body.rating, commentAr: body.commentAr },
      create: { productId, customerId, rating: body.rating, commentAr: body.commentAr },
    });

    const stats = await this.prisma.productReview.aggregate({
      where: { productId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await this.prisma.product.update({
      where: { id: productId },
      data: {
        ratingAvg: new Decimal(stats._avg.rating || 0).toDecimalPlaces(2),
        reviewCount: stats._count.rating,
      },
    });

    return review;
  }
}
