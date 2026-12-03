import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Response } from 'express';
import PDFDocument = require('pdfkit');
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser, CurrentUser, Public, Roles } from '../../common/decorators/auth.decorators';

@Injectable()
export class PortfoliosService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublicPortfolio(slug: string, viewer?: AuthenticatedUser) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { slug },
      include: {
        institution: { select: { id: true, nameAr: true, nameEn: true, city: true } },
        student: {
          select: {
            id: true,
            arabicName: true,
            englishName: true,
            displayName: true,
            avatarUrl: true,
            studentProfile: {
              select: {
                educationStage: true,
                gradeOrFaculty: true,
                bioAr: true,
                guardianConsentStatus: true,
                portfolioPublic: true,
              },
            },
            enrollments: {
              include: {
                workshop: {
                  include: { skill: { select: { titleAr: true, category: true } } },
                },
              },
            },
            products: {
              where: { status: 'PUBLISHED' },
              include: { cost: { select: { sellingPrice: true } } },
            },
            certificates: {
              include: { workshop: { select: { titleAr: true } } },
            },
            achievements: { include: { achievement: true } },
            exhibitionRegs: { include: { exhibition: true, product: true } },
          },
        },
      },
    });
    if (!portfolio) throw new NotFoundException('ملف الأعمال غير موجود');

    const isOwner = viewer?.id === portfolio.studentId;
    const isAdminOrTrainer =
      viewer &&
      (viewer.role === UserRole.SUPER_ADMIN ||
        (viewer.institutionId === portfolio.institutionId &&
          (viewer.role === UserRole.INSTITUTION_ADMIN || viewer.role === UserRole.TRAINER)));

    if ((!portfolio.isPublished || !portfolio.guardianApproved) && !isOwner && !isAdminOrTrainer) {
      throw new ForbiddenException('ملف الأعمال خاص أو بانتظار موافقة ولي الأمر');
    }

    return portfolio;
  }

  async updateMyPortfolio(
    userId: string,
    body: { headlineAr?: string; summaryAr?: string; isPublished?: boolean },
  ) {
    const portfolio = await this.prisma.portfolio.findUnique({ where: { studentId: userId } });
    if (!portfolio) throw new NotFoundException('ملف الأعمال غير موجود');

    return this.prisma.portfolio.update({
      where: { studentId: userId },
      data: {
        headlineAr: body.headlineAr ?? portfolio.headlineAr,
        summaryAr: body.summaryAr ?? portfolio.summaryAr,
        isPublished: body.isPublished !== undefined ? body.isPublished : portfolio.isPublished,
      },
    });
  }

  async verifyCertificate(code: string) {
    const cert = await this.prisma.certificate.findUnique({
      where: { verificationCode: code },
      include: {
        student: { select: { arabicName: true, englishName: true } },
        workshop: { select: { titleAr: true } },
        institution: { select: { nameAr: true } },
        issuedBy: { select: { arabicName: true } },
      },
    });
    if (!cert) throw new NotFoundException('الشهادة غير موجودة');
    return cert;
  }

  async generatePortfolioPdf(slug: string, res: Response, viewer?: AuthenticatedUser) {
    const portfolio = await this.getPublicPortfolio(slug, viewer);
    const doc = new PDFDocument({ size: 'A4', margin: 48 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="portfolio-${slug}.pdf"`);
    doc.pipe(res);

    doc.rect(0, 0, doc.page.width, 96).fill('#173B52');
    doc.fillColor('#FFFFFF').fontSize(20).text('From Skill to Production — Student Portfolio', 48, 30);
    doc.fillColor('#9DDBE8').fontSize(12).text(`${portfolio.student.englishName} (${portfolio.institution.nameEn})`, 48, 58);

    doc.moveDown(3);
    doc.fillColor('#173B52').fontSize(16).text('Student Profile & Verified Competencies');
    doc.moveDown(0.5);
    doc.fillColor('#263D4A').fontSize(11).text(`Name: ${portfolio.student.englishName}`);
    doc.text(`Institution: ${portfolio.institution.nameEn} (${portfolio.institution.city})`);
    doc.text(`Stage / Grade: ${portfolio.student.studentProfile?.educationStage || 'N/A'}`);
    doc.text(`Share Link Slug: /portfolio/${portfolio.slug}`);

    doc.moveDown(1.2);
    doc.fillColor('#173B52').fontSize(14).text(`Completed & Enrolled Workshops (${portfolio.student.enrollments.length})`);
    doc.moveDown(0.4);
    for (const enr of portfolio.student.enrollments) {
      doc.fillColor('#263D4A').fontSize(10).text(`• Workshop Progress: ${enr.progressPct}% — Status: ${enr.status}`);
    }

    doc.moveDown(1.2);
    doc.fillColor('#173B52').fontSize(14).text(`Published Products (${portfolio.student.products.length})`);
    doc.moveDown(0.4);
    for (const prod of portfolio.student.products) {
      doc.fillColor('#263D4A').fontSize(10).text(
        `• Product Slug: ${prod.slug} | Price: ${prod.cost?.sellingPrice || 0} EGP | Sold: ${prod.soldCount}`,
      );
    }

    doc.moveDown(1.2);
    doc.fillColor('#173B52').fontSize(14).text(`Verified Certificates (${portfolio.student.certificates.length})`);
    doc.moveDown(0.4);
    for (const cert of portfolio.student.certificates) {
      doc.fillColor('#263D4A').fontSize(10).text(
        `• ${cert.certificateNumber} (Verify: ${cert.verificationCode}) — Issued: ${new Date(cert.issuedAt).toISOString().slice(0, 10)}`,
      );
    }

    doc.moveDown(2);
    doc.fillColor('#788A96').fontSize(9).text('Generated by From Skill to Production (من المهارة إلى الإنتاج) Commercial SaaS Platform.');
    doc.end();
  }
}

@ApiTags('Portfolios & Certificates')
@Controller()
export class PortfoliosController {
  constructor(private readonly portfoliosService: PortfoliosService) {}

  @Public()
  @Get('portfolios/:slug')
  getPortfolio(@Param('slug') slug: string, @CurrentUser() user?: AuthenticatedUser) {
    return this.portfoliosService.getPublicPortfolio(slug, user);
  }

  @Public()
  @Get('portfolios/:slug/pdf')
  exportPdf(@Param('slug') slug: string, @Res() res: Response, @CurrentUser() user?: AuthenticatedUser) {
    return this.portfoliosService.generatePortfolioPdf(slug, res, user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.STUDENT)
  @Patch('portfolios/me')
  updateMine(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { headlineAr?: string; summaryAr?: string; isPublished?: boolean },
  ) {
    return this.portfoliosService.updateMyPortfolio(user.id, body);
  }

  @Public()
  @Get('certificates/verify/:code')
  verifyCert(@Param('code') code: string) {
    return this.portfoliosService.verifyCertificate(code);
  }
}

@Module({
  controllers: [PortfoliosController],
  providers: [PortfoliosService],
  exports: [PortfoliosService],
})
export class PortfoliosModule {}
