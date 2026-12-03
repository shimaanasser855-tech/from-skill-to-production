'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CheckCircle2, CheckSquare, Users } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { apiFetch } from '@/lib/api';

export default function TrainerDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [gradeInputs, setGradeInputs] = useState<Record<string, { score: number; feedbackAr: string }>>({});

  const load = () => {
    apiFetch('/dashboards/trainer')
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markAttendance = async (workshopId: string, lessonId: string, studentId: string, status: string) => {
    try {
      await apiFetch(`/workshops/${workshopId}/attendance`, {
        method: 'POST',
        body: JSON.stringify({ lessonId, studentId, status }),
      });
      setMsg('تم تسجيل الحضور وتحديث تقدم الطالب بنجاح.');
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const gradeSubmission = async (subId: string) => {
    const inp = gradeInputs[subId] || { score: 95, feedbackAr: 'عمل ممتاز ومطابق للمعايير.' };
    try {
      await apiFetch(`/workshops/submissions/${subId}/grade`, {
        method: 'POST',
        body: JSON.stringify({
          score: Number(inp.score),
          feedbackAr: inp.feedbackAr,
          status: 'GRADED',
          issueCertificate: true,
        }),
      });
      setMsg('تم تقييم المهمة وإصدار الشهادة إذا استوفى الطالب الشروط.');
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <DashboardShell allowedRoles={['TRAINER', 'INSTITUTION_ADMIN', 'SUPER_ADMIN']}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy">لوحة تحكم المدرب والمشرف</h1>
            <p className="text-sm text-muted">إدارة الورش، تسجيل الحضور، تقييم المهام، واعتماد منتجات الطلبة</p>
          </div>
          <Link href="/dashboard/trainer/approvals" className="btn-primary text-sm">
            <CheckSquare className="w-4 h-4" />
            <span>مراجعة المنتجات ({data?.pendingApprovals?.length || 0})</span>
          </Link>
        </div>

        {msg && (
          <div className="rounded-xl bg-cyanSoft border border-sky px-4 py-3 text-sm font-semibold text-navy">
            {msg}
          </div>
        )}

        {loading ? (
          <div className="card-surface h-64 animate-pulse" />
        ) : !data ? (
          <div className="card-surface p-8 text-center">تعذر تحميل بيانات المدرب.</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="card-surface p-5">
                <p className="text-xs text-muted">الورش المسندة</p>
                <p className="text-2xl font-bold text-navy tabular-nums">{data.workshops.length}</p>
              </div>
              <div className="card-surface p-5">
                <p className="text-xs text-muted">طلبة المؤسسة</p>
                <p className="text-2xl font-bold text-navy tabular-nums">{data.students.length}</p>
              </div>
              <div className="card-surface p-5 bg-peach/15 border-peach/40">
                <p className="text-xs text-navy font-semibold">منتجات بانتظار الاعتماد</p>
                <p className="text-2xl font-bold text-navy tabular-nums">{data.pendingApprovals.length}</p>
              </div>
            </div>

            {/* Workshops & Attendance */}
            <div className="card-surface p-6 space-y-5">
              <h2 className="font-bold text-navy text-lg flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-teal-dark" /> الورش ومتابعة الحضور
              </h2>
              <div className="space-y-4">
                {data.workshops.map((ws: any) => (
                  <div key={ws.id} className="rounded-2xl border border-borderLight bg-snow p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-navy">{ws.titleAr}</h3>
                        <p className="text-xs text-muted">{ws.scheduleSummary} · المسجلين: {ws.enrollments.length}</p>
                      </div>
                      <Link href={`/workshops/${ws.slug}`} className="btn-outline text-xs py-1.5 px-3">
                        عرض تفاصيل الورشة
                      </Link>
                    </div>

                    {ws.enrollments.length > 0 && ws.lessons?.[0] && (
                      <div className="space-y-2 pt-2 border-t border-borderLight">
                        <p className="text-xs font-semibold text-navy">تسجيل حضور الجلسة الأولى ({ws.lessons[0].titleAr}):</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {ws.enrollments.map((enr: any) => (
                            <div key={enr.id} className="bg-white rounded-xl border border-borderLight p-3 flex items-center justify-between gap-2 text-xs">
                              <div>
                                <p className="font-bold text-navy">{enr.student.arabicName}</p>
                                <p className="text-muted tabular-nums">التقدم: {enr.progressPct}%</p>
                              </div>
                              <div className="flex gap-1.5">
                                <button
                                  onClick={() => markAttendance(ws.id, ws.lessons[0].id, enr.student.id, 'PRESENT')}
                                  className="px-2.5 py-1 rounded-lg bg-cyanSoft text-teal-dark font-semibold hover:bg-sky/40"
                                >
                                  حاضر
                                </button>
                                <button
                                  onClick={() => markAttendance(ws.id, ws.lessons[0].id, enr.student.id, 'ABSENT')}
                                  className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold"
                                >
                                  غائب
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Pending Assignment Submissions */}
            <div className="card-surface p-6 space-y-4">
              <h2 className="font-bold text-navy text-lg">تسليمات المهام بانتظار التقييم</h2>
              {data.pendingSubmissions.length === 0 ? (
                <p className="text-sm text-muted">جميع التسليمات مقيمة حالياً.</p>
              ) : (
                <div className="space-y-3">
                  {data.pendingSubmissions.map((sub: any) => (
                    <div key={sub.id} className="rounded-xl border border-borderLight bg-snow p-4 space-y-3 text-xs">
                      <div className="flex justify-between">
                        <span className="font-bold text-navy">{sub.student.arabicName} — {sub.assignment.titleAr}</span>
                        <span className="text-muted">{sub.assignment.workshop.titleAr}</span>
                      </div>
                      <p className="text-ink">{sub.notesAr}</p>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          placeholder="الدرجة (من 100)"
                          onChange={(e) =>
                            setGradeInputs({
                              ...gradeInputs,
                              [sub.id]: {
                                score: Number(e.target.value),
                                feedbackAr: gradeInputs[sub.id]?.feedbackAr || 'عمل متقن ومميز',
                              },
                            })
                          }
                          className="input-field w-32 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="ملاحظات التقييم..."
                          onChange={(e) =>
                            setGradeInputs({
                              ...gradeInputs,
                              [sub.id]: {
                                score: gradeInputs[sub.id]?.score ?? 95,
                                feedbackAr: e.target.value,
                              },
                            })
                          }
                          className="input-field flex-1 text-xs"
                        />
                        <button onClick={() => gradeSubmission(sub.id)} className="btn-primary text-xs py-2">
                          <CheckCircle2 className="w-4 h-4" /> اعتماد وإصدار شهادة
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
