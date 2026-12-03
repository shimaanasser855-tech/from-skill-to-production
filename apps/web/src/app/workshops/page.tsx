'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, MapPin, Search, Users } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { apiFetch, resolveImageUrl, STAGE_AR } from '@/lib/api';

const MODE_AR: Record<string, string> = {
  IN_PERSON: 'حضوري بالمعمل',
  ONLINE: 'أونلاين تفاعلي',
  HYBRID: 'مدمج',
};

export default function WorkshopsCatalogPage() {
  const [workshops, setWorkshops] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('');
  const [mode, setMode] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (stage) params.set('stage', stage);
    if (mode) params.set('mode', mode);

    apiFetch<any[]>(`/workshops?${params.toString()}`)
      .then(setWorkshops)
      .catch(() => setWorkshops([]))
      .finally(() => setLoading(false));
  }, [search, stage, mode]);

  return (
    <div className="min-h-screen flex flex-col bg-snow">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div>
          <span className="text-xs font-bold text-teal-dark bg-cyanSoft px-3 py-1 rounded-full">
            تعلّم بالتطبيق العملي
          </span>
          <h1 className="text-3xl font-bold text-navy mt-2">الورش التدريبية</h1>
          <p className="text-sm text-muted mt-1">
            اختر الورشة المناسبة وسجّل مقعدك لتبدأ التصنيع تحت إشراف المدربين.
          </p>
        </div>

        <div className="card-surface p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-muted absolute right-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم الورشة..."
              className="input-field pr-10"
            />
          </div>
          <select value={stage} onChange={(e) => setStage(e.target.value)} className="input-field">
            <option value="">كل المراحل</option>
            <option value="PRIMARY">الابتدائية</option>
            <option value="PREP_SECONDARY">الإعدادية والثانوية</option>
            <option value="UNIVERSITY">الجامعية</option>
          </select>
          <select value={mode} onChange={(e) => setMode(e.target.value)} className="input-field">
            <option value="">كل أنماط الحضور</option>
            <option value="IN_PERSON">حضوري</option>
            <option value="ONLINE">أونلاين</option>
            <option value="HYBRID">مدمج</option>
          </select>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card-surface h-80 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workshops.map((w) => (
              <div key={w.id} className="card-surface overflow-hidden flex flex-col">
                <div className="h-44 relative bg-cyanSoft">
                  <img
                    src={resolveImageUrl(w.coverImageUrl, '/images/workshop-handicrafts.jpg')}
                    alt={w.titleAr}
                    className="w-full h-full object-cover"
                  />
                  {w.myEnrollment && (
                    <span className="absolute top-3 left-3 text-[11px] font-bold bg-teal text-white px-2.5 py-1 rounded-lg">
                      مسجل · {w.myEnrollment.progressPct}%
                    </span>
                  )}
                  <span className="absolute top-3 right-3 text-[11px] font-semibold bg-white/95 text-navy px-2.5 py-1 rounded-lg">
                    {STAGE_AR[w.educationStage]}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-teal-dark font-semibold">
                      <span>{MODE_AR[w.deliveryMode]}</span>
                      <span>{w.durationWeeks} أسابيع</span>
                    </div>
                    <h3 className="font-bold text-navy text-base">{w.titleAr}</h3>
                    <p className="text-xs text-muted line-clamp-2">{w.descriptionAr}</p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-borderLight text-xs text-muted">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="w-3.5 h-3.5 text-teal-dark" />
                        {w.scheduleSummary}
                      </span>
                      <span className="flex items-center gap-1 tabular-nums">
                        <Users className="w-3.5 h-3.5 text-peach" />
                        {w.seatsRemaining} مقعد متاح
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px]">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{w.institution?.nameAr}</span>
                    </div>
                    <Link href={`/workshops/${w.slug}`} className="btn-primary w-full text-xs py-2 mt-2">
                      {w.myEnrollment ? 'متابعة الورشة' : 'التفاصيل والتسجيل'}
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
