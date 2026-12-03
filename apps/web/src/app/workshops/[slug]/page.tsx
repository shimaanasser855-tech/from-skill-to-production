'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileText,
  MapPin,
  Send,
  UserCheck,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch, formatArDate, resolveImageUrl, STAGE_AR } from '@/lib/api';

export default function WorkshopDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [workshop, setWorkshop] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submissionText, setSubmissionText] = useState<Record<string, string>>({});

  const load = () => {
    apiFetch(`/workshops/${slug}`)
      .then(setWorkshop)
      .catch(() => setWorkshop(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [slug]);

  const handleEnroll = async () => {
    if (!user) {
      router.push('/auth/login');
      return;
    }
    setSubmitting(true);
    setMsg(null);
    try {
      await apiFetch(`/workshops/${workshop.id}/enroll`, { method: 'POST' });
      setMsg({ type: 'ok', text: 'تم تسجيلك في الورشة بنجاح! يمكنك متابعة الدروس والمهام الآن.' });
      load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitAssignment = async (assignmentId: string) => {
    const notesAr = submissionText[assignmentId] || '';
    if (!notesAr.trim()) return;
    setMsg(null);
    try {
      await apiFetch(`/workshops/${workshop.id}/assignments/${assignmentId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ notesAr }),
      });
      setMsg({ type: 'ok', text: 'تم إرسال تسليم المهمة بنجاح للمدرب.' });
      load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-snow">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <Link href="/workshops" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-dark hover:underline">
          <ArrowRight className="w-4 h-4" />
          <span>كل الورش</span>
        </Link>

        {loading ? (
          <div className="card-surface h-80 animate-pulse" />
        ) : !workshop ? (
          <div className="card-surface p-10 text-center">الورشة غير موجودة</div>
        ) : (
          <>
            {msg && (
              <div
                className={`rounded-2xl px-4 py-3 text-sm font-medium border ${
                  msg.type === 'ok'
                    ? 'bg-cyanSoft border-sky text-navy'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {msg.text}
              </div>
            )}

            {/* Top Hero Card */}
            <div className="card-surface p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 space-y-4">
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="bg-cyanSoft text-teal-dark px-3 py-1 rounded-lg">
                    {STAGE_AR[workshop.educationStage]}
                  </span>
                  <span className="bg-snow border border-borderLight text-navy px-3 py-1 rounded-lg">
                    {workshop.institution?.nameAr}
                  </span>
                  {workshop.myEnrollment && (
                    <span className="bg-teal text-white px-3 py-1 rounded-lg">
                      تقدمك: {workshop.myEnrollment.progressPct}%
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-navy">{workshop.titleAr}</h1>
                <p className="text-sm text-ink/85 leading-relaxed">{workshop.descriptionAr}</p>
                <div className="flex flex-wrap gap-5 text-xs text-muted pt-1">
                  <span className="flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-teal-dark" /> المدرب: {workshop.trainer?.arabicName}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-teal-dark" /> {workshop.scheduleSummary}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-teal-dark" /> {workshop.locationAr}
                  </span>
                </div>

                <div className="pt-2 flex flex-wrap gap-3">
                  {workshop.myEnrollment ? (
                    <Link href="/dashboard/student/production" className="btn-primary">
                      افتح مساحة التصنيع لمنتجك ←
                    </Link>
                  ) : user?.role === 'STUDENT' || !user ? (
                    <button onClick={handleEnroll} disabled={submitting} className="btn-primary">
                      {submitting ? 'جاري التسجيل...' : `سجّل في الورشة (${workshop.seatsRemaining} مقعد متاح)`}
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="lg:col-span-4 h-56 rounded-2xl overflow-hidden bg-cyanSoft border border-borderLight">
                <img
                  src={resolveImageUrl(workshop.coverImageUrl)}
                  alt={workshop.titleAr}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Lessons & Assignments */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 card-surface p-6 space-y-4">
                <h2 className="text-lg font-bold text-navy">خطوات ومحتوى الورشة ({workshop.lessons?.length || 0})</h2>
                <div className="space-y-3">
                  {(workshop.lessons || []).map((lesson: any) => (
                    <div key={lesson.id} className="rounded-2xl border border-borderLight bg-snow p-4 flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-navy text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {lesson.orderIndex}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-bold text-navy text-sm">{lesson.titleAr}</h3>
                          <span className="text-[11px] text-muted">{formatArDate(lesson.sessionDate)}</span>
                        </div>
                        <p className="text-xs text-muted">{lesson.descriptionAr}</p>
                        {lesson.resourceNameAr && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-teal-dark font-semibold pt-1">
                            <FileText className="w-3.5 h-3.5" /> {lesson.resourceNameAr}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 card-surface p-6 space-y-4">
                <h2 className="text-lg font-bold text-navy">المهام والتطبيقات العملية</h2>
                {(workshop.assignments || []).length === 0 ? (
                  <p className="text-sm text-muted">لا توجد مهام مضافة حالياً.</p>
                ) : (
                  <div className="space-y-4">
                    {workshop.assignments.map((asg: any) => {
                      const mySub = asg.submissions?.[0];
                      return (
                        <div key={asg.id} className="rounded-2xl border border-borderLight bg-snow p-4 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-bold text-navy text-sm">{asg.titleAr}</h3>
                            <span className="text-[11px] text-muted shrink-0">
                              الدرجة: {asg.maxScore}
                            </span>
                          </div>
                          <p className="text-xs text-muted">{asg.instructionsAr}</p>

                          {mySub && (
                            <div className="rounded-xl bg-cyanSoft/70 border border-sky p-3 text-xs space-y-1">
                              <p className="font-semibold text-navy flex items-center gap-1">
                                <CheckCircle2 className="w-4 h-4 text-teal-dark" />
                                حالة التسليم: {mySub.status === 'GRADED' ? `تم التقييم (${mySub.score}/${asg.maxScore})` : 'تم الإرسال'}
                              </p>
                              {mySub.feedbackAr && <p className="text-ink">ملاحظة المدرب: {mySub.feedbackAr}</p>}
                            </div>
                          )}

                          {workshop.myEnrollment && (
                            <div className="space-y-2 pt-1">
                              <textarea
                                rows={2}
                                value={submissionText[asg.id] ?? ''}
                                onChange={(e) =>
                                  setSubmissionText({ ...submissionText, [asg.id]: e.target.value })
                                }
                                placeholder="اكتب ملاحظاتك أو رابط المشروع للتسليم..."
                                className="input-field text-xs"
                              />
                              <button
                                onClick={() => handleSubmitAssignment(asg.id)}
                                className="btn-primary text-xs py-2 w-full"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>{mySub ? 'تحديث التسليم' : 'تسليم المهمة'}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
