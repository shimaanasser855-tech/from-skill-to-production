import { Global, Injectable, Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    actorId?: string | null;
    actorRole: string;
    institutionId?: string | null;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: any;
    ipAddress?: string;
  }) {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: params.actorId ?? null,
          actorRole: params.actorRole,
          institutionId: params.institutionId ?? null,
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId,
          metadata: params.metadata ?? undefined,
          ipAddress: params.ipAddress ?? undefined,
        },
      });
    } catch {
      // Never break primary transaction if async audit write encounters transient issue
    }
  }
}

@Global()
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
