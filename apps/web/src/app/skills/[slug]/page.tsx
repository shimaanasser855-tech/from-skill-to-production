'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowRight, CheckCircle2, Clock, Hammer, Layers } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { apiFetch, CATEGORY_AR, formatEgp, resolveImageUrl, STAGE_AR } from '@/lib/api';

export default function SkillDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [skill, setSkill] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch(`/skills/${slug}`, { skipAuth: true })
      .then(setSkill)
      .catch(() => setSkill(null))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="min-h-screen flex flex-col bg-snow">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading ? (
          <div className="card-surface h-96 animate-pulse" />
        ) : !skill ? (
          <div className="card-surface p-10 text-center space-y-3">
            <p className="font-bold text-navy">المهارة غير موجودة</p>
            <Link href="/skills" className="btn-outline text-sm">العودة لدليل المهارات</Link>
          </div>
        ) : (
          <div className="space-y-8">
            <Link href="/skills" className="inline-flex items-center gap-1.5 text-sm text-teal-dark font-semibold hover:underline">
              <ArrowRight className="w-4 h-4" />
              <span>العودة لدليل المهارات</span>
            </Link>

            <div className="card-surface overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 h-72 lg:h-auto bg-cyanSoft">
                <img
                  src={resolveImageUrl(skill.imageUrl)}
                  alt={skill.titleAr}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="bg-navy text-white px-3 py-1 rounded-lg">
                    {CATEGORY_AR[skill.category]}
                  </span>
                  <span className="bg-cyanSoft text-teal-dark px-3 py-1 rounded-lg">
                    {STAGE_AR[skill.educationStage]}
                  </span>
                  <span className="bg-snow border border-borderLight text-muted px-3 py-1 rounded-lg flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {skill.estimatedHours} ساعة
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-navy">{skill.titleAr}</h1>
                <p className="text-sm text-ink/85 leading-relaxed">{skill.descriptionAr}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                  <div className="space-y-2.5">
                    <h3 className="font-bold text-navy text-sm">أهداف التعلّم</h3>
                    <ul className="space-y-2 text-xs text-ink">
                      {(skill.objectivesAr || []).map((obj: string, i: number) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-teal shrink-0" />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-2.5">
                    <h3 className="font-bold text-navy text-sm">الخامات والأدوات المطلوبة</h3>
                    <ul className="space-y-2 text-xs text-muted">
                      {(skill.requiredMaterialsAr || []).map((mat: string, i: number) => (
                        <li key={i} className="flex items-start gap-2">
                          <Layers className="w-4 h-4 text-peach shrink-0" />
                          <span>{mat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Associated Workshops */}
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-navy">الورش المرتبطة بهذه المهارة</h2>
              {skill.workshops?.length === 0 ? (
                <div className="card-surface p-6 text-sm text-muted">
                  لا توجد ورش مفتوحة حالياً لهذه المهارة، يمكنك تصفح جميع الورش من الدليل.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {skill.workshops.map((w: any) => (
                    <Link key={w.id} href={`/workshops/${w.slug}`} className="card-surface p-5 flex items-center justify-between gap-4 hover:border-sky">
                      <div>
                        <p className="text-xs text-teal-dark font-semibold">{w.institution?.nameAr}</p>
                        <h3 className="font-bold text-navy mt-1">{w.titleAr}</h3>
                        <p className="text-xs text-muted mt-1">{w.scheduleSummary} · {w.trainer?.arabicName}</p>
                      </div>
                      <span className="btn-primary text-xs shrink-0">عرض الورشة</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
