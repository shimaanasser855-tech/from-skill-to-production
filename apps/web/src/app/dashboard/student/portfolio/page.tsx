'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, Download, ExternalLink } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { API_BASE_URL, apiFetch, formatArDate } from '@/lib/api';

export default function StudentPortfolioManagePage() {
  const [data, setData] = useState<any>(null);
  const [headlineAr, setHeadlineAr] = useState('');
  const [summaryAr, setSummaryAr] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiFetch('/dashboards/student').then((d) => {
      setData(d);
      if (d.portfolio) {
        setHeadlineAr(d.portfolio.headlineAr);
        setSummaryAr(d.portfolio.summaryAr);
        setIsPublished(d.portfolio.isPublished);
      }
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/portfolios/me', {
      method: 'PATCH',
      body: JSON.stringify({ headlineAr, summaryAr, isPublished }),
    });
    setMsg('تم تحديث ملف الأعمال بنجاح.');
  };

  return (
    <DashboardShell allowedRoles={['STUDENT']}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy">ملف الأعمال والشهادات</h1>
            <p className="text-sm text-muted">خصّصي ملف أعمالك العام وصدّريه كملف PDF احترافي</p>
          </div>
          {data?.portfolio && (
            <div className="flex gap-2">
              <Link href={`/portfolio/${data.portfolio.slug}`} className="btn-outline text-sm">
                <ExternalLink className="w-4 h-4" /> معاينة الملف العام
              </Link>
              <a
                href={`${API_BASE_URL}/portfolios/${data.portfolio.slug}/pdf`}
                target="_blank"
                rel="noreferrer"
                className="btn-primary text-sm"
              >
                <Download className="w-4 h-4" /> تحميل PDF
              </a>
            </div>
          )}
        </div>

        {msg && (
          <div className="rounded-xl bg-cyanSoft border border-sky px-4 py-3 text-sm font-semibold text-navy">
            {msg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSave} className="lg:col-span-7 card-surface p-6 space-y-4">
            <h2 className="font-bold text-navy text-lg">إعدادات ملف الأعمال</h2>
            <div>
              <label className="text-xs font-semibold text-navy">العنوان التعريفي</label>
              <input
                type="text"
                value={headlineAr}
                onChange={(e) => setHeadlineAr(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-navy">نبذة عن رحلتك ومهاراتك</label>
              <textarea
                rows={4}
                value={summaryAr}
                onChange={(e) => setSummaryAr(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 accent-teal"
              />
              <span>إتاحة ملف الأعمال للجمهور وأصحاب العمل عبر الرابط العام</span>
            </label>
            <button type="submit" className="btn-primary">حفظ التعديلات</button>
          </form>

          <div className="lg:col-span-5 card-surface p-6 space-y-4">
            <h2 className="font-bold text-navy text-lg flex items-center gap-2">
              <Award className="w-5 h-5 text-teal-dark" /> الشهادات الموثقة
            </h2>
            {(data?.certificates || []).map((cert: any) => (
              <div key={cert.id} className="rounded-xl bg-snow border border-borderLight p-4 space-y-1 text-xs">
                <p className="font-bold text-navy text-sm">{cert.titleAr}</p>
                <p className="text-muted">رقم الشهادة: {cert.certificateNumber}</p>
                <p className="text-teal-dark font-semibold">كود التحقق: {cert.verificationCode}</p>
                <p className="text-muted">بتاريخ {formatArDate(cert.issuedAt)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
