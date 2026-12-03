export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  INSTITUTION_ADMIN = 'INSTITUTION_ADMIN',
  TRAINER = 'TRAINER',
  STUDENT = 'STUDENT',
  CUSTOMER = 'CUSTOMER',
}

export enum EducationStage {
  PRIMARY = 'PRIMARY',
  PREP_SECONDARY = 'PREP_SECONDARY',
  UNIVERSITY = 'UNIVERSITY',
}

export enum SkillCategory {
  HANDICRAFTS = 'HANDICRAFTS',
  CROCHET = 'CROCHET',
  SEWING = 'SEWING',
  EMBROIDERY = 'EMBROIDERY',
  DRAWING = 'DRAWING',
  PAINTING = 'PAINTING',
  PHOTOGRAPHY = 'PHOTOGRAPHY',
  GRAPHIC_DESIGN = 'GRAPHIC_DESIGN',
  WEB_DEVELOPMENT = 'WEB_DEVELOPMENT',
  PROGRAMMING = 'PROGRAMMING',
  THREE_D_PRINTING = 'THREE_D_PRINTING',
  PRODUCT_DESIGN = 'PRODUCT_DESIGN',
  MARKETING = 'MARKETING',
  RECYCLING = 'RECYCLING',
  ENTREPRENEURSHIP = 'ENTREPRENEURSHIP',
}

export enum ProductStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  REVISION_REQUESTED = 'REVISION_REQUESTED',
  APPROVED = 'APPROVED',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum OrderStatus {
  PENDING = 'PENDING',
  AWAITING_PAYMENT = 'AWAITING_PAYMENT',
  PAID = 'PAID',
  PROCESSING = 'PROCESSING',
  SHIPPED = 'SHIPPED',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
}

export const SKILL_CATEGORY_LABELS_AR: Record<SkillCategory, string> = {
  [SkillCategory.HANDICRAFTS]: 'الأشغال اليدوية',
  [SkillCategory.CROCHET]: 'الكروشيه',
  [SkillCategory.SEWING]: 'الخياطة',
  [SkillCategory.EMBROIDERY]: 'التطريز',
  [SkillCategory.DRAWING]: 'الرسم',
  [SkillCategory.PAINTING]: 'التلوين واللوحات',
  [SkillCategory.PHOTOGRAPHY]: 'التصوير الفوتوغرافي',
  [SkillCategory.GRAPHIC_DESIGN]: 'التصميم الجرافيكي',
  [SkillCategory.WEB_DEVELOPMENT]: 'تطوير المواقع',
  [SkillCategory.PROGRAMMING]: 'البرمجة',
  [SkillCategory.THREE_D_PRINTING]: 'الطباعة ثلاثية الأبعاد',
  [SkillCategory.PRODUCT_DESIGN]: 'تصميم المنتجات',
  [SkillCategory.MARKETING]: 'التسويق الرقمي',
  [SkillCategory.RECYCLING]: 'إعادة التدوير',
  [SkillCategory.ENTREPRENEURSHIP]: 'ريادة الأعمال',
};

export const EDUCATION_STAGE_LABELS_AR: Record<EducationStage, string> = {
  [EducationStage.PRIMARY]: 'المرحلة الابتدائية',
  [EducationStage.PREP_SECONDARY]: 'الإعدادية والثانوية',
  [EducationStage.UNIVERSITY]: 'المرحلة الجامعية',
};

export const ORDER_STATUS_LABELS_AR: Record<OrderStatus, string> = {
  [OrderStatus.PENDING]: 'قيد الانتظار',
  [OrderStatus.AWAITING_PAYMENT]: 'بانتظار الدفع',
  [OrderStatus.PAID]: 'مدفوع',
  [OrderStatus.PROCESSING]: 'قيد التجهيز',
  [OrderStatus.SHIPPED]: 'تم الشحن',
  [OrderStatus.DELIVERED]: 'تم التسليم',
  [OrderStatus.CANCELLED]: 'ملغي',
  [OrderStatus.REFUNDED]: 'مسترد',
};

export const PRODUCT_STATUS_LABELS_AR: Record<ProductStatus, string> = {
  [ProductStatus.DRAFT]: 'مسودة',
  [ProductStatus.SUBMITTED]: 'بانتظار المراجعة',
  [ProductStatus.REVISION_REQUESTED]: 'يحتاج تعديل',
  [ProductStatus.APPROVED]: 'معتمد',
  [ProductStatus.PUBLISHED]: 'منشور في المعرض',
  [ProductStatus.ARCHIVED]: 'مؤرشف',
};
