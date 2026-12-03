import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { EducationStage, SkillCategory, SkillLevel, UserRole } from '@prisma/client';
import { IsArray, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser, CurrentUser, Public, Roles } from '../../common/decorators/auth.decorators';

export class CreateSkillDto {
  @IsString() titleAr: string;
  @IsString() titleEn: string;
  @IsEnum(SkillCategory) category: SkillCategory;
  @IsEnum(EducationStage) educationStage: EducationStage;
  @IsEnum(SkillLevel) level: SkillLevel;
  @IsString() descriptionAr: string;
  @IsArray() objectivesAr: string[];
  @IsArray() requiredMaterialsAr: string[];
  @IsOptional() @IsArray() recommendedProjects?: string[];
  @IsInt() @Min(1) estimatedHours: number;
  @IsString() imageUrl: string;
}

@Injectable()
export class SkillsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: { search?: string; category?: SkillCategory; stage?: EducationStage; level?: SkillLevel }) {
    return this.prisma.skill.findMany({
      where: {
        ...(query.category ? { category: query.category } : {}),
        ...(query.stage ? { educationStage: query.stage } : {}),
        ...(query.level ? { level: query.level } : {}),
        ...(query.search
          ? {
              OR: [
                { titleAr: { contains: query.search, mode: 'insensitive' } },
                { titleEn: { contains: query.search, mode: 'insensitive' } },
                { descriptionAr: { contains: query.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        _count: { select: { workshops: true, products: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOneBySlug(slug: string) {
    const skill = await this.prisma.skill.findUnique({
      where: { slug },
      include: {
        workshops: {
          where: { status: { in: ['PUBLISHED', 'IN_PROGRESS'] } },
          include: {
            trainer: { select: { id: true, arabicName: true, displayName: true } },
            institution: { select: { id: true, nameAr: true, city: true } },
          },
        },
        products: {
          where: { status: 'PUBLISHED' },
          take: 4,
          include: {
            cost: { select: { sellingPrice: true } },
            student: { select: { displayName: true } },
          },
        },
      },
    });
    if (!skill) throw new NotFoundException('المهارة غير موجودة');
    return skill;
  }

  async create(dto: CreateSkillDto, user: AuthenticatedUser) {
    const slug = `${dto.category.toLowerCase()}-${Date.now()}`;
    return this.prisma.skill.create({
      data: {
        slug,
        institutionId: user.role === UserRole.SUPER_ADMIN ? null : user.institutionId,
        titleAr: dto.titleAr,
        titleEn: dto.titleEn,
        category: dto.category,
        educationStage: dto.educationStage,
        level: dto.level,
        descriptionAr: dto.descriptionAr,
        objectivesAr: dto.objectivesAr,
        requiredMaterialsAr: dto.requiredMaterialsAr,
        recommendedProjects: dto.recommendedProjects || [],
        estimatedHours: dto.estimatedHours,
        imageUrl: dto.imageUrl,
      },
    });
  }
}

@ApiTags('Skills')
@Controller('skills')
export class SkillsController {
  constructor(private readonly skillsService: SkillsService) {}

  @Public()
  @Get()
  findAll(
    @Query('search') search?: string,
    @Query('category') category?: SkillCategory,
    @Query('stage') stage?: EducationStage,
    @Query('level') level?: SkillLevel,
  ) {
    return this.skillsService.findAll({ search, category, stage, level });
  }

  @Public()
  @Get(':slug')
  findOne(@Param('slug') slug: string) {
    return this.skillsService.findOneBySlug(slug);
  }

  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN, UserRole.INSTITUTION_ADMIN, UserRole.TRAINER)
  @Post()
  create(@Body() dto: CreateSkillDto, @CurrentUser() user: AuthenticatedUser) {
    return this.skillsService.create(dto, user);
  }
}

@Module({
  controllers: [SkillsController],
  providers: [SkillsService],
  exports: [SkillsService],
})
export class SkillsModule {}
