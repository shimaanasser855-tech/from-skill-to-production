'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Send, Store } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { apiFetch, formatEgp, PRODUCT_STATUS_AR, resolveImageUrl } from '@/lib/api';

export default function StudentProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch<any[]>('/production/products')
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const submitForApproval = async (id: string) => {
    try {
      await apiFetch(`/production/products/${id}/submit`, { method: 'POST' });
      setMsg('تم إرسال المنتج للمدرب للمراجعة والاعتماد.');
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const publishApproved = async (id: string) => {
    try {
      await apiFetch(`/production/products/${id}/publish`, { method: 'POST' });
      setMsg('تم نشر المنتج في المعرض الإلكتروني!');
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <DashboardShell allowedRoles={['STUDENT']}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy">منتجاتي وإدارة النشر</h1>
            <p className="text-sm text-muted">تابعي حالة الاعتماد والتكاليف والمخزون لكل منتج</p>
          </div>
          <Link href="/dashboard/student/production" className="btn-primary text-sm">
            <Plus className="w-4 h-4" />
            <span>إضافة منتج جديد</span>
          </Link>
        </div>

        {msg && (
          <div className="rounded-xl bg-cyanSoft border border-sky px-4 py-3 text-sm font-semibold text-navy">
            {msg}
          </div>
        )}

        {loading ? (
          <div className="card-surface h-64 animate-pulse" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {products.map((prod) => {
              const st = PRODUCT_STATUS_AR[prod.status] || PRODUCT_STATUS_AR.DRAFT;
              return (
                <div key={prod.id} className="card-surface p-5 flex flex-col justify-between space-y-4">
                  <div className="flex items-start gap-4">
                    <img
                      src={resolveImageUrl(prod.primaryImageUrl)}
                      alt={prod.titleAr}
                      className="w-24 h-24 rounded-2xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${st.badge}`}>
                        {st.label}
                      </span>
                      <h2 className="font-bold text-navy text-base">{prod.titleAr}</h2>
                      <p className="text-xs text-muted line-clamp-2">{prod.descriptionAr}</p>
                    </div>
                  </div>

                  {prod.cost && (
                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-snow border border-borderLight p-3 text-xs text-center">
                      <div>
                        <p className="text-muted">التكلفة</p>
                        <p className="font-bold text-navy tabular-nums">{formatEgp(prod.cost.totalProductionCost)}</p>
                      </div>
                      <div>
                        <p className="text-muted">سعر البيع</p>
                        <p className="font-bold text-teal-dark tabular-nums">{formatEgp(prod.cost.sellingPrice)}</p>
                      </div>
                      <div>
                        <p className="text-muted">الربح / القطعة</p>
                        <p className="font-bold text-navy tabular-nums">{formatEgp(prod.cost.expectedProfit)}</p>
                      </div>
                    </div>
                  )}

                  {prod.approvals?.[0] && (
                    <div className="rounded-xl bg-cyanSoft/60 border border-sky/50 p-3 text-xs text-navy">
                      <strong>ملاحظة المراجع ({prod.approvals[0].reviewer?.arabicName}):</strong>{' '}
                      {prod.approvals[0].feedbackAr}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-borderLight text-xs">
                    <span className="text-muted tabular-nums">
                      المتاح: {prod.stockQty} · المباع: {prod.soldCount}
                    </span>
                    <div className="flex gap-2">
                      {(prod.status === 'DRAFT' || prod.status === 'REVISION_REQUESTED') && (
                        <button onClick={() => submitForApproval(prod.id)} className="btn-primary text-xs py-1.5 px-3">
                          <Send className="w-3.5 h-3.5" /> تقديم للاعتماد
                        </button>
                      )}
                      {prod.status === 'APPROVED' && (
                        <button onClick={() => publishApproved(prod.id)} className="btn-primary text-xs py-1.5 px-3">
                          <Store className="w-3.5 h-3.5" /> نشر بالمعرض
                        </button>
                      )}
                      {prod.status === 'PUBLISHED' && (
                        <Link href={`/marketplace/${prod.slug}`} className="btn-outline text-xs py-1.5 px-3">
                          عرض بالمعرض
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
