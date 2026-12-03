'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { apiFetch, formatEgp, resolveImageUrl } from '@/lib/api';

export default function TrainerApprovalsPage() {
  const [pending, setPending] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    apiFetch('/dashboards/trainer')
      .then((d) => setPending(d.pendingApprovals || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleDecision = async (productId: string, decision: 'APPROVED' | 'REVISION_REQUESTED') => {
    const fb =
      feedback[productId] ||
      (decision === 'APPROVED'
        ? 'منتج متقن التشطيب والسعر مناسب، تمت الموافقة على النشر بالمعرض.'
        : 'يرجى تحسين إضاءة الصور ومراجعة تفاصيل التغليف.');
    try {
      await apiFetch(`/production/products/${productId}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision, feedbackAr: fb, publishImmediately: true }),
      });
      setMsg(decision === 'APPROVED' ? 'تم اعتماد المنتج ونشره في المعرض الإلكتروني.' : 'تم إرسال طلب التعديل للطالب.');
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <DashboardShell allowedRoles={['TRAINER', 'INSTITUTION_ADMIN', 'SUPER_ADMIN']}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy">اعتماد ومراجعة منتجات الطلبة</h1>
          <p className="text-sm text-muted">راجعي الجودة والتكلفة قبل السماح بنشر المنتجات في المعرض العام</p>
        </div>

        {msg && (
          <div className="rounded-xl bg-cyanSoft border border-sky px-4 py-3 text-sm font-semibold text-navy">
            {msg}
          </div>
        )}

        {loading ? (
          <div className="card-surface h-64 animate-pulse" />
        ) : pending.length === 0 ? (
          <div className="card-surface p-10 text-center text-muted">
            لا توجد منتجات بانتظار المراجعة حالياً.
          </div>
        ) : (
          <div className="space-y-5">
            {pending.map((prod) => (
              <div key={prod.id} className="card-surface p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-3">
                  <img
                    src={resolveImageUrl(prod.primaryImageUrl)}
                    alt={prod.titleAr}
                    className="w-full h-44 rounded-2xl object-cover"
                  />
                </div>
                <div className="lg:col-span-9 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-teal-dark">{prod.skill?.titleAr}</span>
                      <h2 className="text-xl font-bold text-navy">{prod.titleAr}</h2>
                      <p className="text-xs text-muted">إعداد الطالب/ـة: {prod.student?.arabicName}</p>
                    </div>
                    {prod.cost && (
                      <div className="text-left bg-snow border border-borderLight rounded-xl px-4 py-2 text-xs">
                        <p className="text-muted">التكلفة: <strong className="text-navy">{formatEgp(prod.cost.totalProductionCost)}</strong></p>
                        <p className="text-muted">سعر البيع: <strong className="text-teal-dark">{formatEgp(prod.cost.sellingPrice)}</strong></p>
                        <p className="text-muted">هامش الربح: <strong className="text-navy">{prod.cost.profitMarginPct}%</strong></p>
                      </div>
                    )}
                  </div>

                  <p className="text-sm text-ink/85">{prod.descriptionAr}</p>

                  <div className="space-y-3 pt-2 border-t border-borderLight">
                    <input
                      type="text"
                      value={feedback[prod.id] || ''}
                      onChange={(e) => setFeedback({ ...feedback, [prod.id]: e.target.value })}
                      placeholder="اكتب ملاحظات الاعتماد أو التعديل للطالب..."
                      className="input-field text-xs"
                    />
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() => handleDecision(prod.id, 'APPROVED')}
                        className="btn-primary text-xs py-2.5"
                      >
                        <CheckCircle2 className="w-4 h-4" /> اعتماد ونشر بالمعرض
                      </button>
                      <button
                        onClick={() => handleDecision(prod.id, 'REVISION_REQUESTED')}
                        className="btn-outline text-xs py-2.5 text-amber-800 border-amber-300"
                      >
                        <RotateCcw className="w-4 h-4" /> طلب تعديل من الطالب
                      </button>
                    </div>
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
