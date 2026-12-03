import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AuditModule } from './modules/audit/audit.module';
import { QueueModule } from './modules/queue/queue.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AuthModule } from './modules/auth/auth.module';
import { SkillsModule } from './modules/skills/skills.module';
import { WorkshopsModule } from './modules/workshops/workshops.module';
import { ProductionModule } from './modules/production/production.module';
import { MarketplaceModule } from './modules/marketplace/marketplace.module';
import { FinanceModule } from './modules/finance/finance.module';
import { ExhibitionsModule } from './modules/exhibitions/exhibitions.module';
import { PortfoliosModule } from './modules/portfolios/portfolios.module';
import { DashboardsModule } from './modules/dashboards/dashboards.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 180 }]),
    PrismaModule,
    AuditModule,
    QueueModule,
    NotificationsModule,
    AuthModule,
    SkillsModule,
    WorkshopsModule,
    ProductionModule,
    MarketplaceModule,
    FinanceModule,
    ExhibitionsModule,
    PortfoliosModule,
    DashboardsModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
