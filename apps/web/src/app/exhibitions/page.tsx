'use client';

import React, { useEffect, useState } from 'react';
import { CalendarDays, MapPin, Plus, Store } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch, formatArDate, formatEgp, resolveImageUrl } from '@/lib/api';

export default function ExhibitionsPage() {
  const { user } = useAuth();
  const [exhibitions, setExhibitions] = useState<any[]>([]);
  const [myProducts, setMyProducts] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newEx, setNewEx] = useState({
    titleAr: '',
    descriptionAr: '',
    locationAr: '',
    startDate: '2026-12-28',
    endDate: '2026-12-30',
    totalBooths: 20,
  });

  const load = () => {
    apiFetch<any[]>('/exhibitions').then(setExhibitions).catch(() => {});
    if (user?.role === 'STUDENT') {
      apiFetch<any[]>('/production/products').then((prods) => {
        setMyProducts(prods.filter((p) => p.status === 'PUBLISHED' || p.status === 'APPROVED'));
      });
    }
  };

  useEffect(() => {
    load();
  }, [user]);

  const registerProduct = async (exId: string) => {
    const productId = selectedProduct[exId];
    if (!productId) return;
    try {
      await apiFetch(`/exhibitions/${exId}/register`, {
        method: 'POST',
        body: JSON.stringify({ productId, unitsReserved: 5 }),
      });
      setMsg('تم حجز جناحك في المعرض بنجاح!');
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const handleCreateEx = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/exhibitions', { method: 'POST', body: JSON.stringify(newEx) });
      setShowCreate(false);
      setMsg('تم إنشاء المعرض بنجاح');
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-snow">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-teal-dark bg-cyanSoft px-3 py-1 rounded-full">
              المعارض الواقعية والإلكترونية
            </span>
            <h1 className="text-3xl font-bold text-navy mt-2">معارض إبداعات الطلبة</h1>
          </div>
          {(user?.role === 'INSTITUTION_ADMIN' || user?.role === 'SUPER_ADMIN') && (
            <button onClick={() => setShowCreate(!showCreate)} className="btn-primary text-sm">
              <Plus className="w-4 h-4" />
              <span>إنشاء معرض جديد</span>
            </button>
          )}
        </div>

        {msg && (
          <div className="rounded-xl bg-cyanSoft border border-sky px-4 py-3 text-sm font-semibold text-navy">
            {msg}
          </div>
        )}

        {showCreate && (
          <form onSubmit={handleCreateEx} className="card-surface p-6 space-y-4">
            <h2 className="font-bold text-navy text-lg">بيانات المعرض الجديد</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                required
                placeholder="عنوان المعرض"
                value={newEx.titleAr}
                onChange={(e) => setNewEx({ ...newEx, titleAr: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                required
                placeholder="المكان / القاعة"
                value={newEx.locationAr}
                onChange={(e) => setNewEx({ ...newEx, locationAr: e.target.value })}
                className="input-field"
              />
              <input
                type="date"
                required
                value={newEx.startDate}
                onChange={(e) => setNewEx({ ...newEx, startDate: e.target.value })}
                className="input-field"
              />
              <input
                type="date"
                required
                value={newEx.endDate}
                onChange={(e) => setNewEx({ ...newEx, endDate: e.target.value })}
                className="input-field"
              />
            </div>
            <textarea
              rows={2}
              required
              placeholder="وصف المعرض..."
              value={newEx.descriptionAr}
              onChange={(e) => setNewEx({ ...newEx, descriptionAr: e.target.value })}
              className="input-field"
            />
            <button type="submit" className="btn-primary">حفظ ونشر المعرض</button>
          </form>
        )}

        <div className="space-y-6">
          {exhibitions.map((ex) => (
            <div key={ex.id} className="card-surface overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-4 h-56 lg:h-auto bg-cyanSoft">
                <img
                  src={resolveImageUrl(ex.bannerImageUrl, '/images/exhibition-booth.jpg')}
                  alt={ex.titleAr}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="lg:col-span-8 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold bg-cyanSoft text-teal-dark px-3 py-1 rounded-lg">
                    {ex.institution?.nameAr}
                  </span>
                  <span className="text-xs font-semibold text-navy bg-peach/30 px-3 py-1 rounded-lg">
                    {ex.registrations?.length || 0} / {ex.totalBooths} جناح محجوز
                  </span>
                </div>

                <h2 className="text-xl font-bold text-navy">{ex.titleAr}</h2>
                <p className="text-sm text-muted">{ex.descriptionAr}</p>

                <div className="flex flex-wrap gap-5 text-xs text-muted">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-teal-dark" /> {ex.locationAr}
                  </span>
                  <span className="flex items-center gap-1">
                    <CalendarDays className="w-4 h-4 text-teal-dark" /> {formatArDate(ex.startDate)} — {formatArDate(ex.endDate)}
                  </span>
                </div>

                {/* Participating Booths */}
                {ex.registrations?.length > 0 && (
                  <div className="pt-3 border-t border-borderLight">
                    <h3 className="text-xs font-bold text-navy mb-2">أجنحة ومنتجات مشاركة:</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ex.registrations.map((reg: any) => (
                        <div key={reg.id} className="rounded-xl bg-snow border border-borderLight p-3 flex items-center justify-between gap-3 text-xs">
                          <div>
                            <p className="font-bold text-navy">{reg.product?.titleAr}</p>
                            <p className="text-muted">جناح {reg.boothCode} · {reg.student?.displayName}</p>
                          </div>
                          <span className="font-bold text-teal-dark tabular-nums">
                            مباع: {reg.unitsSold} ({formatEgp(reg.revenue)})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {user?.role === 'STUDENT' && user.institutionId === ex.institutionId && myProducts.length > 0 && (
                  <div className="pt-3 border-t border-borderLight flex flex-wrap items-center gap-2">
                    <select
                      value={selectedProduct[ex.id] || ''}
                      onChange={(e) => setSelectedProduct({ ...selectedProduct, [ex.id]: e.target.value })}
                      className="input-field text-xs flex-1 min-w-[200px]"
                    >
                      <option value="">اختر منتجاً معتمداً للمشاركة به...</option>
                      {myProducts.map((p) => (
                        <option key={p.id} value={p.id}>{p.titleAr}</option>
                      ))}
                    </select>
                    <button onClick={() => registerProduct(ex.id)} className="btn-primary text-xs py-2.5">
                      <Store className="w-4 h-4" />
                      <span>احجز مكانك في المعرض</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
