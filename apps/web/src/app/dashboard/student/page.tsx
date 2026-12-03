'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Hammer,
  Package,
  Sparkles,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { apiFetch, formatArDate, formatEgp, PRODUCT_STATUS_AR, resolveImageUrl, STAGE_AR } from '@/lib/api';

export default function StudentDashboardPage() {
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
      {loading ? (
        <div className="space-y-6">
          <div className="h-44 rounded-3xl bg-white animate-pulse border border-borderLight" />
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-white animate-pulse border border-borderLight" />
            ))}
          </div>
        </div>
      ) : !data ? (
        <div className="card-surface p-8 text-center text-muted">تعذر تحميل بيانات لوحة الطالب.</div>
      ) : (
        <div className="space-y-6">
          {/* Personalized Welcome Banner (e.g., "أهلاً يا شيماء") */}
          <section className="rounded-3xl bg-navy text-white p-6 sm:p-8 shadow-elevated relative overflow-hidden">
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 flex flex-col sm:flex-row sm:items-center gap-5">
                <img
                  src={resolveImageUrl(data.profile?.avatarUrl, '/images/shaimaa-avatar.jpg')}
                  alt={data.profile?.arabicName}
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-sky shadow-md shrink-0"
                />
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="bg-teal/25 text-sky px-3 py-1 rounded-full font-semibold">
                      {STAGE_AR[data.profile?.studentProfile?.educationStage] || 'طالب منتج'} ·{' '}
                      {data.profile?.institution?.nameAr}
                    </span>
                    <span className="bg-white/10 text-white px-2.5 py-1 rounded-full tabular-nums">
                      اكتمال الملف: {data.profile?.studentProfile?.profileCompletion || 90}%
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold">
                    أهلاً يا {data.profile?.displayName}
                  </h1>
                  <p className="text-sm text-slate-200 max-w-2xl">
                    {data.activeWorkshop
                      ? `أنتِ الآن في ورشة "${data.activeWorkshop.workshop.titleAr}" بنسبة تقدم ${data.activeWorkshop.progressPct}%. استكملي خطوات التصنيع واعرضي منتجك الجديد في المعرض!`
                      : 'ابدئي باختيار مهارتك وسجّلي في أول ورشة عملية لصناعة منتجك الأول.'}
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <Link href="/dashboard/student/production" className="btn-primary text-xs py-2 px-4">
                      <Hammer className="w-4 h-4" />
                      <span>افتح مساحة التصنيع والتسعير</span>
                    </Link>
                    <Link href="/marketplace" className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-4 py-2">
                      <Store className="w-4 h-4 text-sky" />
                      <span>اتفرجي على المعرض</span>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Progress Gauge */}
              <div className="lg:col-span-4 flex lg:justify-end">
                <div className="rounded-2xl bg-white/10 border border-white/15 p-4 flex items-center gap-4 w-full sm:w-auto">
                  <div className="w-16 h-16 rounded-full border-4 border-teal flex items-center justify-center bg-navy font-bold text-lg text-sky tabular-nums shrink-0">
                    {data.activeWorkshop ? `${data.activeWorkshop.progressPct}%` : '0%'}
                  </div>
                  <div>
                    <p className="text-xs text-sky font-semibold">التقدم في الورشة الحالية</p>
                    <p className="text-sm font-bold text-white mt-0.5 line-clamp-1">
                      {data.activeWorkshop?.workshop?.titleAr || 'لا توجد ورشة نشطة'}
                    </p>
                    {data.activeWorkshop && (
                      <Link
                        href={`/workshops/${data.activeWorkshop.workshop.slug}`}
                        className="text-[11px] text-peach hover:underline mt-1 inline-block"
                      >
                        متابعة الجلسات ←
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* KPI Cards */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'ورش مسجلة',
                value: data.stats.enrolledWorkshopsCount,
                sub: `${data.stats.completedWorkshopsCount} مكتملة`,
                icon: BookOpen,
                color: 'bg-cyanSoft text-teal-dark',
              },
              {
                label: 'منتجات بالمعرض',
                value: data.stats.publishedProductsCount,
                sub: `${data.stats.awaitingApprovalCount} بانتظار الاعتماد`,
                icon: Package,
                color: 'bg-sky/30 text-navy',
              },
              {
                label: 'إجمالي الأرباح',
                value: formatEgp(data.stats.totalEarned),
                sub: `متاح للسحب: ${formatEgp(data.stats.availableBalance)}`,
                icon: Wallet,
                color: 'bg-peach/25 text-navy',
              },
              {
                label: 'شهادات وإنجازات',
                value: data.stats.certificatesCount + data.stats.achievementsCount,
                sub: `${data.stats.certificatesCount} شهادة موثقة`,
                icon: Award,
                color: 'bg-navy text-sky',
              },
            ].map((kpi, i) => {
              const Icon = kpi.icon;
              return (
                <div key={i} className="card-surface p-4 sm:p-5 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-muted font-medium">{kpi.label}</p>
                    <p className="text-xl sm:text-2xl font-bold text-navy tabular-nums">{kpi.value}</p>
                    <p className="text-[11px] text-teal-dark font-medium">{kpi.sub}</p>
                  </div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${kpi.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              );
            })}
          </section>

          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 8 cols: Products + Recommended Workshops + Recent Orders */}
            <div className="lg:col-span-8 space-y-6">
              {/* Products by Status */}
              <div className="card-surface p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-navy text-lg">منتجاتي ومراحل الإنتاج</h2>
                  <Link href="/dashboard/student/products" className="text-xs font-semibold text-teal-dark hover:underline">
                    إدارة كل المنتجات ←
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {data.products.slice(0, 4).map((prod: any) => {
                    const st = PRODUCT_STATUS_AR[prod.status] || PRODUCT_STATUS_AR.DRAFT;
                    return (
                      <div key={prod.id} className="rounded-2xl border border-borderLight bg-snow p-3.5 flex items-center gap-3.5">
                        <img
                          src={resolveImageUrl(prod.primaryImageUrl)}
                          alt={prod.titleAr}
                          className="w-16 h-16 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border ${st.badge}`}>
                            {st.label}
                          </span>
                          <p className="font-bold text-navy text-sm truncate">{prod.titleAr}</p>
                          <div className="flex items-center justify-between text-xs text-muted">
                            <span className="font-bold text-teal-dark tabular-nums">
                              {formatEgp(prod.cost?.sellingPrice)}
                            </span>
                            <span className="tabular-nums">مباع: {prod.soldCount}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Sales Orders */}
              <div className="card-surface p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-navy text-lg">أحدث المبيعات والطلبات</h2>
                  <Link href="/dashboard/student/finance" className="text-xs font-semibold text-teal-dark hover:underline">
                    سجل الأرباح الكامل ←
                  </Link>
                </div>
                {data.recentOrderItems.length === 0 ? (
                  <p className="text-sm text-muted">لا توجد طلبات مسجلة بعد.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-right">
                      <thead className="text-muted border-b border-borderLight">
                        <tr>
                          <th className="py-2.5 font-semibold">رقم الطلب</th>
                          <th className="py-2.5 font-semibold">المنتج</th>
                          <th className="py-2.5 font-semibold">الكمية</th>
                          <th className="py-2.5 font-semibold">صافي ربحك</th>
                          <th className="py-2.5 font-semibold">التاريخ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-borderLight">
                        {data.recentOrderItems.map((item: any) => (
                          <tr key={item.id}>
                            <td className="py-3 font-bold text-navy tabular-nums">{item.order.orderNumber}</td>
                            <td className="py-3 text-ink">{item.product.titleAr}</td>
                            <td className="py-3 tabular-nums">{item.quantity}</td>
                            <td className="py-3 font-bold text-teal-dark tabular-nums">
                              +{formatEgp(item.studentEarning)}
                            </td>
                            <td className="py-3 text-muted">{formatArDate(item.order.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Recommended Workshops */}
              {data.recommendedWorkshops?.length > 0 && (
                <div className="card-surface p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-navy text-lg">ورش مقترحة لك</h2>
                    <Link href="/workshops" className="text-xs font-semibold text-teal-dark hover:underline">
                      كل الورش ←
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {data.recommendedWorkshops.map((w: any) => (
                      <Link key={w.id} href={`/workshops/${w.slug}`} className="rounded-2xl border border-borderLight bg-snow p-4 space-y-2 hover:border-sky">
                        <p className="text-[11px] font-semibold text-teal-dark">{w.skill?.titleAr}</p>
                        <h3 className="font-bold text-navy text-sm line-clamp-2">{w.titleAr}</h3>
                        <p className="text-xs text-muted">{w.scheduleSummary}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right 4 cols: Schedule, Skills, Achievements, Notifications */}
            <div className="lg:col-span-4 space-y-6">
              {/* Skills Progress */}
              <div className="card-surface p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-navy">ملف مهاراتك</h2>
                  <Link href="/dashboard/student/portfolio" className="text-xs font-semibold text-teal-dark hover:underline">
                    افتح الملف
                  </Link>
                </div>
                <div className="space-y-3">
                  {data.enrollments.map((enr: any) => (
                    <div key={enr.id} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-navy truncate">{enr.workshop.skill.titleAr}</span>
                        <span className="text-teal-dark tabular-nums">{enr.progressPct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-cyanSoft overflow-hidden">
                        <div
                          className="h-full bg-teal rounded-full transition-all"
                          style={{ width: `${enr.progressPct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                {data.certificates.length > 0 && (
                  <div className="rounded-xl bg-cyanSoft/70 border border-sky/60 p-3 text-xs text-navy flex items-center gap-2">
                    <Award className="w-4 h-4 text-teal-dark shrink-0" />
                    <span>لديك {data.certificates.length} شهادة مهارة موثقة</span>
                  </div>
                )}
              </div>

              {/* Achievements */}
              <div className="card-surface p-5 space-y-3">
                <h2 className="font-bold text-navy">الشارات والإنجازات</h2>
                <div className="space-y-2.5">
                  {data.achievements.map((sa: any) => (
                    <div key={sa.id} className="rounded-xl bg-snow border border-borderLight p-3 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-peach/30 text-navy flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-bold text-navy text-xs">{sa.achievement.titleAr}</p>
                        <p className="text-[11px] text-muted">{sa.achievement.descriptionAr}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Notifications */}
              <div className="card-surface p-5 space-y-3">
                <h2 className="font-bold text-navy flex items-center gap-2">
                  <Bell className="w-4 h-4 text-teal-dark" /> أحدث التنبيهات
                </h2>
                <div className="space-y-2">
                  {data.notifications.slice(0, 4).map((n: any) => (
                    <div key={n.id} className="rounded-xl bg-snow border border-borderLight p-3 text-xs space-y-1">
                      <p className="font-bold text-navy">{n.titleAr}</p>
                      <p className="text-muted">{n.bodyAr}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
