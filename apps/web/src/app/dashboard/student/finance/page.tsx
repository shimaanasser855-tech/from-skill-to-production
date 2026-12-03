'use client';

import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { apiFetch, formatArDate, formatEgp } from '@/lib/api';

export default function StudentFinancePage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('INSTAPAY');
  const [accountDetails, setAccountDetails] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = () => {
    apiFetch('/finance/student')
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch('/finance/withdrawals', {
        method: 'POST',
        body: JSON.stringify({ amount, method, accountDetails }),
      });
      setAmount('');
      setAccountDetails('');
      setMsg({ type: 'ok', text: 'تم تسجيل طلب السحب وإدراجه في السجل المالي للمراجعة.' });
      load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  return (
    <DashboardShell allowedRoles={['STUDENT']}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy">أرباحي والمحفظة المالية</h1>
          <p className="text-sm text-muted">سجل مالي شفاف وموثق لكل عمليات البيع والسحب</p>
        </div>

        {loading ? (
          <div className="card-surface h-64 animate-pulse" />
        ) : !data ? (
          <div className="card-surface p-8 text-center">تعذر تحميل البيانات المالية.</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="card-surface p-5 space-y-1">
                <p className="text-xs text-muted">إجمالي الأرباح المكتسبة</p>
                <p className="text-2xl font-bold text-navy tabular-nums">{formatEgp(data.totalEarned)}</p>
              </div>
              <div className="card-surface p-5 space-y-1">
                <p className="text-xs text-muted">تم سحبه / قيد التحويل</p>
                <p className="text-2xl font-bold text-muted tabular-nums">{formatEgp(data.totalWithdrawn)}</p>
              </div>
              <div className="card-surface p-5 space-y-1 bg-cyanSoft/50 border-sky">
                <p className="text-xs text-navy font-semibold">الرصيد المتاح للسحب</p>
                <p className="text-2xl font-bold text-teal-dark tabular-nums">{formatEgp(data.availableBalance)}</p>
              </div>
            </div>

            {msg && (
              <div
                className={`rounded-xl px-4 py-3 text-sm border ${
                  msg.type === 'ok'
                    ? 'bg-cyanSoft border-sky text-navy'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {msg.text}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 card-surface p-6 space-y-4">
                <h2 className="font-bold text-navy text-lg">دفتر القيود المالية (Audit Ledger)</h2>
                <div className="space-y-2.5">
                  {data.ledger.map((tx: any) => (
                    <div key={tx.id} className="rounded-xl bg-snow border border-borderLight p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                            tx.direction === 'CREDIT'
                              ? 'bg-cyanSoft text-teal-dark'
                              : 'bg-peach/30 text-navy'
                          }`}
                        >
                          {tx.direction === 'CREDIT' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="font-bold text-navy text-xs">{tx.descriptionAr}</p>
                          <p className="text-[11px] text-muted">
                            {tx.transactionRef} · {formatArDate(tx.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className={`font-bold text-sm tabular-nums ${tx.direction === 'CREDIT' ? 'text-teal-dark' : 'text-rose-700'}`}>
                          {tx.direction === 'CREDIT' ? '+' : '-'}{formatEgp(tx.amount)}
                        </p>
                        <p className="text-[11px] text-muted tabular-nums">الرصيد: {formatEgp(tx.balanceAfter)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleWithdraw} className="lg:col-span-4 card-surface p-6 space-y-4 h-fit">
                <h2 className="font-bold text-navy text-lg flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-teal-dark" /> طلب سحب أرباح
                </h2>
                <input
                  type="number"
                  required
                  min={1}
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="المبلغ المطلوب (ج.م)"
                  className="input-field tabular-nums"
                />
                <select value={method} onChange={(e) => setMethod(e.target.value)} className="input-field">
                  <option value="INSTAPAY">إنستاباي (InstaPay)</option>
                  <option value="VODAFONE_CASH">فودافون كاش</option>
                  <option value="BANK_TRANSFER">تحويل بنكي</option>
                </select>
                <input
                  type="text"
                  required
                  value={accountDetails}
                  onChange={(e) => setAccountDetails(e.target.value)}
                  placeholder="رقم المحفظة أو الحساب"
                  className="input-field"
                  dir="ltr"
                />
                <button type="submit" className="btn-primary w-full">إرسال طلب السحب</button>
              </form>
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
