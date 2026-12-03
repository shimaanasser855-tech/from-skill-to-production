import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { EducationStage, UserRole } from '@prisma/client';

export class RegisterDto {
  @IsEmail({}, { message: 'البريد الإلكتروني غير صالح' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'كلمة المرور يجب أن لا تقل عن 8 أحرف' })
  password: string;

  @IsString()
  arabicName: string;

  @IsOptional()
  @IsString()
  englishName?: string;

  @IsOptional()
  @IsString()
  displayName?: string;

  @IsOptional()
  @IsEnum([UserRole.STUDENT, UserRole.CUSTOMER, UserRole.TRAINER], {
    message: 'نوع الحساب غير مسموح به للتسجيل المباشر',
  })
  role?: UserRole;

  @IsOptional()
  @IsString()
  institutionSlug?: string;

  @IsOptional()
  @IsEnum(EducationStage)
  educationStage?: EducationStage;

  @IsOptional()
  @IsString()
  gradeOrFaculty?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  guardianName?: string;

  @IsOptional()
  @IsString()
  guardianPhone?: string;
}

export class LoginDto {
  @IsEmail({}, { message: 'البريد الإلكتروني غير صالح' })
  email: string;

  @IsString()
  @MinLength(6)
  password: string;
}

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  arabicName?: string;

  @IsOptional()
  @IsString()
  displayName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  bioAr?: string;

  @IsOptional()
  portfolioPublic?: boolean;
}
