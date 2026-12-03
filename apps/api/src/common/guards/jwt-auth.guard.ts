import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { IS_PUBLIC_KEY } from '../decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const request = context.switchToHttp().getRequest();
    const token = this.extractToken(request);

    if (!token) {
      if (isPublic) return true;
      throw new UnauthorizedException('يرجى تسجيل الدخول للمتابعة');
    }

    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
      });
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          email: true,
          role: true,
          institutionId: true,
          arabicName: true,
          englishName: true,
          displayName: true,
          avatarUrl: true,
          isActive: true,
        },
      });
      if (!user || !user.isActive) {
        if (isPublic) return true;
        throw new UnauthorizedException('الحساب غير نشط أو غير موجود');
      }
      request.user = user;
      return true;
    } catch {
      if (isPublic) return true;
      throw new UnauthorizedException('جلسة الدخول منتهية أو غير صالحة');
    }
  }

  private extractToken(req: any): string | undefined {
    if (req.cookies?.access_token) {
      return req.cookies.access_token;
    }
    const authHeader: string | undefined = req.headers?.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.slice(7);
    }
    return undefined;
  }
}
