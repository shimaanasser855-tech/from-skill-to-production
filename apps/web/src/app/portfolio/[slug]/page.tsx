'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Award, BookOpen, CheckCircle2, Download, ShieldCheck, Store } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { API_BASE_URL, formatArDate, formatEgp, resolveImageUrl, STAGE_AR } from '@/lib/api';

export default function PublicPortfolioPage() {
  const { slug } = useParams<{ slug: string }>();
  const [portfolio, setPortfolio] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE_URL}/portfolios/${slug}`, { credentials: 'include' })
      .then(async (r) => {
        if (!r.ok) {
          const e = await r.json().catch(() => ({}));
          throw new Error(e.message || 'تعذر تحميل ملف الأعمال');
        }
        return r.json();
      })
      .then(setPortfolio)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="min-h-screen flex flex-col bg-snow">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {loading ? (
          <div className="card-surface h-96 animate-pulse" />
        ) : error || !portfolio ? (
          <div className="card-surface p-10 text-center space-y-3">
            <ShieldCheck className="w-12 h-12 text-peach mx-auto" />
            <h1 className="font-bold text-navy text-lg">{error || 'ملف الأعمال غير متاح'}</h1>
            <Link href="/" className="btn-outline text-sm">العودة للرئيسية</Link>
          </div>
        ) : (
          <>
            {/* Header Card */}
            <div className="card-surface p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <img
                  src={resolveImageUrl(portfolio.student.avatarUrl, '/images/shaimaa-avatar.jpg')}
                  alt={portfolio.student.arabicName}
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-teal shadow-sm"
                />
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold bg-cyanSoft text-teal-dark px-2.5 py-0.5 rounded-md">
                      {STAGE_AR[portfolio.student.studentProfile?.educationStage]}
                    </span>
                    <span className="text-xs text-muted">{portfolio.institution.nameAr}</span>
                  </div>
                  <h1 className="text-2xl font-bold text-navy">{portfolio.student.arabicName}</h1>
                  <p className="text-sm text-ink/80">{portfolio.headlineAr}</p>
                </div>
              </div>

              <a
                href={`${API_BASE_URL}/portfolios/${portfolio.slug}/pdf`}
                target="_blank"
                rel="noreferrer"
                className="btn-primary shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>تحميل ملف الأعمال PDF</span>
              </a>
            </div>

            <div className="card-surface p-6 space-y-2">
              <h2 className="font-bold text-navy">نبذة مهنية</h2>
              <p className="text-sm text-ink/85 leading-relaxed">{portfolio.summaryAr}</p>
            </div>

            {/* Achievements & Certificates */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card-surface p-6 space-y-4">
                <h2 className="font-bold text-navy flex items-center gap-2">
                  <Award className="w-5 h-5 text-teal-dark" /> الشهادات الموثقة ({portfolio.student.certificates.length})
                </h2>
                <div className="space-y-3">
                  {portfolio.student.certificates.map((cert: any) => (
                    <div key={cert.id} className="rounded-xl bg-snow border border-borderLight p-4 space-y-1">
                      <p className="font-bold text-navy text-sm">{cert.titleAr}</p>
                      <p className="text-xs text-muted">
                        رقم الشهادة: {cert.certificateNumber} · كود التحقق: {cert.verificationCode}
                      </p>
                      <p className="text-[11px] text-teal-dark font-semibold">
                        صدرت بتاريخ {formatArDate(cert.issuedAt)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card-surface p-6 space-y-4">
                <h2 className="font-bold text-navy flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-peach" /> شارات الإنجاز والورش
                </h2>
                <div className="flex flex-wrap gap-2">
                  {portfolio.student.achievements.map((sa: any) => (
                    <span
                      key={sa.id}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-cyanSoft border border-sky px-3 py-1.5 text-xs font-bold text-navy"
                    >
                      <Award className="w-3.5 h-3.5 text-teal-dark" />
                      {sa.achievement.titleAr}
                    </span>
                  ))}
                </div>
                <div className="space-y-2 pt-2">
                  {portfolio.student.enrollments.map((enr: any) => (
                    <div key={enr.id} className="flex items-center justify-between text-xs border-b border-borderLight pb-2">
                      <span className="font-semibold text-navy flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-teal-dark" /> {enr.workshop.titleAr}
                      </span>
                      <span className="font-bold text-teal-dark tabular-nums">{enr.progressPct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Published Products */}
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-navy flex items-center gap-2">
                <Store className="w-5 h-5 text-teal-dark" /> المنتجات المصنّعة والمعتمدة ({portfolio.student.products.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {portfolio.student.products.map((prod: any) => (
                  <Link
                    key={prod.id}
                    href={`/marketplace/${prod.slug}`}
                    className="card-surface overflow-hidden hover:shadow-elevated transition-all"
                  >
                    <img
                      src={resolveImageUrl(prod.primaryImageUrl)}
                      alt={prod.titleAr}
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-4 flex items-center justify-between">
                      <h3 className="font-bold text-navy text-sm">{prod.titleAr}</h3>
                      <span className="font-bold text-teal-dark text-sm tabular-nums">
                        {formatEgp(prod.cost?.sellingPrice)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
