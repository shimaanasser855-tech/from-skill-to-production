'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, Search, Sparkles } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { apiFetch, CATEGORY_AR, resolveImageUrl, STAGE_AR } from '@/lib/api';

const LEVEL_AR: Record<string, string> = {
  BEGINNER: 'مبتدئ',
  INTERMEDIATE: 'متوسط',
  ADVANCED: 'متقدم',
};

export default function SkillsCatalogPage() {
  const [skills, setSkills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (stage) params.set('stage', stage);
    if (category) params.set('category', category);

    apiFetch<any[]>(`/skills?${params.toString()}`, { skipAuth: true })
      .then(setSkills)
      .catch(() => setSkills([]))
      .finally(() => setLoading(false));
  }, [search, stage, category]);

  return (
    <div className="min-h-screen flex flex-col bg-snow">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-teal-dark bg-cyanSoft px-3 py-1 rounded-full">
              15 مساراً ومهارة إنتاجية
            </span>
            <h1 className="text-3xl font-bold text-navy mt-2">دليل المهارات العملية</h1>
            <p className="text-sm text-muted mt-1">
              اختر المهارة المناسبة لمرحلتك الدراسية وتعرف على الأدوات المطلوبة والورش المرتبطة بها.
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="card-surface p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-muted absolute right-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن مهارة (كروشيه، طباعة 3D، خزف، برمجة...)"
              className="input-field pr-10"
            />
          </div>
          <select value={stage} onChange={(e) => setStage(e.target.value)} className="input-field">
            <option value="">كل المراحل الدراسية</option>
            <option value="PRIMARY">الابتدائية</option>
            <option value="PREP_SECONDARY">الإعدادية والثانوية</option>
            <option value="UNIVERSITY">الجامعية</option>
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
            <option value="">كل التصنيفات</option>
            {Object.entries(CATEGORY_AR).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="card-surface h-72 animate-pulse bg-white/70" />
            ))}
          </div>
        ) : skills.length === 0 ? (
          <div className="card-surface p-12 text-center space-y-2">
            <Sparkles className="w-10 h-10 text-teal mx-auto" />
            <h3 className="font-bold text-navy">لا توجد مهارات مطابقة لبحثك</h3>
            <button
              onClick={() => {
                setSearch('');
                setStage('');
                setCategory('');
              }}
              className="btn-outline text-sm mt-2"
            >
              إعادة ضبط الفلاتر
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {skills.map((skill) => (
              <Link
                key={skill.id}
                href={`/skills/${skill.slug}`}
                className="card-surface overflow-hidden group hover:shadow-elevated transition-all flex flex-col"
              >
                <div className="h-44 overflow-hidden bg-cyanSoft relative">
                  <img
                    src={resolveImageUrl(skill.imageUrl)}
                    alt={skill.titleAr}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-3 right-3 text-[11px] font-semibold bg-white/95 text-navy px-2.5 py-1 rounded-lg">
                    {CATEGORY_AR[skill.category] || skill.category}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[11px] font-semibold">
                      <span className="bg-cyanSoft text-teal-dark px-2 py-0.5 rounded-md">
                        {STAGE_AR[skill.educationStage]}
                      </span>
                      <span className="bg-snow border border-borderLight text-muted px-2 py-0.5 rounded-md">
                        {LEVEL_AR[skill.level]}
                      </span>
                    </div>
                    <h3 className="font-bold text-navy text-base">{skill.titleAr}</h3>
                    <p className="text-xs text-muted line-clamp-2 leading-relaxed">
                      {skill.descriptionAr}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-borderLight flex items-center justify-between text-xs text-muted">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-teal-dark" />
                      {skill.estimatedHours} ساعة تدريبية
                    </span>
                    <span className="font-semibold text-teal-dark">عرض التفاصيل ←</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
