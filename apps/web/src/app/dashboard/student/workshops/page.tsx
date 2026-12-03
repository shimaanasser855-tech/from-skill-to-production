'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CalendarDays, CheckCircle2 } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { apiFetch, resolveImageUrl } from '@/lib/api';

export default function StudentWorkshopsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/dashboards/student')
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell allowedRoles={['STUDENT']}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy">ورشي وتعلّمي العملي</h1>
            <p className="text-sm text-muted">تابعي دروسك ومهامك في الورش المسجلة</p>
          </div>
          <Link href="/workshops" className="btn-primary text-sm">
            استكشف ورش جديدة
          </Link>
        </div>

        {loading ? (
          <div className="card-surface h-64 animate-pulse" />
        ) : !data?.enrollments?.length ? (
          <div className="card-surface p-10 text-center space-y-3">
            <BookOpen className="w-10 h-10 text-teal mx-auto" />
            <p className="font-bold text-navy">لم تسجلي في أي ورشة بعد</p>
            <Link href="/workshops" className="btn-primary text-sm">تصفحي الورش المتاحة</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {data.enrollments.map((enr: any) => (
              <div key={enr.id} className="card-surface overflow-hidden flex flex-col">
                <img
                  src={resolveImageUrl(enr.workshop.coverImageUrl)}
                  alt={enr.workshop.titleAr}
                  className="h-44 w-full object-cover"
                />
                <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-teal-dark">{enr.workshop.skill.titleAr}</span>
                      <span className="font-bold text-navy tabular-nums">{enr.progressPct}% مكتمل</span>
                    </div>
                    <h2 className="font-bold text-navy text-lg">{enr.workshop.titleAr}</h2>
                    <p className="text-xs text-muted flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5" /> {enr.workshop.scheduleSummary} · {enr.workshop.trainer?.arabicName}
                    </p>
                    <div className="h-2 rounded-full bg-cyanSoft overflow-hidden">
                      <div className="h-full bg-teal rounded-full" style={{ width: `${enr.progressPct}%` }} />
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Link href={`/workshops/${enr.workshop.slug}`} className="btn-primary flex-1 text-xs py-2">
                      فتح الدروس والمهام
                    </Link>
                    <Link href="/dashboard/student/production" className="btn-outline text-xs py-2">
                      إنتاج منتج
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
