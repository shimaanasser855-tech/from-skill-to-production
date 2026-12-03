import { Body, Controller, Get, Headers, Module, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrderStatus, SkillCategory, UserRole } from '@prisma/client';
import { AuthenticatedUser, CurrentUser, Public, Roles } from '../../common/decorators/auth.decorators';
import { MarketplaceService } from './marketplace.service';

@ApiTags('Marketplace & Orders')
@Controller()
export class MarketplaceController {
  constructor(private readonly marketplaceService: MarketplaceService) {}

  @Public()
  @Get('marketplace/products')
  browse(
    @Query('search') search?: string,
    @Query('category') category?: SkillCategory,
    @Query('sort') sort?: string,
    @Query('institutionId') institutionId?: string,
  ) {
    return this.marketplaceService.browseProducts({ search, category, sort, institutionId });
  }

  @Public()
  @Get('marketplace/products/:id')
  detail(@Param('id') id: string) {
    return this.marketplaceService.getProductPublicDetail(id);
  }

  @ApiBearerAuth()
  @Get('cart')
  getCart(@CurrentUser() user: AuthenticatedUser) {
    return this.marketplaceService.getCart(user.id);
  }

  @ApiBearerAuth()
  @Post('cart/items')
  addToCart(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { productId: string; quantity?: number },
  ) {
    return this.marketplaceService.addToCart(user.id, body.productId, body.quantity || 1);
  }

  @ApiBearerAuth()
  @Patch('cart/items/:productId')
  updateCart(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId') productId: string,
    @Body() body: { quantity: number },
  ) {
    return this.marketplaceService.updateCartItem(user.id, productId, body.quantity);
  }

  @ApiBearerAuth()
  @Post('orders')
  createOrder(@CurrentUser() user: AuthenticatedUser, @Body() body: any) {
    return this.marketplaceService.createOrderFromCartOrItems(user, body);
  }

  @ApiBearerAuth()
  @Get('orders')
  listOrders(@CurrentUser() user: AuthenticatedUser) {
    return this.marketplaceService.listOrdersForUser(user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN, UserRole.INSTITUTION_ADMIN, UserRole.TRAINER)
  @Patch('orders/:id/status')
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: OrderStatus,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.marketplaceService.updateOrderStatus(id, status, user);
  }

  @ApiBearerAuth()
  @Post('payments/sandbox/confirm')
  confirmSandbox(
    @Body() body: { orderId: string; outcome?: 'SUCCESS' | 'FAILED' },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.marketplaceService.simulateSandboxPayment(body.orderId, body.outcome || 'SUCCESS', user);
  }

  @Public()
  @Post('payments/webhook/sandbox')
  webhook(@Body() payload: any, @Headers('x-webhook-signature') sig: string) {
    return this.marketplaceService.handlePaymentWebhook(payload, sig);
  }

  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  @Post('marketplace/products/:id/reviews')
  review(
    @Param('id') id: string,
    @Body() body: { rating: number; commentAr: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.marketplaceService.addReview(id, user.id, body);
  }
}

@Module({
  controllers: [MarketplaceController],
  providers: [MarketplaceService],
  exports: [MarketplaceService],
})
export class MarketplaceModule {}
