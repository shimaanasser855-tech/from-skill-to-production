import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AttendanceStatus,
  DeliveryMode,
  EducationStage,
  EnrollmentStatus,
  SubmissionStatus,
  UserRole,
  WorkshopStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import { NotificationsService } from '../notifications/notifications.module';
import { AuthenticatedUser } from '../../common/decorators/auth.decorators';

@Injectable()
export class WorkshopsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async listWorkshops(
    query: { search?: string; stage?: EducationStage; mode?: DeliveryMode; skillId?: string; mine?: string },
    user?: AuthenticatedUser,
  ) {
    const where: any = {
      status: { not: WorkshopStatus.ARCHIVED },
      ...(query.stage ? { educationStage: query.stage } : {}),
      ...(query.mode ? { deliveryMode: query.mode } : {}),
      ...(query.skillId ? { skillId: query.skillId } : {}),
      ...(query.search
        ? {
            OR: [
              { titleAr: { contains: query.search, mode: 'insensitive' } },
              { descriptionAr: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    if (query.mine === 'true' && user) {
      if (user.role === UserRole.TRAINER) {
        where.trainerId = user.id;
      } else if (user.role === UserRole.INSTITUTION_ADMIN && user.institutionId) {
        where.institutionId = user.institutionId;
      } else if (user.role === UserRole.STUDENT) {
        where.enrollments = { some: { studentId: user.id } };
      }
    }

    const workshops = await this.prisma.workshop.findMany({
      where,
      include: {
        skill: { select: { id: true, slug: true, titleAr: true, category: true } },
        trainer: { select: { id: true, arabicName: true, displayName: true } },
        institution: { select: { id: true, nameAr: true, city: true } },
        ...(user
          ? {
              enrollments: {
                where: { studentId: user.id },
                select: { id: true, status: true, progressPct: true, currentStep: true },
              },
            }
          : {}),
      },
      orderBy: { startDate: 'asc' },
    });

    return workshops.map((w: any) => ({
      ...w,
      myEnrollment: w.enrollments?.[0] || null,
      enrollments: undefined,
      seatsRemaining: Math.max(0, w.capacity - w.enrolledCount),
    }));
  }

  async getWorkshopDetail(idOrSlug: string, user?: AuthenticatedUser) {
    const workshop = await this.prisma.workshop.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      include: {
        skill: true,
        trainer: {
          select: { id: true, arabicName: true, displayName: true, trainerProfile: true },
        },
        institution: { select: { id: true, nameAr: true, city: true } },
        lessons: { orderBy: { orderIndex: 'asc' } },
        assignments: {
          orderBy: { dueDate: 'asc' },
          include: user
            ? {
                submissions: {
                  where: user.role === UserRole.STUDENT ? { studentId: user.id } : undefined,
                  include: { student: { select: { id: true, arabicName: true, displayName: true } } },
                },
              }
            : undefined,
        },
      },
    });
    if (!workshop) throw new NotFoundException('الورشة غير موجودة');

    let myEnrollment = null;
    if (user?.role === UserRole.STUDENT) {
      myEnrollment = await this.prisma.enrollment.findUnique({
        where: { workshopId_studentId: { workshopId: workshop.id, studentId: user.id } },
        include: { attendances: true },
      });
    }

    let enrolledStudents: any[] = [];
    if (
      user &&
      (user.role === UserRole.SUPER_ADMIN ||
        (user.institutionId === workshop.institutionId &&
          (user.role === UserRole.INSTITUTION_ADMIN || user.role === UserRole.TRAINER)))
    ) {
      enrolledStudents = await this.prisma.enrollment.findMany({
        where: { workshopId: workshop.id },
        include: {
          student: { select: { id: true, arabicName: true, email: true, avatarUrl: true } },
          attendances: true,
        },
      });
    }

    return {
      ...workshop,
      seatsRemaining: Math.max(0, workshop.capacity - workshop.enrolledCount),
      myEnrollment,
      enrolledStudents,
    };
  }

  async createWorkshop(dto: any, user: AuthenticatedUser) {
    const institutionId = user.role === UserRole.SUPER_ADMIN ? dto.institutionId : user.institutionId;
    if (!institutionId) throw new ForbiddenException('المؤسسة غير محددة');

    const slug = `ws-${Date.now()}`;
    return this.prisma.workshop.create({
      data: {
        institutionId,
        skillId: dto.skillId,
        trainerId: dto.trainerId || user.id,
        titleAr: dto.titleAr,
        slug,
        descriptionAr: dto.descriptionAr,
        educationStage: dto.educationStage,
        deliveryMode: dto.deliveryMode || DeliveryMode.IN_PERSON,
        locationAr: dto.locationAr,
        scheduleSummary: dto.scheduleSummary,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        durationWeeks: Number(dto.durationWeeks || 4),
        capacity: Number(dto.capacity || 20),
        coverImageUrl: dto.coverImageUrl || '/images/workshop-handicrafts.jpg',
        status: WorkshopStatus.PUBLISHED,
        lessons: dto.lessons?.length
          ? {
              create: dto.lessons.map((l: any, idx: number) => ({
                orderIndex: idx + 1,
                titleAr: l.titleAr,
                descriptionAr: l.descriptionAr || '',
                sessionDate: new Date(l.sessionDate || dto.startDate),
                durationMinutes: Number(l.durationMinutes || 90),
                stepType: l.stepType || 'LEARN',
              })),
            }
          : undefined,
      },
    });
  }

  async enrollStudent(workshopId: string, user: AuthenticatedUser) {
    if (user.role !== UserRole.STUDENT) {
      throw new ForbiddenException('التسجيل في الورش متاح للطلبة فقط');
    }

    return this.prisma.$transaction(async (tx) => {
      const workshop = await tx.workshop.findUnique({ where: { id: workshopId } });
      if (!workshop) throw new NotFoundException('الورشة غير موجودة');

      if (user.institutionId && workshop.institutionId !== user.institutionId) {
        throw new ForbiddenException('لا يمكنك التسجيل في ورشة تابعة لمؤسسة أخرى');
      }
      if (workshop.enrolledCount >= workshop.capacity) {
        throw new BadRequestException('اكتمل العدد في هذه الورشة');
      }

      const existing = await tx.enrollment.findUnique({
        where: { workshopId_studentId: { workshopId, studentId: user.id } },
      });
      if (existing) {
        throw new ConflictException('أنت مسجل بالفعل في هذه الورشة');
      }

      const enrollment = await tx.enrollment.create({
        data: {
          workshopId,
          studentId: user.id,
          institutionId: workshop.institutionId,
          status: EnrollmentStatus.ACTIVE,
          progressPct: 10,
          currentStep: 1,
        },
      });

      await tx.workshop.update({
        where: { id: workshopId },
        data: { enrolledCount: { increment: 1 } },
      });

      await this.notifications.create({
        userId: user.id,
        titleAr: 'تم تسجيلك في الورشة بنجاح',
        bodyAr: `أصبحت الآن مسجلاً في ورشة "${workshop.titleAr}". يمكنك متابعة الدروس والجدول الآن.`,
        type: 'SUCCESS',
        linkUrl: `/dashboard/student/workshops`,
      });

      await this.audit.log({
        actorId: user.id,
        actorRole: user.role,
        institutionId: workshop.institutionId,
        action: 'WORKSHOP_ENROLLED',
        entityType: 'Enrollment',
        entityId: enrollment.id,
        metadata: { workshopId },
      });

      return enrollment;
    });
  }

  async recordAttendance(
    workshopId: string,
    body: { lessonId: string; studentId: string; status: AttendanceStatus; notes?: string },
    user: AuthenticatedUser,
  ) {
    const workshop = await this.prisma.workshop.findUnique({
      where: { id: workshopId },
      include: { lessons: true },
    });
    if (!workshop) throw new NotFoundException('الورشة غير موجودة');
    if (user.role !== UserRole.SUPER_ADMIN && workshop.institutionId !== user.institutionId) {
      throw new ForbiddenException('غير مصرح بالوصول لبيانات مؤسسة أخرى');
    }

    const enrollment = await this.prisma.enrollment.findUnique({
      where: { workshopId_studentId: { workshopId, studentId: body.studentId } },
    });
    if (!enrollment) throw new BadRequestException('الطالب غير مسجل في هذه الورشة');

    const attendance = await this.prisma.attendance.upsert({
      where: { lessonId_studentId: { lessonId: body.lessonId, studentId: body.studentId } },
      update: { status: body.status, notes: body.notes, recordedById: user.id },
      create: {
        lessonId: body.lessonId,
        enrollmentId: enrollment.id,
        studentId: body.studentId,
        recordedById: user.id,
        status: body.status,
        notes: body.notes,
      },
    });

    const totalLessons = Math.max(1, workshop.lessons.length);
    const presentCount = await this.prisma.attendance.count({
      where: { enrollmentId: enrollment.id, status: { in: [AttendanceStatus.PRESENT, AttendanceStatus.LATE] } },
    });
    const newProgress = Math.min(100, Math.round((presentCount / totalLessons) * 100));

    await this.prisma.enrollment.update({
      where: { id: enrollment.id },
      data: {
        progressPct: newProgress,
        currentStep: Math.min(4, Math.max(1, Math.ceil((newProgress / 100) * 4))),
        status: newProgress >= 100 ? EnrollmentStatus.COMPLETED : EnrollmentStatus.ACTIVE,
        completedAt: newProgress >= 100 ? new Date() : null,
      },
    });

    return attendance;
  }

  async submitAssignment(
    workshopId: string,
    assignmentId: string,
    body: { notesAr: string; attachmentUrl?: string },
    user: AuthenticatedUser,
  ) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { workshopId_studentId: { workshopId, studentId: user.id } },
    });
    if (!enrollment) throw new ForbiddenException('يجب التسجيل في الورشة أولاً');

    return this.prisma.assignmentSubmission.upsert({
      where: { assignmentId_studentId: { assignmentId, studentId: user.id } },
      update: {
        notesAr: body.notesAr,
        attachmentUrl: body.attachmentUrl,
        status: SubmissionStatus.SUBMITTED,
        submittedAt: new Date(),
      },
      create: {
        assignmentId,
        studentId: user.id,
        notesAr: body.notesAr,
        attachmentUrl: body.attachmentUrl,
      },
    });
  }

  async gradeSubmission(
    submissionId: string,
    body: { score: number; feedbackAr: string; status: SubmissionStatus; issueCertificate?: boolean },
    user: AuthenticatedUser,
  ) {
    const submission = await this.prisma.assignmentSubmission.findUnique({
      where: { id: submissionId },
      include: { assignment: { include: { workshop: { include: { skill: true } } } } },
    });
    if (!submission) throw new NotFoundException('التسليم غير موجود');
    if (user.role !== UserRole.SUPER_ADMIN && submission.assignment.workshop.institutionId !== user.institutionId) {
      throw new ForbiddenException('غير مصرح بتقييم طلبة مؤسسة أخرى');
    }

    const updated = await this.prisma.assignmentSubmission.update({
      where: { id: submissionId },
      data: {
        score: body.score,
        feedbackAr: body.feedbackAr,
        status: body.status,
        gradedById: user.id,
        gradedAt: new Date(),
      },
    });

    await this.notifications.create({
      userId: submission.studentId,
      titleAr: 'تم تقييم مشروعك في الورشة',
      bodyAr: `حصلت على ${body.score}/100 في "${submission.assignment.titleAr}": ${body.feedbackAr}`,
      type: 'SUCCESS',
      linkUrl: '/dashboard/student/workshops',
    });

    if (body.issueCertificate) {
      const ws = submission.assignment.workshop;
      const existingCert = await this.prisma.certificate.findFirst({
        where: { studentId: submission.studentId, workshopId: ws.id },
      });
      if (!existingCert) {
        await this.prisma.certificate.create({
          data: {
            certificateNumber: `CERT-${Date.now()}`,
            studentId: submission.studentId,
            workshopId: ws.id,
            institutionId: ws.institutionId,
            titleAr: `شهادة إتمام وإنتاج — ${ws.titleAr}`,
            skillTitleAr: ws.skill.titleAr,
            issuedById: user.id,
            verificationCode: `VRF-${submission.studentId.slice(-4).toUpperCase()}-${Date.now().toString().slice(-6)}`,
          },
        });
      }
    }

    return updated;
  }
}
