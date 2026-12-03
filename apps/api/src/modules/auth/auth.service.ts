import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { EducationStage, GuardianConsentStatus, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import { LoginDto, RegisterDto, UpdateProfileDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly audit: AuditService,
  ) {}

  async register(dto: RegisterDto, ip?: string) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (existing) {
      throw new ConflictException('البريد الإلكتروني مسجل بالفعل');
    }

    const role = dto.role || UserRole.STUDENT;
    let institutionId: string | null = null;

    if (role !== UserRole.CUSTOMER) {
      const institution = dto.institutionSlug
        ? await this.prisma.institution.findUnique({ where: { slug: dto.institutionSlug } })
        : await this.prisma.institution.findFirst({ where: { isActive: true } });
      if (!institution) {
        throw new BadRequestException('المؤسسة التعليمية غير موجودة');
      }
      institutionId = institution.id;
    }

    const stage = dto.educationStage || EducationStage.PREP_SECONDARY;
    const needsGuardian =
      role === UserRole.STUDENT &&
      (stage === EducationStage.PRIMARY || stage === EducationStage.PREP_SECONDARY);

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const displayName = dto.displayName || dto.arabicName.split(' ')[0];

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: dto.email.toLowerCase(),
          passwordHash,
          arabicName: dto.arabicName,
          englishName: dto.englishName || dto.arabicName,
          displayName,
          role,
          phone: dto.phone,
          institutionId,
        },
      });

      if (role === UserRole.STUDENT && institutionId) {
        await tx.studentProfile.create({
          data: {
            userId: created.id,
            institutionId,
            educationStage: stage,
            gradeOrFaculty: dto.gradeOrFaculty || 'طالب جديد',
            guardianName: dto.guardianName,
            guardianPhone: dto.guardianPhone,
            guardianConsentStatus: needsGuardian
              ? dto.guardianName
                ? GuardianConsentStatus.APPROVED
                : GuardianConsentStatus.PENDING
              : GuardianConsentStatus.NOT_REQUIRED,
            guardianConsentAt: needsGuardian && dto.guardianName ? new Date() : null,
            profileCompletion: 70,
          },
        });
        await tx.portfolio.create({
          data: {
            studentId: created.id,
            institutionId,
            slug: `student-${created.id.slice(-8)}`,
            headlineAr: `${dto.arabicName} — طالب منتج`,
            summaryAr: 'ملف أعمال طلابي على منصة من المهارة إلى الإنتاج.',
            isPublished: !needsGuardian || Boolean(dto.guardianName),
            guardianApproved: !needsGuardian || Boolean(dto.guardianName),
            shareToken: `pf-${created.id}`,
          },
        });
      } else if (role === UserRole.TRAINER && institutionId) {
        await tx.trainerProfile.create({
          data: {
            userId: created.id,
            institutionId,
            specialtyAr: 'مدرب مهارات عملية',
          },
        });
      }
      return created;
    });

    await this.audit.log({
      actorId: user.id,
      actorRole: user.role,
      institutionId: user.institutionId,
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user.id,
      ipAddress: ip,
    });

    return this.issueTokensAndProfile(user.id);
  }

  async login(dto: LoginDto, ip?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('بيانات الدخول غير صحيحة');
    }
    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('بيانات الدخول غير صحيحة');
    }

    await this.audit.log({
      actorId: user.id,
      actorRole: user.role,
      institutionId: user.institutionId,
      action: 'USER_LOGIN',
      entityType: 'User',
      entityId: user.id,
      ipAddress: ip,
    });

    return this.issueTokensAndProfile(user.id);
  }

  async refresh(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('رمز التحديث مفقود');
    }
    try {
      const payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });
      const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
      if (!user || !user.refreshTokenHash || !user.isActive) {
        throw new UnauthorizedException('جلسة غير صالحة');
      }
      const match = await bcrypt.compare(refreshToken, user.refreshTokenHash);
      if (!match) {
        throw new UnauthorizedException('رمز التحديث غير مطابق');
      }
      return this.issueTokensAndProfile(user.id);
    } catch {
      throw new UnauthorizedException('انتهت صلاحية الجلسة');
    }
  }

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });
    return { loggedOut: true };
  }

  async getMe(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        arabicName: true,
        englishName: true,
        displayName: true,
        role: true,
        avatarUrl: true,
        phone: true,
        locale: true,
        institutionId: true,
        institution: {
          select: {
            id: true,
            slug: true,
            nameAr: true,
            nameEn: true,
            type: true,
            city: true,
            studentSharePct: true,
            institutionSharePct: true,
            platformFeePct: true,
          },
        },
        studentProfile: true,
        trainerProfile: true,
      },
    });
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        arabicName: dto.arabicName,
        displayName: dto.displayName,
        phone: dto.phone,
      },
    });
    if (dto.bioAr !== undefined || dto.portfolioPublic !== undefined) {
      await this.prisma.studentProfile.updateMany({
        where: { userId },
        data: {
          bioAr: dto.bioAr,
          portfolioPublic: dto.portfolioPublic,
        },
      });
      if (dto.portfolioPublic !== undefined) {
        await this.prisma.portfolio.updateMany({
          where: { studentId: userId },
          data: { isPublished: dto.portfolioPublic },
        });
      }
    }
    return this.getMe(updated.id);
  }

  private async issueTokensAndProfile(userId: string) {
    const user = await this.getMe(userId);
    if (!user) throw new UnauthorizedException();

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      institutionId: user.institutionId,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: (this.configService.get<string>('JWT_ACCESS_TTL') || '15m') as any,
    });
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: (this.configService.get<string>('JWT_REFRESH_TTL') || '7d') as any,
    });

    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash },
    });

    return { accessToken, refreshToken, user };
  }
}
