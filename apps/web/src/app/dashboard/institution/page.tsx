'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, Settings, Users, Wallet } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { apiFetch, formatArDate, formatEgp, ORDER_STATUS_AR, PRODUCT_STATUS_AR } from '@/lib/api';

export default function InstitutionDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [shares, setShares] = useState({ studentSharePct: 75, institutionSharePct: 20, platformFeePct: 5 });
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch('/dashboards/institution')
      .then((d) => {
        setData(d);
        if (d.institution) {
          setShares({
            studentSharePct: Number(d.institution.studentSharePct),
            institutionSharePct: Number(d.institution.institutionSharePct),
            platformFeePct: Number(d.institution.platformFeePct),
          });
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const saveShares = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await apiFetch('/institutions/settings', {
        method: 'PATCH',
        body: JSON.stringify(shares),
      });
      setMsg('تم حفظ نسب توزيع العائد بنجاح.');
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <DashboardShell allowedRoles={['INSTITUTION_ADMIN', 'SUPER_ADMIN']}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-teal-dark bg-cyanSoft px-3 py-1 rounded-full">
              إدارة المؤسسة التعليمية
            </span>
            <h1 className="text-2xl font-bold text-navy mt-1">
              {data?.institution?.nameAr || 'لوحة المؤسسة'}
            </h1>
          </div>
          <Link href="/dashboard/institution/finance" className="btn-primary text-sm">
            <Wallet className="w-4 h-4" /> التقارير المالية وطلبات السحب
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
          <div className="card-surface p-8 text-center">تعذر تحميل بيانات المؤسسة.</div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card-surface p-5">
                <p className="text-xs text-muted">الطلبة المسجلين</p>
                <p className="text-2xl font-bold text-navy tabular-nums">{data.students.length}</p>
              </div>
              <div className="card-surface p-5">
                <p className="text-xs text-muted">المدربين</p>
                <p className="text-2xl font-bold text-navy tabular-nums">{data.trainers.length}</p>
              </div>
              <div className="card-surface p-5">
                <p className="text-xs text-muted">الورش والمنتجات</p>
                <p className="text-2xl font-bold text-teal-dark tabular-nums">
                  {data.workshops.length} / {data.products.length}
                </p>
              </div>
              <div className="card-surface p-5">
                <p className="text-xs text-muted">الباقة والاشتراك</p>
                <p className="text-lg font-bold text-navy">{data.institution?.subscription?.plan || 'GROWTH'}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Students & Orders */}
              <div className="lg:col-span-8 space-y-6">
                <div className="card-surface p-6 space-y-4">
                  <h2 className="font-bold text-navy text-lg flex items-center gap-2">
                    <Users className="w-5 h-5 text-teal-dark" /> طلبة المؤسسة
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-right">
                      <thead className="text-muted border-b border-borderLight">
                        <tr>
                          <th className="py-2">الاسم</th>
                          <th className="py-2">الصف / الكلية</th>
                          <th className="py-2">الورش</th>
                          <th className="py-2">المنتجات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-borderLight">
                        {data.students.map((st: any) => (
                          <tr key={st.id}>
                            <td className="py-3 font-bold text-navy">{st.arabicName}</td>
                            <td className="py-3 text-muted">{st.studentProfile?.gradeOrFaculty}</td>
                            <td className="py-3 tabular-nums">{st._count.enrollments}</td>
                            <td className="py-3 tabular-nums">{st._count.products}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card-surface p-6 space-y-4">
                  <h2 className="font-bold text-navy text-lg">أحدث طلبات منتجات المؤسسة</h2>
                  <div className="space-y-2.5">
                    {data.orders.slice(0, 8).map((oi: any) => {
                      const st = ORDER_STATUS_AR[oi.order.status] || ORDER_STATUS_AR.PENDING;
                      return (
                        <div key={oi.id} className="rounded-xl bg-snow border border-borderLight p-3 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-bold text-navy">{oi.product.titleAr} (×{oi.quantity})</p>
                            <p className="text-muted">{oi.order.orderNumber} · الطالب: {oi.student.arabicName}</p>
                          </div>
                          <div className="text-left space-y-1">
                            <span className={`inline-block px-2 py-0.5 rounded-md font-semibold ${st.badge}`}>{st.label}</span>
                            <p className="font-bold text-teal-dark tabular-nums">عائد المؤسسة: {formatEgp(oi.institutionEarning)}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Revenue Sharing Config */}
              <form onSubmit={saveShares} className="lg:col-span-4 card-surface p-6 space-y-4 h-fit">
                <h2 className="font-bold text-navy text-lg flex items-center gap-2">
                  <Settings className="w-5 h-5 text-teal-dark" /> إعدادات توزيع العائد
                </h2>
                <p className="text-xs text-muted">يجب أن يساوي مجموع النسب 100%:</p>
                <div>
                  <label className="text-xs font-semibold text-navy">حصة الطالب (%)</label>
                  <input
                    type="number"
                    value={shares.studentSharePct}
                    onChange={(e) => setShares({ ...shares, studentSharePct: Number(e.target.value) })}
                    className="input-field mt-1 tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-navy">حصة المؤسسة (%)</label>
                  <input
                    type="number"
                    value={shares.institutionSharePct}
                    onChange={(e) => setShares({ ...shares, institutionSharePct: Number(e.target.value) })}
                    className="input-field mt-1 tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-navy">رسوم المنصة (%)</label>
                  <input
                    type="number"
                    value={shares.platformFeePct}
                    onChange={(e) => setShares({ ...shares, platformFeePct: Number(e.target.value) })}
                    className="input-field mt-1 tabular-nums"
                  />
                </div>
                <button type="submit" className="btn-primary w-full">حفظ الإعدادات</button>
              </form>
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
