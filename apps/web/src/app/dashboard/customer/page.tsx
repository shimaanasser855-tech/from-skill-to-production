'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, ShoppingBag, Truck } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { apiFetch, formatArDate, formatEgp, ORDER_STATUS_AR, resolveImageUrl } from '@/lib/api';

export default function CustomerDashboardPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<any[]>('/orders')
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell allowedRoles={['CUSTOMER']}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy">طلباتي وتتبع الشحن</h1>
            <p className="text-sm text-muted">تابعي حالة طلباتك من معرض إبداعات الطلبة</p>
          </div>
          <Link href="/marketplace" className="btn-primary text-sm">
            <ShoppingBag className="w-4 h-4" /> تصفح منتجات جديدة
          </Link>
        </div>

        {loading ? (
          <div className="card-surface h-64 animate-pulse" />
        ) : orders.length === 0 ? (
          <div className="card-surface p-10 text-center space-y-3">
            <Package className="w-10 h-10 text-teal mx-auto" />
            <p className="font-bold text-navy">لا توجد طلبات حتى الآن</p>
            <Link href="/marketplace" className="btn-primary text-sm">ابدأ التسوق</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((ord) => {
              const st = ORDER_STATUS_AR[ord.status] || ORDER_STATUS_AR.PENDING;
              return (
                <div key={ord.id} className="card-surface p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borderLight pb-3">
                    <div>
                      <p className="font-bold text-navy text-base tabular-nums">{ord.orderNumber}</p>
                      <p className="text-xs text-muted">{formatArDate(ord.createdAt)} · {ord.shippingCity}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs font-bold px-3 py-1 rounded-lg ${st.badge}`}>{st.label}</span>
                      <span className="font-bold text-teal-dark tabular-nums">{formatEgp(ord.totalAmount)}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {ord.items.map((item: any) => (
                      <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveImageUrl(item.product.primaryImageUrl)}
                            alt={item.product.titleAr}
                            className="w-12 h-12 rounded-xl object-cover"
                          />
                          <div>
                            <p className="font-bold text-navy">{item.product.titleAr}</p>
                            <p className="text-muted tabular-nums">الكمية: {item.quantity}</p>
                          </div>
                        </div>
                        <span className="font-semibold text-navy tabular-nums">{formatEgp(item.lineTotal)}</span>
                      </div>
                    ))}
                  </div>
                  {ord.trackingCode && (
                    <p className="text-xs text-muted flex items-center gap-1.5 pt-2 border-t border-borderLight">
                      <Truck className="w-4 h-4 text-teal-dark" /> كود الشحنة: <strong className="text-navy">{ord.trackingCode}</strong>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
