import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Module,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ApprovalDecision, UserRole } from '@prisma/client';
import { diskStorage } from 'multer';
import * as fs from 'fs';
import * as path from 'path';
import { AuthenticatedUser, CurrentUser, Roles } from '../../common/decorators/auth.decorators';
import { ProductionService, SaveProductInput } from './production.service';

const uploadDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

@ApiTags('Production')
@ApiBearerAuth()
@Controller('production')
export class ProductionController {
  constructor(private readonly productionService: ProductionService) {}

  @Roles(UserRole.STUDENT, UserRole.TRAINER, UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Get('products')
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.productionService.listStudentProducts(user);
  }

  @Roles(UserRole.STUDENT, UserRole.TRAINER, UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Get('products/:id')
  getOne(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.productionService.getProductById(id, user);
  }

  @Roles(UserRole.STUDENT, UserRole.TRAINER, UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Post('cost-preview')
  costPreview(@Body() body: any, @CurrentUser() user: AuthenticatedUser) {
    return this.productionService.previewCost(body, user);
  }

  @Roles(UserRole.STUDENT)
  @Post('products')
  create(@Body() dto: SaveProductInput, @CurrentUser() user: AuthenticatedUser) {
    return this.productionService.createProduct(dto, user);
  }

  @Roles(UserRole.STUDENT, UserRole.SUPER_ADMIN)
  @Patch('products/:id')
  update(@Param('id') id: string, @Body() dto: Partial<SaveProductInput>, @CurrentUser() user: AuthenticatedUser) {
    return this.productionService.updateProduct(id, dto, user);
  }

  @Roles(UserRole.STUDENT)
  @Post('products/:id/submit')
  submit(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.productionService.submitForApproval(id, user);
  }

  @Roles(UserRole.TRAINER, UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Post('products/:id/review')
  review(
    @Param('id') id: string,
    @Body() body: { decision: ApprovalDecision; feedbackAr: string; publishImmediately?: boolean },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productionService.reviewProduct(id, body, user);
  }

  @Roles(UserRole.STUDENT, UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Post('products/:id/publish')
  publish(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.productionService.publishApprovedProduct(id, user);
  }

  @Roles(UserRole.STUDENT, UserRole.TRAINER, UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Post('upload-image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: uploadDir,
        filename: (_req, file, cb) => {
          const safeExt = path.extname(file.originalname).toLowerCase();
          cb(null, `prod-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`);
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
          return cb(new BadRequestException('يسمح فقط برفع صور بصيغة JPG أو PNG أو WebP') as any, false);
        }
        cb(null, true);
      },
    }),
  )
  uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('لم يتم إرفاق صورة');
    return { url: `/uploads/${file.filename}`, filename: file.filename };
  }
}

@Module({
  controllers: [ProductionController],
  providers: [ProductionService],
  exports: [ProductionService],
})
export class ProductionModule {}
