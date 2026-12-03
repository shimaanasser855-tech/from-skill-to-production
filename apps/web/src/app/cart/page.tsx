'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CreditCard, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch, formatEgp, resolveImageUrl } from '@/lib/api';

export default function CartAndCheckoutPage() {
  const { user, refreshCart } = useAuth();
  const [cart, setCart] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [shipping, setShipping] = useState({
    shippingName: '',
    shippingPhone: '',
    shippingCity: 'القاهرة',
    shippingAddress: '',
    notes: '',
  });
  const [createdOrder, setCreatedOrder] = useState<any>(null);
  const [paidResult, setPaidResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadCart = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/cart');
      setCart(data);
    } catch {
      setCart(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      setShipping((s) => ({
        ...s,
        shippingName: s.shippingName || user.arabicName,
        shippingPhone: s.shippingPhone || user.phone || '+201000000000',
      }));
      loadCart();
    } else {
      setLoading(false);
    }
  }, [user]);

  const updateQty = async (productId: string, quantity: number) => {
    await apiFetch(`/cart/items/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
    await loadCart();
    await refreshCart();
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const order = await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify(shipping),
      });
      setCreatedOrder(order);
      await loadCart();
      await refreshCart();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSandboxPayment = async (outcome: 'SUCCESS' | 'FAILED') => {
    if (!createdOrder) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch('/payments/sandbox/confirm', {
        method: 'POST',
        body: JSON.stringify({ orderId: createdOrder.id, outcome }),
      });
      setPaidResult(res);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-snow">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-navy">سلة التسوق وإتمام الطلب</h1>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {!user ? (
          <div className="card-surface p-10 text-center space-y-4">
            <ShoppingBag className="w-12 h-12 text-teal mx-auto" />
            <h2 className="font-bold text-navy text-lg">سجّل الدخول لعرض سلة التسوق</h2>
            <Link href="/auth/login" className="btn-primary">تسجيل الدخول</Link>
          </div>
        ) : paidResult?.orderStatus === 'PAID' ? (
          <div className="card-surface p-8 max-w-2xl mx-auto text-center space-y-4">
            <CheckCircle2 className="w-14 h-14 text-teal mx-auto" />
            <h2 className="text-2xl font-bold text-navy">تم تأكيد الدفع بنجاح!</h2>
            <p className="text-sm text-muted">
              رقم الطلب: <strong className="text-navy">{createdOrder.orderNumber}</strong> · تم التحقق
              من توقيع بوابة الدفع وتوزيع العوائد في السجل المالي تلقائياً.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link href="/marketplace" className="btn-outline">متابعة التسوق</Link>
              <Link href="/dashboard/customer" className="btn-primary">تتبع طلباتي</Link>
            </div>
          </div>
        ) : createdOrder ? (
          <div className="card-surface p-8 max-w-2xl mx-auto space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-cyanSoft flex items-center justify-center text-teal-dark">
                <CreditCard className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-navy">بوابة الدفع التجريبية (Sandbox)</h2>
                <p className="text-xs text-muted">طلب رقم {createdOrder.orderNumber} · الإجمالي: {formatEgp(createdOrder.totalAmount)}</p>
              </div>
            </div>
            <div className="rounded-2xl bg-snow border border-borderLight p-4 text-xs text-ink space-y-1.5">
              <p className="font-semibold flex items-center gap-1.5 text-navy">
                <ShieldCheck className="w-4 h-4 text-teal-dark" /> تحقق آمن عبر خادم المنصة (Webhook HMAC-SHA256)
              </p>
              <p className="text-muted">
                في وضع الاختبار، يتم إرسال إشعار موقّع من البوابة التجريبية إلى الخادم لتحديث المخزون والسجل المالي للطلبة والمؤسسة.
              </p>
            </div>

            {paidResult?.paymentStatus === 'FAILED' && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                فشلت عملية الدفع التجريبية. يمكنك المحاولة مرة أخرى.
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => handleSandboxPayment('SUCCESS')}
                disabled={busy}
                className="btn-primary flex-1 py-3"
              >
                {busy ? 'جاري التأكيد...' : `تأكيد الدفع الآمن (${formatEgp(createdOrder.totalAmount)})`}
              </button>
              <button
                onClick={() => handleSandboxPayment('FAILED')}
                disabled={busy}
                className="btn-outline text-rose-700 py-3"
              >
                محاكاة فشل الدفع
              </button>
            </div>
          </div>
        ) : loading ? (
          <div className="card-surface h-64 animate-pulse" />
        ) : !cart || cart.items.length === 0 ? (
          <div className="card-surface p-10 text-center space-y-4">
            <ShoppingBag className="w-12 h-12 text-muted mx-auto" />
            <h2 className="font-bold text-navy text-lg">سلة التسوق فارغة حالياً</h2>
            <Link href="/marketplace" className="btn-primary">تصفح منتجات الطلبة</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-3">
              {cart.items.map((item: any) => (
                <div key={item.id} className="card-surface p-4 flex items-center gap-4">
                  <img
                    src={resolveImageUrl(item.product.primaryImageUrl)}
                    alt={item.product.titleAr}
                    className="w-20 h-20 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-navy text-sm truncate">{item.product.titleAr}</h3>
                    <p className="text-xs text-muted">{item.product.institution?.nameAr}</p>
                    <p className="text-sm font-bold text-teal-dark mt-1 tabular-nums">
                      {formatEgp(item.product.cost?.sellingPrice)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQty(item.productId, item.quantity - 1)}
                      className="p-1.5 rounded-lg border border-borderLight hover:bg-snow"
                    >
                      {item.quantity === 1 ? <Trash2 className="w-4 h-4 text-rose-600" /> : <Minus className="w-4 h-4" />}
                    </button>
                    <span className="w-6 text-center font-bold text-sm tabular-nums">{item.quantity}</span>
                    <button
                      onClick={() => updateQty(item.productId, item.quantity + 1)}
                      className="p-1.5 rounded-lg border border-borderLight hover:bg-snow"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleCheckout} className="lg:col-span-5 card-surface p-6 space-y-4">
              <h2 className="font-bold text-navy text-lg">بيانات الشحن والملخص</h2>
              <input
                type="text"
                required
                value={shipping.shippingName}
                onChange={(e) => setShipping({ ...shipping, shippingName: e.target.value })}
                placeholder="اسم المستلم"
                className="input-field"
              />
              <input
                type="text"
                required
                value={shipping.shippingPhone}
                onChange={(e) => setShipping({ ...shipping, shippingPhone: e.target.value })}
                placeholder="رقم الهاتف"
                className="input-field"
                dir="ltr"
              />
              <input
                type="text"
                required
                value={shipping.shippingCity}
                onChange={(e) => setShipping({ ...shipping, shippingCity: e.target.value })}
                placeholder="المدينة / المحافظة"
                className="input-field"
              />
              <input
                type="text"
                required
                value={shipping.shippingAddress}
                onChange={(e) => setShipping({ ...shipping, shippingAddress: e.target.value })}
                placeholder="العنوان بالتفصيل"
                className="input-field"
              />

              <div className="pt-3 border-t border-borderLight space-y-2 text-sm">
                <div className="flex justify-between text-muted">
                  <span>المجموع الفرعي</span>
                  <span className="tabular-nums">{formatEgp(cart.subtotal)}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>رسوم الشحن</span>
                  <span className="tabular-nums">{formatEgp(cart.shippingFee)}</span>
                </div>
                <div className="flex justify-between font-bold text-navy text-base pt-2 border-t border-borderLight">
                  <span>الإجمالي المستحق</span>
                  <span className="text-teal-dark tabular-nums">{formatEgp(cart.total)}</span>
                </div>
              </div>

              <button type="submit" disabled={busy} className="btn-primary w-full py-3">
                {busy ? 'جاري إنشاء الطلب...' : 'متابعة للدفع'}
              </button>
            </form>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
