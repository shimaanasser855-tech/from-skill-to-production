import {
  PrismaClient,
  UserRole,
  EducationStage,
  SkillCategory,
  SkillLevel,
  DeliveryMode,
  WorkshopStatus,
  EnrollmentStatus,
  AttendanceStatus,
  SubmissionStatus,
  ProductStatus,
  ApprovalDecision,
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  LedgerEntryType,
  LedgerDirection,
  GuardianConsentStatus,
  ExhibitionStatus,
  ExhibitionRegistrationStatus,
  SubscriptionPlan,
  SubscriptionStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import Decimal from 'decimal.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding من المهارة إلى الإنتاج database...');

  // Clean existing data in reverse dependency order for idempotent re-seed
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.productReview.deleteMany();
  await prisma.portfolio.deleteMany();
  await prisma.studentAchievement.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.certificate.deleteMany();
  await prisma.exhibitionRegistration.deleteMany();
  await prisma.exhibition.deleteMany();
  await prisma.withdrawalRequest.deleteMany();
  await prisma.financialLedger.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.productApproval.deleteMany();
  await prisma.productCost.deleteMany();
  await prisma.product.deleteMany();
  await prisma.assignmentSubmission.deleteMany();
  await prisma.assignment.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.workshop.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.trainerProfile.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.user.deleteMany();
  await prisma.institution.deleteMany();

  // 1. Institutions (Multi-Tenant Isolation)
  const alNoor = await prisma.institution.create({
    data: {
      slug: 'alnoor-academy',
      nameAr: 'مدارس ومجمع النور التعليمي الحديث',
      nameEn: 'Al-Noor Modern Educational Complex',
      type: 'SCHOOL',
      city: 'القاهرة',
      primaryColor: '#173B52',
      accentColor: '#28AFC0',
      studentSharePct: new Decimal('75.00'),
      institutionSharePct: new Decimal('20.00'),
      platformFeePct: new Decimal('5.00'),
      subscription: {
        create: {
          plan: SubscriptionPlan.GROWTH,
          monthlyPrice: new Decimal('4500.00'),
          maxStudents: 600,
          status: SubscriptionStatus.ACTIVE,
          currentPeriodEnd: new Date('2027-06-30T23:59:59Z'),
        },
      },
    },
  });

  const cairoEng = await prisma.institution.create({
    data: {
      slug: 'cairo-creative-hub',
      nameAr: 'مركز الإبداع الهندسي — جامعة القاهرة',
      nameEn: 'Cairo Creative Engineering Hub',
      type: 'UNIVERSITY',
      city: 'الجيزة',
      primaryColor: '#173B52',
      accentColor: '#28AFC0',
      studentSharePct: new Decimal('80.00'),
      institutionSharePct: new Decimal('15.00'),
      platformFeePct: new Decimal('5.00'),
      subscription: {
        create: {
          plan: SubscriptionPlan.ENTERPRISE,
          monthlyPrice: new Decimal('9500.00'),
          maxStudents: 2500,
          status: SubscriptionStatus.ACTIVE,
          currentPeriodEnd: new Date('2027-12-31T23:59:59Z'),
        },
      },
    },
  });

  const hash = (pw: string) => bcrypt.hashSync(pw, 10);

  // 2. Users (All 5 Roles + Primary Demo Student: Shaimaa Nasser)
  const superAdmin = await prisma.user.create({
    data: {
      email: 'superadmin@skilltoprod.com',
      passwordHash: hash('SuperAdmin@2026!'),
      arabicName: 'م. طارق الشاذلي',
      englishName: 'Tarek El-Shazly',
      displayName: 'طارق الشاذلي',
      role: UserRole.SUPER_ADMIN,
      phone: '+201001112233',
    },
  });

  const instAdminAlNoor = await prisma.user.create({
    data: {
      email: 'admin@alnoor.edu.eg',
      passwordHash: hash('InstAdmin@2026!'),
      arabicName: 'د. حازم المنصوري',
      englishName: 'Dr. Hazem El-Mansoury',
      displayName: 'د. حازم',
      role: UserRole.INSTITUTION_ADMIN,
      institutionId: alNoor.id,
      phone: '+201002223344',
    },
  });

  const instAdminCairo = await prisma.user.create({
    data: {
      email: 'admin@cairo-eng.edu.eg',
      passwordHash: hash('InstAdmin@2026!'),
      arabicName: 'أ.د. ليلى الحسيني',
      englishName: 'Prof. Laila El-Hosseiny',
      displayName: 'د. ليلى',
      role: UserRole.INSTITUTION_ADMIN,
      institutionId: cairoEng.id,
      phone: '+201003334455',
    },
  });

  const trainerSara = await prisma.user.create({
    data: {
      email: 'sara.trainer@alnoor.edu.eg',
      passwordHash: hash('Trainer@2026!'),
      arabicName: 'م. سارة عبد الله',
      englishName: 'Eng. Sara Abdullah',
      displayName: 'م. سارة',
      role: UserRole.TRAINER,
      institutionId: alNoor.id,
      phone: '+201015556677',
      trainerProfile: {
        create: {
          institutionId: alNoor.id,
          specialtyAr: 'الحرف اليدوية وتصميم المنتجات الإبداعية',
          bioAr: 'مصممة منتجات ومدربة معتمدة في الكروشيه والتطريز وتغليف المنتجات اليدوية بخبرة 8 سنوات.',
          yearsExperience: 8,
        },
      },
    },
  });

  const trainerKarim = await prisma.user.create({
    data: {
      email: 'karim.trainer@cairo-eng.edu.eg',
      passwordHash: hash('Trainer@2026!'),
      arabicName: 'م. كريم فتحي',
      englishName: 'Eng. Karim Fathy',
      displayName: 'م. كريم',
      role: UserRole.TRAINER,
      institutionId: cairoEng.id,
      phone: '+201098887766',
      trainerProfile: {
        create: {
          institutionId: cairoEng.id,
          specialtyAr: 'الطباعة ثلاثية الأبعاد وتطوير النماذج الأولية',
          bioAr: 'مهندس تصميم صناعي ومدرب معامل التصنيع الرقمي والطباعة ثلاثية الأبعاد.',
          yearsExperience: 6,
        },
      },
    },
  });

  // PRIMARY DEMO STUDENT: SHAIMAA NASSER (شيماء ناصر)
  const shaimaa = await prisma.user.create({
    data: {
      email: 'shaimaa@alnoor.edu.eg',
      passwordHash: hash('Shaimaa@2026!'),
      arabicName: 'شيماء ناصر',
      englishName: 'Shaimaa Nasser',
      displayName: 'شيماء',
      role: UserRole.STUDENT,
      institutionId: alNoor.id,
      avatarUrl: '/images/shaimaa-avatar.jpg',
      phone: '+201122334455',
      studentProfile: {
        create: {
          institutionId: alNoor.id,
          educationStage: EducationStage.PREP_SECONDARY,
          gradeOrFaculty: 'الصف الثاني الثانوي — مسار التصميم والحرف الإبداعية',
          bioAr: 'طالبة شغوفة بتحويل الحرف التراثية إلى منتجات عصرية قابلة للبيع، متخصصة في حقائب الكروشيه والتطريز اليدوي وتصوير المنتجات.',
          guardianName: 'أ. ناصر عبد الرحمن',
          guardianPhone: '+201122334400',
          guardianConsentStatus: GuardianConsentStatus.APPROVED,
          guardianConsentAt: new Date('2026-10-01T10:00:00Z'),
          portfolioPublic: true,
          profileCompletion: 92,
        },
      },
    },
  });

  const mahmoud = await prisma.user.create({
    data: {
      email: 'mahmoud@cairo-eng.edu.eg',
      passwordHash: hash('Student@2026!'),
      arabicName: 'محمود علاء',
      englishName: 'Mahmoud Alaa',
      displayName: 'محمود',
      role: UserRole.STUDENT,
      institutionId: cairoEng.id,
      phone: '+201223344556',
      studentProfile: {
        create: {
          institutionId: cairoEng.id,
          educationStage: EducationStage.UNIVERSITY,
          gradeOrFaculty: 'كلية الهندسة — الفرقة الثالثة',
          bioAr: 'طالب هندسة مهتم بالتصنيع الرقمي والطباعة ثلاثية الأبعاد وتطوير مصابيح الديكور المكتبي.',
          guardianConsentStatus: GuardianConsentStatus.NOT_REQUIRED,
          portfolioPublic: true,
          profileCompletion: 88,
        },
      },
    },
  });

  const customerNada = await prisma.user.create({
    data: {
      email: 'customer@example.com',
      passwordHash: hash('Customer@2026!'),
      arabicName: 'ندى خالد',
      englishName: 'Nada Khaled',
      displayName: 'ندى',
      role: UserRole.CUSTOMER,
      phone: '+201556667788',
    },
  });

  // 3. Skills Catalog (All 15 Categories from Section 8)
  const skillsData = [
    {
      slug: 'crochet-bags-design',
      titleAr: 'تصميم وصناعة حقائب الكروشيه العصرية',
      titleEn: 'Modern Crochet Bag Making',
      category: SkillCategory.CROCHET,
      educationStage: EducationStage.PREP_SECONDARY,
      level: SkillLevel.BEGINNER,
      descriptionAr: 'تعلّم الغرز الأساسية والمتقدمة لصناعة حقائب عملية متينة بخيوط المكرمية والقطن مع بطانة احترافية.',
      objectivesAr: ['إتقان قراءة الباترون واختيار الخيوط المناسبة', 'تنفيذ غرزة السنبلة والحشو المزدوجة', 'تركيب البطانة والإكسسوارات المعدنية وحساب التكلفة'],
      requiredMaterialsAr: ['خيط قطن مكرمية 3 مم', 'إبرة كروشيه مقاس 4.5', 'قماش بطانة وسحّاب معدني'],
      recommendedProjects: ['حقيبة يد يومية من خيط القطن', 'حافظة لابتوب كروشيه مبطنة'],
      estimatedHours: 18,
      imageUrl: '/images/prod-crochet-bag.jpg',
    },
    {
      slug: 'hand-embroidery-art',
      titleAr: 'التطريز اليدوي على الحقائب والمنسوجات',
      titleEn: 'Hand Embroidery on Textiles',
      category: SkillCategory.EMBROIDERY,
      educationStage: EducationStage.PREP_SECONDARY,
      level: SkillLevel.BEGINNER,
      descriptionAr: 'مهارة تطبيق الغرز النباتية والهندسية الحديثة على حقائب القماش والملابس لإنتاج قطع فنية مميزة.',
      objectivesAr: ['نقل التصميم على القماش باحترافية', 'تطبيق 8 غرز تطريز أساسية', 'تثبيت الخيوط والعناية بالمنتج النهائي'],
      requiredMaterialsAr: ['طارة تطريز خشبية', 'خيوط مولينيه قطنية', 'قماش كانفاس طبيعي'],
      recommendedProjects: ['حقيبة قماشية مطرزة بالورود', 'لوحة قماشية مؤطرة بالاسم'],
      estimatedHours: 14,
      imageUrl: '/images/workshop-handicrafts.jpg',
    },
    {
      slug: 'ceramic-handicrafts',
      titleAr: 'تشكيل الخزف والفخار اليدوي',
      titleEn: 'Handcrafted Ceramics & Pottery',
      category: SkillCategory.HANDICRAFTS,
      educationStage: EducationStage.PREP_SECONDARY,
      level: SkillLevel.INTERMEDIATE,
      descriptionAr: 'من العجن والتشكيل اليدوي إلى الحرق والطلاء الزجاجي لصناعة فازات وشمعدانات خزفية جاهزة للتسويق.',
      objectivesAr: ['تشكيل الطين بطريقة الشرائح والحبال', 'صنفرة وتنعيم القطع قبل الحرق', 'استخدام الجليز الآمن والتغليف ضد الكسر'],
      requiredMaterialsAr: ['طين أسواني أو أبيض نقي', 'أدوات نحت خشبية', 'ألوان جليز خزفية'],
      recommendedProjects: ['شمعدان خزفي معاصر', 'مجموعة أكواب قهوة يدوية'],
      estimatedHours: 20,
      imageUrl: '/images/prod-ceramic-candle.jpg',
    },
    {
      slug: '3d-printing-product-dev',
      titleAr: 'الطباعة ثلاثية الأبعاد: من التصميم للمنتج',
      titleEn: '3D Printing: From CAD to Product',
      category: SkillCategory.THREE_D_PRINTING,
      educationStage: EducationStage.UNIVERSITY,
      level: SkillLevel.INTERMEDIATE,
      descriptionAr: 'تصميم المجسمات الهندسية والمنتجات الديكورية باستخدام CAD وإعداد شرائح الطباعة بخامات PLA الصديقة للبيئة.',
      objectivesAr: ['تصميم نماذج 3D قابلة للطباعة بدون أخطاء', 'ضبط إعدادات السلايسر وجودة السطح', 'تجميع الدوائر الكهربائية البسيطة للمصابيح'],
      requiredMaterialsAr: ['بكرة خيط PLA حيوي', 'وحدة إضاءة LED دافئة', 'أدوات تشطيب وصنفرة'],
      recommendedProjects: ['مصباح مكتبي هندسي', 'منظم أدوات مكتب معياري'],
      estimatedHours: 24,
      imageUrl: '/images/workshop-3d-printing.jpg',
    },
    {
      slug: 'modern-sewing-fashion',
      titleAr: 'الخياطة وتصميم الإكسسوارات القماشية',
      titleEn: 'Sewing & Textile Accessories',
      category: SkillCategory.SEWING,
      educationStage: EducationStage.PREP_SECONDARY,
      level: SkillLevel.BEGINNER,
      descriptionAr: 'أساسيات القص والخياطة على الماكينة لإنتاج حقائب مستدامة ومقالم وأغطية منظمة للاستخدام اليومي.',
      objectivesAr: ['التحكم في ماكينة الخياطة وأمان التشغيل', 'قص الباترون وحساب الزيادات', 'تقفيل الحواف بإتقان تجاري'],
      requiredMaterialsAr: ['قماش كتان أو جينز معاد تدويره', 'خيوط بوليستر', 'مقص أقمشة ودبابيس'],
      recommendedProjects: ['طقم مقالم منظم للطلبة', 'حقيبة تسوق قابلة للطي'],
      estimatedHours: 16,
      imageUrl: '/images/hero-craft.jpg',
    },
    {
      slug: 'acrylic-canvas-painting',
      titleAr: 'الرسم بالألوان الأكريليك وتصميم اللوحات',
      titleEn: 'Acrylic Painting & Wall Art',
      category: SkillCategory.PAINTING,
      educationStage: EducationStage.PRIMARY,
      level: SkillLevel.BEGINNER,
      descriptionAr: 'استكشاف نظريات الألوان والتركيب البصري لرسم لوحات جدارية عصرية تصلح للديكور المنزلي والمكتبي.',
      objectivesAr: ['مزج الألوان وخلق التدرجات', 'بناء تكوين بصري متوازن', 'حماية اللوحة بالورنيش وتجهيزها للتعليق'],
      requiredMaterialsAr: ['كانفاس مشدود 30×40 سم', 'ألوان أكريليك عالية الجودة', 'فرش مسطحة ومدببة'],
      recommendedProjects: ['لوحة أكريليك تجريدية لديكور المكتب'],
      estimatedHours: 12,
      imageUrl: '/images/prod-acrylic-art.jpg',
    },
    {
      slug: 'creative-drawing-sketch',
      titleAr: 'الرسم المعماري والاسكتش الإبداعي',
      titleEn: 'Creative Sketching & Illustration',
      category: SkillCategory.DRAWING,
      educationStage: EducationStage.PRIMARY,
      level: SkillLevel.BEGINNER,
      descriptionAr: 'تطوير مهارات الخط والظل والنور وتحويل الرسومات اليدوية إلى بطاقات بريدية وفواصل كتب.',
      objectivesAr: ['ضبط النسب والمنظور الأساسي', 'التظليل بأقلام الرصاص والتحبير', 'رقمنة الرسم للطباعة'],
      requiredMaterialsAr: ['كراسة رسم 200 جم', 'أقلام تحبير مقاومة للماء', 'أقلام رصاص درجات مختلفة'],
      recommendedProjects: ['سلسلة فواصل كتب فنية مطبوعة'],
      estimatedHours: 10,
      imageUrl: '/images/prod-wood-frame.jpg',
    },
    {
      slug: 'product-photography-mobile',
      titleAr: 'تصوير المنتجات بالموبايل والإضاءة البسيطة',
      titleEn: 'Commercial Product Photography',
      category: SkillCategory.PHOTOGRAPHY,
      educationStage: EducationStage.PREP_SECONDARY,
      level: SkillLevel.BEGINNER,
      descriptionAr: 'كيف تصوّر منتجاتك اليدوية بإضاءة طبيعية وخلفيات نظيفة لتبدو كمنتجات متاجر عالمية.',
      objectivesAr: ['توجيه الإضاءة الجانبية وإزالة الظلال القاسية', 'تنسيق الخلفية وزاوية 45 درجة', 'تعديل الألوان باعتدال قبل النشر'],
      requiredMaterialsAr: ['هاتف ذكي بكاميرا واضحة', 'لوح عاكس أبيض', 'خلفية ورقية محايدة'],
      recommendedProjects: ['ملف صور متكامل لـ 3 منتجات طلابية'],
      estimatedHours: 9,
      imageUrl: '/images/hero-craft.jpg',
    },
    {
      slug: 'graphic-design-packaging',
      titleAr: 'التصميم الجرافيكي وهوية التغليف',
      titleEn: 'Graphic Design & Brand Packaging',
      category: SkillCategory.GRAPHIC_DESIGN,
      educationStage: EducationStage.UNIVERSITY,
      level: SkillLevel.INTERMEDIATE,
      descriptionAr: 'تصميم الشعارات وبطاقات الشكر وملصقات التغليف التي ترفع قيمة المنتج الطلابي في المعرض.',
      objectivesAr: ['اختيار الخطوط العربية المتناسقة', 'تصميم ملصق سعر وبطاقة تعريف بالمنتج', 'تجهيز ملفات الطباعة CMYK'],
      requiredMaterialsAr: ['حاسوب وبرامج تصميم متجهي', 'ورق كرافت وستيكر مطبوع'],
      recommendedProjects: ['هوية تغليف كاملة لعلامة طالب منتج'],
      estimatedHours: 16,
      imageUrl: '/images/prod-wood-frame.jpg',
    },
    {
      slug: 'web-development-storefront',
      titleAr: 'تطوير المواقع والتطبيقات التفاعلية',
      titleEn: 'Modern Web Development',
      category: SkillCategory.WEB_DEVELOPMENT,
      educationStage: EducationStage.UNIVERSITY,
      level: SkillLevel.INTERMEDIATE,
      descriptionAr: 'بناء واجهات ويب متجاوبة وصفحات عرض منتجات وتجارب مستخدم احترافية تدعم اللغة العربية.',
      objectivesAr: ['إتقان HTML/CSS وReact الحديثة', 'بناء نماذج طلبات وسلة تسوق تفاعلية', 'نشر المشروع ومشاركته في ملف الأعمال'],
      requiredMaterialsAr: ['جهاز حاسوب واتصال إنترنت'],
      recommendedProjects: ['صفحة هبوط تفاعلية لمعرض المدرسة'],
      estimatedHours: 24,
      imageUrl: '/images/workshop-3d-printing.jpg',
    },
    {
      slug: 'programming-fundamentals-makers',
      titleAr: 'أساسيات البرمجة والأتمتة الذكية',
      titleEn: 'Programming for Creators',
      category: SkillCategory.PROGRAMMING,
      educationStage: EducationStage.UNIVERSITY,
      level: SkillLevel.BEGINNER,
      descriptionAr: 'تعلّم التفكير الخوارزمي وكتابة سكريبتات برمجية لحساب المخزون والتكاليف وأتمتة المشاريع.',
      objectivesAr: ['بناء دوال حسابية دقيقة', 'ربط البيانات بالواجهات', 'تطبيق اختبارات التحقق الأساسية'],
      requiredMaterialsAr: ['حاسوب محمول وبيئة تطوير TypeScript/Python'],
      recommendedProjects: ['حاسبة تسعير ذكية للحرفيين'],
      estimatedHours: 20,
      imageUrl: '/images/workshop-3d-printing.jpg',
    },
    {
      slug: 'product-design-prototyping',
      titleAr: 'تصميم المنتجات والنحت الجلدي والخشبي',
      titleEn: 'Product Design & Leather/Wood Craft',
      category: SkillCategory.PRODUCT_DESIGN,
      educationStage: EducationStage.UNIVERSITY,
      level: SkillLevel.INTERMEDIATE,
      descriptionAr: 'تحويل الفكرة من اسكتش أولي إلى منتج متكامل من الجلد الطبيعي أو الخشب المحروق مع مراعاة بيئة الاستخدام.',
      objectivesAr: ['رسم الأبعاد الهندسية للمنتج', 'اختبار متانة الخامات والتشطيب', 'إعداد دليل الاستخدام والتغليف'],
      requiredMaterialsAr: ['جلد طبيعي أو خشب زان', 'أدوات حرق الخشب وخياطة الجلد'],
      recommendedProjects: ['مقلمة جلدية مخيطة باليد', 'إطار خشبي محروق باليد'],
      estimatedHours: 18,
      imageUrl: '/images/prod-leather-pouch.jpg',
    },
    {
      slug: 'digital-marketing-storytelling',
      titleAr: 'التسويق وسرد قصة المنتج في المعرض',
      titleEn: 'Product Marketing & Storytelling',
      category: SkillCategory.MARKETING,
      educationStage: EducationStage.UNIVERSITY,
      level: SkillLevel.BEGINNER,
      descriptionAr: 'صياغة وصف بيعي مقنع وتنسيق جناح المعرض وتقديم عرض شفهي احترافي للزوار والعملاء.',
      objectivesAr: ['كتابة وصف منتج يبرز القيمة والحرفة', 'تحديد الجمهور المستهدف وسعر التنافس', 'إدارة عرض المعرض الواقعي والإلكتروني'],
      requiredMaterialsAr: ['بطاقات تعريف المنتج', 'دفتر خطة تسويقية'],
      recommendedProjects: ['حملة إطلاق منتج لمعرض نهاية الفصل'],
      estimatedHours: 10,
      imageUrl: '/images/exhibition-booth.jpg',
    },
    {
      slug: 'upcycling-eco-crafts',
      titleAr: 'إعادة التدوير وصناعة الهدايا المستدامة',
      titleEn: 'Eco-Friendly Recycling Crafts',
      category: SkillCategory.RECYCLING,
      educationStage: EducationStage.PRIMARY,
      level: SkillLevel.BEGINNER,
      descriptionAr: 'تحويل الورق والكرتون والأقمشة الزائدة إلى منتجات فنية آمنة ومفيدة للمدرسة والمنزل.',
      objectivesAr: ['فرز الخامات القابلة لإعادة التدوير بأمان', 'تشكيل عجينة الورق والكرتون المقوى', 'تلوين وتغليف الهدايا المستدامة'],
      requiredMaterialsAr: ['ورق معاد تدويره', 'غراء أبيض آمن للأطفال', 'ألوان مائية وأكريليك'],
      recommendedProjects: ['منظم أقلام صديق للبيئة', 'فواصل ودفاتر يدوية معادة التدوير'],
      estimatedHours: 8,
      imageUrl: '/images/workshop-handicrafts.jpg',
    },
    {
      slug: 'student-entrepreneurship-pricing',
      titleAr: 'ريادة الأعمال وتسعير المنتجات الطلابية',
      titleEn: 'Student Entrepreneurship & Pricing',
      category: SkillCategory.ENTREPRENEURSHIP,
      educationStage: EducationStage.PREP_SECONDARY,
      level: SkillLevel.INTERMEDIATE,
      descriptionAr: 'فهم دورة الإنتاج الكاملة من حساب تكلفة الخامات والوقت إلى تحديد هامش الربح وإدارة الأرباح.',
      objectivesAr: ['حساب التكلفة المباشرة وغير المباشرة بدقة', 'تحديد هامش ربح عادل ومنافس', 'فهم نظام تقاسم العائد مع المؤسسة'],
      requiredMaterialsAr: ['حاسبة التكاليف على المنصة', 'جدول متابعة المبيعات'],
      recommendedProjects: ['خطة عمل مصغرة لمنتج جاهز للبيع'],
      estimatedHours: 12,
      imageUrl: '/images/exhibition-booth.jpg',
    },
  ];

  const createdSkills: Record<string, any> = {};
  for (const s of skillsData) {
    createdSkills[s.slug] = await prisma.skill.create({ data: s });
  }

  // 4. Workshops (with Lessons, Assignments, Enrollments)
  const wCrochet = await prisma.workshop.create({
    data: {
      institutionId: alNoor.id,
      skillId: createdSkills['crochet-bags-design'].id,
      trainerId: trainerSara.id,
      titleAr: 'ورشة حقائب الكروشيه العصرية: من الغرزة إلى المعرض',
      slug: 'modern-crochet-bags-alnoor',
      descriptionAr: 'ورشة عملية متكاملة تصمم فيها الطالبة حقيبة كروشيه متقنة بخيوط القطن الطبيعي، وتتعلم تبطينها وتصويرها وتسعيرها للبيع في المعرض.',
      educationStage: EducationStage.PREP_SECONDARY,
      deliveryMode: DeliveryMode.IN_PERSON,
      locationAr: 'معمل الفنون والحرف — مبنى النور (قاعة 3)',
      scheduleSummary: 'الأحد والأربعاء · 3:30 م',
      startDate: new Date('2026-11-01T13:30:00Z'),
      endDate: new Date('2026-12-20T15:30:00Z'),
      durationWeeks: 6,
      capacity: 18,
      enrolledCount: 14,
      price: new Decimal('0.00'),
      status: WorkshopStatus.IN_PROGRESS,
      coverImageUrl: '/images/prod-crochet-bag.jpg',
      lessons: {
        create: [
          { orderIndex: 1, titleAr: 'مقدمة الخامات واختيار الخيط والإبرة', descriptionAr: 'التعرف على أنواع خيوط المكرمية والقطن واختيار الألوان المتناسقة.', sessionDate: new Date('2026-11-01T13:30:00Z'), durationMinutes: 90, stepType: 'LEARN', resourceNameAr: 'دليل الخيوط والغرز PDF', resourceUrl: '/images/prod-crochet-bag.jpg' },
          { orderIndex: 2, titleAr: 'تنفيذ القاعدة وغرزة السنبلة المتماسكة', descriptionAr: 'بناء قاعدة الحقيبة البيضاوية وضبط شد الخيط.', sessionDate: new Date('2026-11-08T13:30:00Z'), durationMinutes: 90, stepType: 'PRACTICE', resourceNameAr: 'باترون القاعدة المقوى', resourceUrl: '/images/prod-crochet-bag.jpg' },
          { orderIndex: 3, titleAr: 'رفع جسم الحقيبة وتركيب البطانة واليد', descriptionAr: 'تشكيل الجوانب وتثبيت البطانة الداخلية والسحّاب.', sessionDate: new Date('2026-11-15T13:30:00Z'), durationMinutes: 120, stepType: 'PRODUCE' },
          { orderIndex: 4, titleAr: 'تصوير المنتج وحساب التكلفة والتسعير', descriptionAr: 'إدخال تكاليف الخامات وساعات العمل ونشر المنتج في المعرض.', sessionDate: new Date('2026-12-08T13:30:00Z'), durationMinutes: 90, stepType: 'EXHIBIT' },
        ],
      },
      assignments: {
        create: [
          { titleAr: 'تسليم عينة الغرزة واختيار لوحة الألوان', instructionsAr: 'ارفعي صورة لعينة الغرزة مع ذكر نوع الخيط المختار.', dueDate: new Date('2026-11-12T20:00:00Z'), maxScore: 100 },
          { titleAr: 'المشروع النهائي: حقيبة جاهزة للمعرض', instructionsAr: 'إرفاق صور الحقيبة بعد التبطين واستمارة حساب التكلفة.', dueDate: new Date('2026-12-10T20:00:00Z'), maxScore: 100 },
        ],
      },
    },
    include: { lessons: true, assignments: true },
  });

  const wEmbroidery = await prisma.workshop.create({
    data: {
      institutionId: alNoor.id,
      skillId: createdSkills['hand-embroidery-art'].id,
      trainerId: trainerSara.id,
      titleAr: 'التطريز اليدوي وتصميم الحقائب القماشية',
      slug: 'embroidery-tote-workshop-alnoor',
      descriptionAr: 'تطبيق غرز التطريز النباتية على حقائب الكانفاس الطبيعية وإعدادها كتشكيلة هدايا جاهزة للبيع.',
      educationStage: EducationStage.PREP_SECONDARY,
      deliveryMode: DeliveryMode.IN_PERSON,
      locationAr: 'ورشة الإبداع اليدوي — مدرسة النور',
      scheduleSummary: 'الإثنين · 4:00 م',
      startDate: new Date('2026-10-05T14:00:00Z'),
      endDate: new Date('2026-11-18T16:00:00Z'),
      durationWeeks: 5,
      capacity: 15,
      enrolledCount: 12,
      price: new Decimal('0.00'),
      status: WorkshopStatus.COMPLETED,
      coverImageUrl: '/images/workshop-handicrafts.jpg',
      lessons: {
        create: [
          { orderIndex: 1, titleAr: 'رسم الباترون النباتي على القماش', descriptionAr: 'تجهيز الطارة ونقل التصميم بدقة.', sessionDate: new Date('2026-10-05T14:00:00Z'), durationMinutes: 90, stepType: 'LEARN' },
          { orderIndex: 2, titleAr: 'تطبيق الغرز المتقدمة وتثبيت الألوان', descriptionAr: 'غرزة الحشو والفرع واللؤلؤة الفرنسية.', sessionDate: new Date('2026-10-19T14:00:00Z'), durationMinutes: 90, stepType: 'PRODUCE' },
          { orderIndex: 3, titleAr: 'التغليف والتسليم للمعرض', descriptionAr: 'كي القماش وتجهيز بطاقة العناية والتسعير.', sessionDate: new Date('2026-11-10T14:00:00Z'), durationMinutes: 90, stepType: 'EXHIBIT' },
        ],
      },
    },
    include: { lessons: true },
  });

  const wCeramics = await prisma.workshop.create({
    data: {
      institutionId: alNoor.id,
      skillId: createdSkills['ceramic-handicrafts'].id,
      trainerId: trainerSara.id,
      titleAr: 'صناعة الخزف والشمعدانات اليدوية',
      slug: 'ceramics-candle-workshop-alnoor',
      descriptionAr: 'تعلم التشكيل اليدوي بالطين وتجفيف وحرق القطع لإنتاج تحف منزلية دافئة قابلة للتسويق.',
      educationStage: EducationStage.PREP_SECONDARY,
      deliveryMode: DeliveryMode.HYBRID,
      locationAr: 'استوديو الخزف — مجمع النور',
      scheduleSummary: 'الخميس · 3:00 م',
      startDate: new Date('2026-11-25T13:00:00Z'),
      endDate: new Date('2027-01-15T15:00:00Z'),
      durationWeeks: 6,
      capacity: 16,
      enrolledCount: 9,
      price: new Decimal('0.00'),
      status: WorkshopStatus.PUBLISHED,
      coverImageUrl: '/images/prod-ceramic-candle.jpg',
      lessons: {
        create: [
          { orderIndex: 1, titleAr: 'تحضير الطين وأساليب التشكيل اليدوي', descriptionAr: 'التعامل مع القوام وتجنب فقاعات الهواء.', sessionDate: new Date('2026-12-10T13:00:00Z'), durationMinutes: 90, stepType: 'LEARN' },
          { orderIndex: 2, titleAr: 'التلوين والتزجيج والحرق', descriptionAr: 'تطبيق الألوان الأرضية واللمسات النهائية.', sessionDate: new Date('2026-12-24T13:00:00Z'), durationMinutes: 120, stepType: 'PRODUCE' },
        ],
      },
    },
  });

  const wPhoto = await prisma.workshop.create({
    data: {
      institutionId: alNoor.id,
      skillId: createdSkills['product-photography-mobile'].id,
      trainerId: trainerSara.id,
      titleAr: 'تصوير المنتجات بالموبايل باحترافية',
      slug: 'product-photo-alnoor',
      descriptionAr: 'دورة عملية قصيرة لتحويل صور المنتجات إلى صور متاجر إلكترونية مشرقة وجذابة.',
      educationStage: EducationStage.PREP_SECONDARY,
      deliveryMode: DeliveryMode.ONLINE,
      locationAr: 'بث تفاعلي أونلاين',
      scheduleSummary: 'السبت · 1:00 م',
      startDate: new Date('2026-12-05T11:00:00Z'),
      endDate: new Date('2026-12-26T13:00:00Z'),
      durationWeeks: 3,
      capacity: 25,
      enrolledCount: 17,
      price: new Decimal('0.00'),
      status: WorkshopStatus.PUBLISHED,
      coverImageUrl: '/images/hero-craft.jpg',
      lessons: {
        create: [
          { orderIndex: 1, titleAr: 'توزيع الإضاءة الطبيعية والزوايا', descriptionAr: 'ضبط الإضاءة الجانبية واستخدام العاكس.', sessionDate: new Date('2026-12-05T11:00:00Z'), durationMinutes: 75, stepType: 'LEARN' },
        ],
      },
    },
  });

  const w3D = await prisma.workshop.create({
    data: {
      institutionId: cairoEng.id,
      skillId: createdSkills['3d-printing-product-dev'].id,
      trainerId: trainerKarim.id,
      titleAr: 'الطباعة ثلاثية الأبعاد: من التصميم للمنتج',
      slug: '3d-printing-cairo-eng',
      descriptionAr: 'تصميم المجسمات على الكمبيوتر وضبط إعدادات الطابعة وتصنيع مصابيح مكتبية وإكسسوارات عملية للبيع.',
      educationStage: EducationStage.UNIVERSITY,
      deliveryMode: DeliveryMode.IN_PERSON,
      locationAr: 'معمل التصنيع الرقمي — قاعة 2',
      scheduleSummary: 'السبت والثلاثاء · 4:00 م',
      startDate: new Date('2026-11-10T14:00:00Z'),
      endDate: new Date('2026-12-28T16:00:00Z'),
      durationWeeks: 6,
      capacity: 20,
      enrolledCount: 17,
      price: new Decimal('0.00'),
      status: WorkshopStatus.IN_PROGRESS,
      coverImageUrl: '/images/workshop-3d-printing.jpg',
      lessons: {
        create: [
          { orderIndex: 1, titleAr: 'أساسيات التصميم ثلاثي الأبعاد CAD', descriptionAr: 'بناء المجسمات البارامترية.', sessionDate: new Date('2026-11-10T14:00:00Z'), durationMinutes: 90, stepType: 'LEARN' },
          { orderIndex: 2, titleAr: 'إعدادات الطباعة وخامات PLA', descriptionAr: 'ضبط سمك الطبقات والدعامات.', sessionDate: new Date('2026-11-17T14:00:00Z'), durationMinutes: 90, stepType: 'PRACTICE' },
          { orderIndex: 3, titleAr: 'تصنيع المصباح المكتبي واختبار الإضاءة', descriptionAr: 'طباعة النموذج النهائي وتجميع الإضاءة.', sessionDate: new Date('2026-12-09T14:00:00Z'), durationMinutes: 120, stepType: 'PRODUCE' },
        ],
      },
    },
    include: { lessons: true },
  });

  // Enrollments for Shaimaa & Mahmoud
  const shaimaaEnrollCrochet = await prisma.enrollment.create({
    data: {
      workshopId: wCrochet.id,
      studentId: shaimaa.id,
      institutionId: alNoor.id,
      status: EnrollmentStatus.ACTIVE,
      progressPct: 75,
      currentStep: 3,
    },
  });

  const shaimaaEnrollEmbroidery = await prisma.enrollment.create({
    data: {
      workshopId: wEmbroidery.id,
      studentId: shaimaa.id,
      institutionId: alNoor.id,
      status: EnrollmentStatus.COMPLETED,
      progressPct: 100,
      currentStep: 4,
      completedAt: new Date('2026-11-18T16:00:00Z'),
    },
  });

  await prisma.enrollment.create({
    data: {
      workshopId: wPhoto.id,
      studentId: shaimaa.id,
      institutionId: alNoor.id,
      status: EnrollmentStatus.ACTIVE,
      progressPct: 40,
      currentStep: 2,
    },
  });

  await prisma.enrollment.create({
    data: {
      workshopId: w3D.id,
      studentId: mahmoud.id,
      institutionId: cairoEng.id,
      status: EnrollmentStatus.ACTIVE,
      progressPct: 68,
      currentStep: 3,
    },
  });

  // Attendance & Submissions for Shaimaa
  await prisma.attendance.createMany({
    data: [
      { lessonId: wCrochet.lessons[0].id, enrollmentId: shaimaaEnrollCrochet.id, studentId: shaimaa.id, recordedById: trainerSara.id, status: AttendanceStatus.PRESENT },
      { lessonId: wCrochet.lessons[1].id, enrollmentId: shaimaaEnrollCrochet.id, studentId: shaimaa.id, recordedById: trainerSara.id, status: AttendanceStatus.PRESENT },
      { lessonId: wCrochet.lessons[2].id, enrollmentId: shaimaaEnrollCrochet.id, studentId: shaimaa.id, recordedById: trainerSara.id, status: AttendanceStatus.PRESENT },
    ],
  });

  await prisma.assignmentSubmission.create({
    data: {
      assignmentId: wCrochet.assignments[0].id,
      studentId: shaimaa.id,
      notesAr: 'تم اختيار خيط قطن مكرمية بلون الرمل الدافئ مع بطانة تيل ناعمة.',
      attachmentUrl: '/images/prod-crochet-bag.jpg',
      status: SubmissionStatus.GRADED,
      score: 96,
      feedbackAr: 'تنسيق لوني رائع وغرزة متساوية الشد جداً يا شيماء، أحسنتِ!',
      gradedById: trainerSara.id,
      gradedAt: new Date('2026-11-14T12:00:00Z'),
    },
  });

  // 5. Products & Decimal Cost Breakdown (Shaimaa + Mahmoud + Institution Peers)
  const pCrochetBag = await prisma.product.create({
    data: {
      institutionId: alNoor.id,
      studentId: shaimaa.id,
      workshopId: wCrochet.id,
      skillId: createdSkills['crochet-bags-design'].id,
      titleAr: 'شنطة كروشيه يدوية مبطنة بخيط القطن',
      slug: 'shaimaa-crochet-tote-bag',
      descriptionAr: 'حقيبة كتف أنيقة مصنوعة يدوياً من خيط القطن الطبيعي، مبطنة من الداخل بقماش قطني متين مع جيب داخلي، مناسبة للجامعة والخروج اليومي.',
      category: SkillCategory.CROCHET,
      status: ProductStatus.PUBLISHED,
      images: ['/images/prod-crochet-bag.jpg'],
      primaryImageUrl: '/images/prod-crochet-bag.jpg',
      stockQty: 8,
      soldCount: 5,
      viewCount: 184,
      ratingAvg: new Decimal('4.90'),
      reviewCount: 4,
      featured: true,
      cost: {
        create: {
          materialsBreakdown: [
            { name: 'خيط قطن مكرمية (400 جم)', unitCost: '85.00', qty: '1', total: '85.00' },
            { name: 'قماش بطانة وسحّاب معدني', unitCost: '30.00', qty: '1', total: '30.00' },
          ],
          rawMaterialCost: new Decimal('115.00'),
          laborHours: new Decimal('3.00'),
          laborRatePerHour: new Decimal('25.00'),
          laborCost: new Decimal('75.00'),
          packagingCost: new Decimal('15.00'),
          additionalCost: new Decimal('10.00'),
          totalProductionCost: new Decimal('215.00'),
          sellingPrice: new Decimal('320.00'),
          expectedProfit: new Decimal('105.00'),
          profitMarginPct: new Decimal('32.81'),
          studentSharePct: new Decimal('75.00'),
          institutionSharePct: new Decimal('20.00'),
          platformSharePct: new Decimal('5.00'),
        },
      },
      approvals: {
        create: {
          reviewerId: trainerSara.id,
          institutionId: alNoor.id,
          decision: ApprovalDecision.APPROVED,
          feedbackAr: 'منتج متقن التشطيب ومناسب للسعر السوقي، تمت الموافقة على النشر في المعرض.',
        },
      },
    },
  });

  const pWoodFrame = await prisma.product.create({
    data: {
      institutionId: alNoor.id,
      studentId: shaimaa.id,
      workshopId: wEmbroidery.id,
      skillId: createdSkills['hand-embroidery-art'].id,
      titleAr: 'برواز خشب محروق ومزخرف باليد',
      slug: 'shaimaa-pyrography-wood-frame',
      descriptionAr: 'إطار صور خشبي طبيعي مزخرف يدوياً بفن الحرق الهندسي، مصقول بزيت طبيعي لحماية الخشب ومجهز للتعليق أو المكتب.',
      category: SkillCategory.HANDICRAFTS,
      status: ProductStatus.PUBLISHED,
      images: ['/images/prod-wood-frame.jpg'],
      primaryImageUrl: '/images/prod-wood-frame.jpg',
      stockQty: 6,
      soldCount: 3,
      viewCount: 92,
      ratingAvg: new Decimal('4.80'),
      reviewCount: 2,
      featured: true,
      cost: {
        create: {
          materialsBreakdown: [
            { name: 'إطار خشب زان خام', unitCost: '55.00', qty: '1', total: '55.00' },
            { name: 'زيت تشطيب وصنفرة', unitCost: '15.00', qty: '1', total: '15.00' },
          ],
          rawMaterialCost: new Decimal('70.00'),
          laborHours: new Decimal('2.00'),
          laborRatePerHour: new Decimal('20.00'),
          laborCost: new Decimal('40.00'),
          packagingCost: new Decimal('15.00'),
          additionalCost: new Decimal('5.00'),
          totalProductionCost: new Decimal('130.00'),
          sellingPrice: new Decimal('210.00'),
          expectedProfit: new Decimal('80.00'),
          profitMarginPct: new Decimal('38.10'),
          studentSharePct: new Decimal('75.00'),
          institutionSharePct: new Decimal('20.00'),
          platformSharePct: new Decimal('5.00'),
        },
      },
      approvals: {
        create: {
          reviewerId: trainerSara.id,
          institutionId: alNoor.id,
          decision: ApprovalDecision.APPROVED,
          feedbackAr: 'تفاصيل النقش متناسقة والتغليف ممتاز.',
        },
      },
    },
  });

  const pCeramicCandle = await prisma.product.create({
    data: {
      institutionId: alNoor.id,
      studentId: shaimaa.id,
      workshopId: wCeramics.id,
      skillId: createdSkills['ceramic-handicrafts'].id,
      titleAr: 'شمعدان خزفي وفازة طينية مطفية',
      slug: 'shaimaa-ceramic-candle-set',
      descriptionAr: 'طقم ديكور خزفي مشكل باليد بلون أخضر مائل للرمادي وتيراكوتا مطفي، مثالي لطاولات القهوة والهدايا.',
      category: SkillCategory.HANDICRAFTS,
      status: ProductStatus.SUBMITTED, // Awaiting Trainer Approval!
      images: ['/images/prod-ceramic-candle.jpg'],
      primaryImageUrl: '/images/prod-ceramic-candle.jpg',
      stockQty: 5,
      soldCount: 0,
      viewCount: 14,
      ratingAvg: new Decimal('0.00'),
      reviewCount: 0,
      featured: false,
      cost: {
        create: {
          materialsBreakdown: [
            { name: 'طين خزفي وألوان جليز', unitCost: '60.00', qty: '1', total: '60.00' },
            { name: 'شمعة شمع صويا طبيعي', unitCost: '25.00', qty: '1', total: '25.00' },
          ],
          rawMaterialCost: new Decimal('85.00'),
          laborHours: new Decimal('2.50'),
          laborRatePerHour: new Decimal('20.00'),
          laborCost: new Decimal('50.00'),
          packagingCost: new Decimal('20.00'),
          additionalCost: new Decimal('10.00'),
          totalProductionCost: new Decimal('165.00'),
          sellingPrice: new Decimal('260.00'),
          expectedProfit: new Decimal('95.00'),
          profitMarginPct: new Decimal('36.54'),
          studentSharePct: new Decimal('75.00'),
          institutionSharePct: new Decimal('20.00'),
          platformSharePct: new Decimal('5.00'),
        },
      },
    },
  });

  // Draft product for Shaimaa
  await prisma.product.create({
    data: {
      institutionId: alNoor.id,
      studentId: shaimaa.id,
      workshopId: wEmbroidery.id,
      skillId: createdSkills['acrylic-canvas-painting'].id,
      titleAr: 'لوحة أكريليك تجريدية لديكور المكتب',
      slug: 'shaimaa-acrylic-canvas-draft',
      descriptionAr: 'لوحة فنية بألوان التركواز والكحلي والخوخي الدافئ، قيد استكمال صور الزوايا قبل التقديم للمراجعة.',
      category: SkillCategory.PAINTING,
      status: ProductStatus.DRAFT,
      images: ['/images/prod-acrylic-art.jpg'],
      primaryImageUrl: '/images/prod-acrylic-art.jpg',
      stockQty: 3,
      cost: {
        create: {
          materialsBreakdown: [{ name: 'لوحة كانفاس وألوان أكريليك', unitCost: '95.00', qty: '1', total: '95.00' }],
          rawMaterialCost: new Decimal('95.00'),
          laborHours: new Decimal('2.00'),
          laborRatePerHour: new Decimal('25.00'),
          laborCost: new Decimal('50.00'),
          packagingCost: new Decimal('15.00'),
          additionalCost: new Decimal('5.00'),
          totalProductionCost: new Decimal('165.00'),
          sellingPrice: new Decimal('280.00'),
          expectedProfit: new Decimal('115.00'),
          profitMarginPct: new Decimal('41.07'),
          studentSharePct: new Decimal('75.00'),
          institutionSharePct: new Decimal('20.00'),
          platformSharePct: new Decimal('5.00'),
        },
      },
    },
  });

  // Mahmoud's Published Products (Cairo Eng tenant)
  const p3DLamp = await prisma.product.create({
    data: {
      institutionId: cairoEng.id,
      studentId: mahmoud.id,
      workshopId: w3D.id,
      skillId: createdSkills['3d-printing-product-dev'].id,
      titleAr: 'مصباح مكتبي هندسي مطبوع 3D',
      slug: 'mahmoud-3d-printed-desk-lamp',
      descriptionAr: 'مصباح مكتبي بتصميم هندسي مضلع، مطبوع بخامة PLA صديقة للبيئة مع وحدة إضاءة LED دافئة موفرة للطاقة.',
      category: SkillCategory.THREE_D_PRINTING,
      status: ProductStatus.PUBLISHED,
      images: ['/images/prod-3d-lamp.jpg'],
      primaryImageUrl: '/images/prod-3d-lamp.jpg',
      stockQty: 10,
      soldCount: 4,
      viewCount: 215,
      ratingAvg: new Decimal('4.95'),
      reviewCount: 3,
      featured: true,
      cost: {
        create: {
          materialsBreakdown: [
            { name: 'بلاستيك PLA حيوي (250 جم)', unitCost: '65.00', qty: '1', total: '65.00' },
            { name: 'وحدة إضاءة LED وكابل', unitCost: '50.00', qty: '1', total: '50.00' },
          ],
          rawMaterialCost: new Decimal('115.00'),
          laborHours: new Decimal('3.00'),
          laborRatePerHour: new Decimal('25.00'),
          laborCost: new Decimal('75.00'),
          packagingCost: new Decimal('20.00'),
          additionalCost: new Decimal('10.00'),
          totalProductionCost: new Decimal('220.00'),
          sellingPrice: new Decimal('400.00'),
          expectedProfit: new Decimal('180.00'),
          profitMarginPct: new Decimal('45.00'),
          studentSharePct: new Decimal('80.00'),
          institutionSharePct: new Decimal('15.00'),
          platformSharePct: new Decimal('5.00'),
        },
      },
      approvals: {
        create: {
          reviewerId: trainerKarim.id,
          institutionId: cairoEng.id,
          decision: ApprovalDecision.APPROVED,
          feedbackAr: 'دقة الطباعة والأمان الكهربائي ممتازان، جاهز للعرض.',
        },
      },
    },
  });

  const pLeatherPouch = await prisma.product.create({
    data: {
      institutionId: cairoEng.id,
      studentId: mahmoud.id,
      workshopId: w3D.id,
      skillId: createdSkills['product-design-prototyping'].id,
      titleAr: 'حافظة جلدية مخيطة باليد للأدوات',
      slug: 'mahmoud-hand-stitched-leather-pouch',
      descriptionAr: 'حافظة أنيقة من الجلد الطبيعي المخيّط يدوياً بخيط مشمع متين، مثالية لحفظ الأقلام والعدد الهندسية.',
      category: SkillCategory.PRODUCT_DESIGN,
      status: ProductStatus.PUBLISHED,
      images: ['/images/prod-leather-pouch.jpg'],
      primaryImageUrl: '/images/prod-leather-pouch.jpg',
      stockQty: 7,
      soldCount: 2,
      viewCount: 68,
      ratingAvg: new Decimal('4.70'),
      reviewCount: 2,
      featured: true,
      cost: {
        create: {
          materialsBreakdown: [{ name: 'جلد طبيعي وخيط مشمع', unitCost: '75.00', qty: '1', total: '75.00' }],
          rawMaterialCost: new Decimal('75.00'),
          laborHours: new Decimal('2.00'),
          laborRatePerHour: new Decimal('25.00'),
          laborCost: new Decimal('50.00'),
          packagingCost: new Decimal('15.00'),
          additionalCost: new Decimal('5.00'),
          totalProductionCost: new Decimal('145.00'),
          sellingPrice: new Decimal('240.00'),
          expectedProfit: new Decimal('95.00'),
          profitMarginPct: new Decimal('39.58'),
          studentSharePct: new Decimal('80.00'),
          institutionSharePct: new Decimal('15.00'),
          platformSharePct: new Decimal('5.00'),
        },
      },
    },
  });

  const pAcrylicPublished = await prisma.product.create({
    data: {
      institutionId: alNoor.id,
      studentId: shaimaa.id,
      workshopId: wEmbroidery.id,
      skillId: createdSkills['acrylic-canvas-painting'].id,
      titleAr: 'لوحة ألوان الشمس — أكريليك على كانفاس',
      slug: 'shaimaa-sun-acrylic-art',
      descriptionAr: 'لوحة جدارية دافئة مرسومة يدوياً بألوان الأكريليك عالية الجودة، تضفي حيوية وإشراقاً على غرف المعيشة والمكاتب.',
      category: SkillCategory.PAINTING,
      status: ProductStatus.PUBLISHED,
      images: ['/images/prod-acrylic-art.jpg'],
      primaryImageUrl: '/images/prod-acrylic-art.jpg',
      stockQty: 4,
      soldCount: 2,
      viewCount: 112,
      ratingAvg: new Decimal('4.85'),
      reviewCount: 2,
      featured: true,
      cost: {
        create: {
          materialsBreakdown: [{ name: 'كانفاس وألوان أكريليك', unitCost: '110.00', qty: '1', total: '110.00' }],
          rawMaterialCost: new Decimal('110.00'),
          laborHours: new Decimal('2.50'),
          laborRatePerHour: new Decimal('20.00'),
          laborCost: new Decimal('50.00'),
          packagingCost: new Decimal('20.00'),
          additionalCost: new Decimal('5.00'),
          totalProductionCost: new Decimal('185.00'),
          sellingPrice: new Decimal('295.00'),
          expectedProfit: new Decimal('110.00'),
          profitMarginPct: new Decimal('37.29'),
          studentSharePct: new Decimal('75.00'),
          institutionSharePct: new Decimal('20.00'),
          platformSharePct: new Decimal('5.00'),
        },
      },
    },
  });

  // 6. Seeded Orders, Payments & Auditable Financial Ledger
  const order1 = await prisma.order.create({
    data: {
      orderNumber: 'ORD-2026-1001',
      customerId: customerNada.id,
      status: OrderStatus.DELIVERED,
      subtotal: new Decimal('850.00'), // 2 * 320 + 210
      shippingFee: new Decimal('40.00'),
      totalAmount: new Decimal('890.00'),
      shippingName: 'ندى خالد',
      shippingPhone: '+201556667788',
      shippingCity: 'القاهرة',
      shippingAddress: 'مدينة نصر، شارع عباس العقاد، عمارة 18',
      trackingCode: 'TRK-EG-88421',
      paidAt: new Date('2026-11-20T14:30:00Z'),
      items: {
        create: [
          {
            productId: pCrochetBag.id,
            studentId: shaimaa.id,
            institutionId: alNoor.id,
            quantity: 2,
            unitPrice: new Decimal('320.00'),
            lineTotal: new Decimal('640.00'),
            studentEarning: new Decimal('480.00'),
            institutionEarning: new Decimal('128.00'),
            platformFee: new Decimal('32.00'),
          },
          {
            productId: pWoodFrame.id,
            studentId: shaimaa.id,
            institutionId: alNoor.id,
            quantity: 1,
            unitPrice: new Decimal('210.00'),
            lineTotal: new Decimal('210.00'),
            studentEarning: new Decimal('157.50'),
            institutionEarning: new Decimal('42.00'),
            platformFee: new Decimal('10.50'),
          },
        ],
      },
      payments: {
        create: {
          provider: PaymentProvider.SANDBOX,
          providerRef: 'SBX-PAY-2026-1001',
          amount: new Decimal('890.00'),
          currency: 'EGP',
          status: PaymentStatus.CAPTURED,
          verifiedSignature: true,
        },
      },
    },
    include: { items: true },
  });

  const order2 = await prisma.order.create({
    data: {
      orderNumber: 'ORD-2026-1002',
      customerId: customerNada.id,
      status: OrderStatus.PAID,
      subtotal: new Decimal('695.00'), // 400 + 295
      shippingFee: new Decimal('40.00'),
      totalAmount: new Decimal('735.00'),
      shippingName: 'ندى خالد',
      shippingPhone: '+201556667788',
      shippingCity: 'القاهرة',
      shippingAddress: 'المعادي، شارع 9',
      trackingCode: 'TRK-EG-88495',
      paidAt: new Date('2026-12-01T11:15:00Z'),
      items: {
        create: [
          {
            productId: pAcrylicPublished.id,
            studentId: shaimaa.id,
            institutionId: alNoor.id,
            quantity: 1,
            unitPrice: new Decimal('295.00'),
            lineTotal: new Decimal('295.00'),
            studentEarning: new Decimal('221.25'),
            institutionEarning: new Decimal('59.00'),
            platformFee: new Decimal('14.75'),
          },
          {
            productId: p3DLamp.id,
            studentId: mahmoud.id,
            institutionId: cairoEng.id,
            quantity: 1,
            unitPrice: new Decimal('400.00'),
            lineTotal: new Decimal('400.00'),
            studentEarning: new Decimal('320.00'),
            institutionEarning: new Decimal('60.00'),
            platformFee: new Decimal('20.00'),
          },
        ],
      },
      payments: {
        create: {
          provider: PaymentProvider.SANDBOX,
          providerRef: 'SBX-PAY-2026-1002',
          amount: new Decimal('735.00'),
          currency: 'EGP',
          status: PaymentStatus.CAPTURED,
          verifiedSignature: true,
        },
      },
    },
    include: { items: true },
  });

  // Immutable Financial Ledger entries
  await prisma.financialLedger.createMany({
    data: [
      {
        transactionRef: 'TX-2026-1001-S1',
        institutionId: alNoor.id,
        userId: shaimaa.id,
        orderId: order1.id,
        orderItemId: order1.items[0].id,
        entryType: LedgerEntryType.STUDENT_EARNING,
        direction: LedgerDirection.CREDIT,
        amount: new Decimal('480.00'),
        balanceAfter: new Decimal('480.00'),
        descriptionAr: 'حصة الطالبة (75%) من بيع 2 × شنطة كروشيه يدوية',
      },
      {
        transactionRef: 'TX-2026-1001-S2',
        institutionId: alNoor.id,
        userId: shaimaa.id,
        orderId: order1.id,
        orderItemId: order1.items[1].id,
        entryType: LedgerEntryType.STUDENT_EARNING,
        direction: LedgerDirection.CREDIT,
        amount: new Decimal('157.50'),
        balanceAfter: new Decimal('637.50'),
        descriptionAr: 'حصة الطالبة (75%) من بيع برواز خشب محروق',
      },
      {
        transactionRef: 'TX-2026-1001-I1',
        institutionId: alNoor.id,
        orderId: order1.id,
        entryType: LedgerEntryType.INSTITUTION_SHARE,
        direction: LedgerDirection.CREDIT,
        amount: new Decimal('170.00'),
        balanceAfter: new Decimal('170.00'),
        descriptionAr: 'عائد المؤسسة (20%) من طلب ORD-2026-1001',
      },
      {
        transactionRef: 'TX-2026-1001-P1',
        orderId: order1.id,
        entryType: LedgerEntryType.PLATFORM_FEE,
        direction: LedgerDirection.CREDIT,
        amount: new Decimal('42.50'),
        balanceAfter: new Decimal('42.50'),
        descriptionAr: 'رسوم المنصة (5%) من طلب ORD-2026-1001',
      },
      {
        transactionRef: 'TX-2026-1002-S1',
        institutionId: alNoor.id,
        userId: shaimaa.id,
        orderId: order2.id,
        orderItemId: order2.items[0].id,
        entryType: LedgerEntryType.STUDENT_EARNING,
        direction: LedgerDirection.CREDIT,
        amount: new Decimal('221.25'),
        balanceAfter: new Decimal('858.75'),
        descriptionAr: 'حصة الطالبة (75%) من بيع لوحة ألوان الشمس',
      },
      {
        transactionRef: 'TX-2026-1002-S2',
        institutionId: cairoEng.id,
        userId: mahmoud.id,
        orderId: order2.id,
        orderItemId: order2.items[1].id,
        entryType: LedgerEntryType.STUDENT_EARNING,
        direction: LedgerDirection.CREDIT,
        amount: new Decimal('320.00'),
        balanceAfter: new Decimal('320.00'),
        descriptionAr: 'حصة الطالب (80%) من بيع مصباح مكتبي مطبوع 3D',
      },
    ],
  });

  // Reviews
  await prisma.productReview.createMany({
    data: [
      { productId: pCrochetBag.id, customerId: customerNada.id, rating: 5, commentAr: 'جودة التقفيل والبطانة ممتازة جداً، فخورة بمنتجات الطلبة!' },
      { productId: pWoodFrame.id, customerId: customerNada.id, rating: 5, commentAr: 'هدية مميزة ودقيقة التفاصيل.' },
      { productId: p3DLamp.id, customerId: customerNada.id, rating: 5, commentAr: 'إضاءة دافئة وتصميم هندسي رائع للمكتب.' },
    ],
  });

  // 7. Exhibitions
  const exAlNoor = await prisma.exhibition.create({
    data: {
      institutionId: alNoor.id,
      titleAr: 'المعرض السنوي لإبداعات طلبة النور — شتاء 2026',
      descriptionAr: 'معرض متكامل يجمع بين الأجنحة الواقعية في قاعة الأنشطة الكبرى والمعرض الإلكتروني المباشر لبيع منتجات الطلبة للزوار وأولياء الأمور.',
      locationAr: 'قاعة الأنشطة الكبرى — مجمع النور التعليمي',
      exhibitionType: DeliveryMode.HYBRID,
      startDate: new Date('2026-12-15T08:00:00Z'),
      endDate: new Date('2026-12-18T16:00:00Z'),
      status: ExhibitionStatus.OPEN,
      bannerImageUrl: '/images/exhibition-booth.jpg',
      totalBooths: 24,
      registrations: {
        create: [
          {
            studentId: shaimaa.id,
            productId: pCrochetBag.id,
            boothCode: 'A-04',
            status: ExhibitionRegistrationStatus.CONFIRMED,
            unitsReserved: 5,
            unitsSold: 3,
            revenue: new Decimal('960.00'),
          },
          {
            studentId: shaimaa.id,
            productId: pWoodFrame.id,
            boothCode: 'A-04',
            status: ExhibitionRegistrationStatus.CONFIRMED,
            unitsReserved: 4,
            unitsSold: 2,
            revenue: new Decimal('420.00'),
          },
        ],
      },
    },
  });

  await prisma.exhibition.create({
    data: {
      institutionId: cairoEng.id,
      titleAr: 'معرض الابتكار والتصنيع الرقمي — جامعة القاهرة',
      descriptionAr: 'عرض مشاريع التخرج والنماذج الأولية القابلة للتسويق لطلبة الهندسة والتصميم الصناعي.',
      locationAr: 'ساحة الابتكار الرئيسية — كلية الهندسة',
      exhibitionType: DeliveryMode.HYBRID,
      startDate: new Date('2026-12-22T09:00:00Z'),
      endDate: new Date('2026-12-24T17:00:00Z'),
      status: ExhibitionStatus.UPCOMING,
      bannerImageUrl: '/images/workshop-3d-printing.jpg',
      totalBooths: 30,
      registrations: {
        create: [
          {
            studentId: mahmoud.id,
            productId: p3DLamp.id,
            boothCode: 'B-12',
            status: ExhibitionRegistrationStatus.CONFIRMED,
            unitsReserved: 6,
            unitsSold: 1,
            revenue: new Decimal('400.00'),
          },
        ],
      },
    },
  });

  // 8. Certificates, Achievements & Portfolio for Shaimaa
  await prisma.certificate.create({
    data: {
      certificateNumber: 'CERT-2026-ALN-0104',
      studentId: shaimaa.id,
      workshopId: wEmbroidery.id,
      institutionId: alNoor.id,
      titleAr: 'شهادة إتمام وإنتاج — التطريز اليدوي وتصميم الحقائب',
      skillTitleAr: 'التطريز اليدوي على الحقائب والمنسوجات',
      issuedById: trainerSara.id,
      verificationCode: 'VRF-SHAIMAA-2026-EMBR',
    },
  });

  const ach1 = await prisma.achievement.create({
    data: {
      code: 'FIRST_SALE',
      titleAr: 'أول منتج مباع',
      descriptionAr: 'إتمام أول عملية بيع لمنتج طلابي عبر المعرض الإلكتروني',
      iconName: 'Award',
      badgeColor: '#F4B68B',
    },
  });
  const ach2 = await prisma.achievement.create({
    data: {
      code: 'EXHIBITION_HERO',
      titleAr: 'بطلة المعرض',
      descriptionAr: 'المشاركة الفاعلة بجناح عرض متكامل في المعرض السنوي',
      iconName: 'Store',
      badgeColor: '#28AFC0',
    },
  });
  const ach3 = await prisma.achievement.create({
    data: {
      code: 'VERIFIED_SKILL',
      titleAr: 'مهارة موثقة',
      descriptionAr: 'إتمام ورشة عملية والحصول على شهادة مهارة معتمدة',
      iconName: 'CheckCircle2',
      badgeColor: '#173B52',
    },
  });

  await prisma.studentAchievement.createMany({
    data: [
      { studentId: shaimaa.id, achievementId: ach1.id },
      { studentId: shaimaa.id, achievementId: ach2.id },
      { studentId: shaimaa.id, achievementId: ach3.id },
      { studentId: mahmoud.id, achievementId: ach1.id },
    ],
  });

  await prisma.portfolio.create({
    data: {
      studentId: shaimaa.id,
      institutionId: alNoor.id,
      slug: 'shaimaa-nasser',
      headlineAr: 'شيماء ناصر — مصممة منتجات يدوية وكروشيه وتطريز',
      summaryAr: 'طالبة بالمرحلة الثانوية في مدارس النور، جمعت بين المهارات اليدوية وتسعير المنتجات وإدارة المبيعات عبر منصة من المهارة إلى الإنتاج.',
      isPublished: true,
      guardianApproved: true,
      shareToken: 'pf-shaimaa-nasser-2026',
    },
  });

  await prisma.portfolio.create({
    data: {
      studentId: mahmoud.id,
      institutionId: cairoEng.id,
      slug: 'mahmoud-alaa',
      headlineAr: 'محمود علاء — مصمم نماذج أولية وطباعة ثلاثية الأبعاد',
      summaryAr: 'طالب هندسة متخصص في تطوير منتجات الإضاءة المكتبية المطبوعة بتقنية 3D.',
      isPublished: true,
      guardianApproved: true,
      shareToken: 'pf-mahmoud-alaa-2026',
    },
  });

  // 9. Notifications & Audit Logs
  await prisma.notification.createMany({
    data: [
      {
        userId: shaimaa.id,
        titleAr: 'تمت الموافقة على منتجك في المعرض',
        bodyAr: 'تم اعتماد شنطة كروشيه يدوية مبطنة ونشرها للعملاء في المعرض الإلكتروني.',
        type: 'SUCCESS',
        linkUrl: '/dashboard/student/products',
      },
      {
        userId: shaimaa.id,
        titleAr: 'طلب شراء جديد بقيمة 295 ج.م',
        bodyAr: 'تم تسجيل طلب شراء للوحة ألوان الشمس، وتمت إضافة أرباحك إلى رصيدك.',
        type: 'EARNING',
        linkUrl: '/dashboard/student/finance',
      },
      {
        userId: trainerSara.id,
        titleAr: 'منتج بانتظار المراجعة: شمعدان خزفي',
        bodyAr: 'قدّمت الطالبة شيماء ناصر منتجاً جديداً للمراجعة والاعتماد.',
        type: 'REVIEW',
        linkUrl: '/dashboard/trainer/approvals',
      },
    ],
  });

  await prisma.auditLog.createMany({
    data: [
      {
        actorId: superAdmin.id,
        actorRole: 'SUPER_ADMIN',
        institutionId: alNoor.id,
        action: 'INSTITUTION_PROVISIONED',
        entityType: 'Institution',
        entityId: alNoor.id,
        metadata: { slug: alNoor.slug, plan: 'GROWTH' },
      },
      {
        actorId: instAdminAlNoor.id,
        actorRole: 'INSTITUTION_ADMIN',
        institutionId: alNoor.id,
        action: 'EXHIBITION_OPENED',
        entityType: 'Exhibition',
        entityId: exAlNoor.id,
        metadata: { totalBooths: 24 },
      },
    ],
  });

  console.log('Seed completed successfully! Primary student: شيماء ناصر (shaimaa@alnoor.edu.eg)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
