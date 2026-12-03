'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Wallet } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { apiFetch, formatArDate, formatEgp } from '@/lib/api';

export default function InstitutionFinancePage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch('/finance/institution')
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const processWithdrawal = async (id: string, status: string) => {
    await apiFetch(`/finance/withdrawals/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setMsg('تم تحديث حالة طلب السحب بنجاح.');
    load();
  };

  return (
    <DashboardShell allowedRoles={['INSTITUTION_ADMIN', 'SUPER_ADMIN']}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy">التقارير المالية للمؤسسة</h1>
          <p className="text-sm text-muted">تفصيل المبيعات وتوزيع الحصص وسجل طلبات سحب الطلبة</p>
        </div>

        {msg && (
          <div className="rounded-xl bg-cyanSoft border border-sky px-4 py-3 text-sm font-semibold text-navy">
            {msg}
          </div>
        )}

        {loading ? (
          <div className="card-surface h-64 animate-pulse" />
        ) : !data ? (
          <div className="card-surface p-8 text-center">تعذر تحميل التقارير المالية.</div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card-surface p-5">
                <p className="text-xs text-muted">إجمالي المبيعات</p>
                <p className="text-2xl font-bold text-navy tabular-nums">{formatEgp(data.grossSales)}</p>
              </div>
              <div className="card-surface p-5">
                <p className="text-xs text-muted">أرباح الطلبة</p>
                <p className="text-2xl font-bold text-teal-dark tabular-nums">{formatEgp(data.studentEarnings)}</p>
              </div>
              <div className="card-surface p-5 bg-cyanSoft/50 border-sky">
                <p className="text-xs text-navy font-semibold">صافي عائد المؤسسة</p>
                <p className="text-2xl font-bold text-navy tabular-nums">{formatEgp(data.institutionShare)}</p>
              </div>
              <div className="card-surface p-5">
                <p className="text-xs text-muted">رسوم المنصة</p>
                <p className="text-2xl font-bold text-muted tabular-nums">{formatEgp(data.platformFees)}</p>
              </div>
            </div>

            <div className="card-surface p-6 space-y-4">
              <h2 className="font-bold text-navy text-lg flex items-center gap-2">
                <Wallet className="w-5 h-5 text-teal-dark" /> طلبات سحب أرباح الطلبة
              </h2>
              {data.withdrawals.length === 0 ? (
                <p className="text-sm text-muted">لا توجد طلبات سحب مسجلة.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.withdrawals.map((w: any) => (
                    <div key={w.id} className="rounded-xl bg-snow border border-borderLight p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold text-navy">{w.user.arabicName} — {formatEgp(w.amount)}</p>
                        <p className="text-muted">{w.method} · {w.accountDetails} · {formatArDate(w.createdAt)}</p>
                      </div>
                      {w.status === 'PENDING' ? (
                        <button onClick={() => processWithdrawal(w.id, 'PAID')} className="btn-primary text-xs py-1.5 px-3">
                          <CheckCircle2 className="w-4 h-4" /> تأكيد التحويل
                        </button>
                      ) : (
                        <span className="font-bold text-teal-dark">{w.status}</span>
                      )}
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
