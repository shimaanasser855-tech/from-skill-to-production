import { Body, Controller, Get, Module, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AttendanceStatus, DeliveryMode, EducationStage, SubmissionStatus, UserRole } from '@prisma/client';
import { AuthenticatedUser, CurrentUser, Public, Roles } from '../../common/decorators/auth.decorators';
import { WorkshopsService } from './workshops.service';

@ApiTags('Workshops')
@Controller('workshops')
export class WorkshopsController {
  constructor(private readonly workshopsService: WorkshopsService) {}

  @Public()
  @Get()
  list(
    @Query('search') search?: string,
    @Query('stage') stage?: EducationStage,
    @Query('mode') mode?: DeliveryMode,
    @Query('skillId') skillId?: string,
    @Query('mine') mine?: string,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    return this.workshopsService.listWorkshops({ search, stage, mode, skillId, mine }, user);
  }

  @Public()
  @Get(':id')
  detail(@Param('id') id: string, @CurrentUser() user?: AuthenticatedUser) {
    return this.workshopsService.getWorkshopDetail(id, user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.SUPER_ADMIN, UserRole.INSTITUTION_ADMIN, UserRole.TRAINER)
  @Post()
  create(@Body() dto: any, @CurrentUser() user: AuthenticatedUser) {
    return this.workshopsService.createWorkshop(dto, user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.STUDENT)
  @Post(':id/enroll')
  enroll(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.workshopsService.enrollStudent(id, user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TRAINER, UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Post(':id/attendance')
  attendance(
    @Param('id') id: string,
    @Body() body: { lessonId: string; studentId: string; status: AttendanceStatus; notes?: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workshopsService.recordAttendance(id, body, user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.STUDENT)
  @Post(':id/assignments/:assignmentId/submit')
  submit(
    @Param('id') id: string,
    @Param('assignmentId') assignmentId: string,
    @Body() body: { notesAr: string; attachmentUrl?: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workshopsService.submitAssignment(id, assignmentId, body, user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.TRAINER, UserRole.INSTITUTION_ADMIN, UserRole.SUPER_ADMIN)
  @Post('submissions/:submissionId/grade')
  grade(
    @Param('submissionId') submissionId: string,
    @Body() body: { score: number; feedbackAr: string; status: SubmissionStatus; issueCertificate?: boolean },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workshopsService.gradeSubmission(submissionId, body, user);
  }
}

@Module({
  controllers: [WorkshopsController],
  providers: [WorkshopsService],
  exports: [WorkshopsService],
})
export class WorkshopsModule {}
