'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, ShoppingBag, Star } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch, CATEGORY_AR, formatEgp, resolveImageUrl } from '@/lib/api';

export default function MarketplacePage() {
  const { user, refreshCart } = useAuth();
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [toast, setToast] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    if (sort) params.set('sort', sort);

    apiFetch<any[]>(`/marketplace/products?${params.toString()}`, { skipAuth: true })
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [search, category, sort]);

  const handleAddToCart = async (productId: string) => {
    if (!user) {
      router.push('/auth/login');
      return;
    }
    try {
      await apiFetch('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      await refreshCart();
      setToast('تمت إضافة المنتج إلى سلة التسوق');
      setTimeout(() => setToast(''), 3000);
    } catch (err: any) {
      setToast(err.message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-snow">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="rounded-3xl bg-navy text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs font-bold bg-teal/20 text-sky px-3 py-1 rounded-full">
              معرض الطلبة المعتمد
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold">منتجات حقيقية صنعها الطلبة بأيديهم</h1>
            <p className="text-sm text-slate-300 max-w-xl">
              كل منتج هنا مرّ بدورة تدريب وتصنيع وتقييم جودة من المدربين، ويذهب العائد الأكبر مباشرة للطالب المنتج.
            </p>
          </div>
          <Link href="/exhibitions" className="btn-primary shrink-0">
            استكشف المعارض الحالية
          </Link>
        </div>

        {toast && (
          <div className="rounded-xl bg-cyanSoft border border-sky px-4 py-3 text-sm font-semibold text-navy">
            {toast}
          </div>
        )}

        {/* Filters */}
        <div className="card-surface p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-muted absolute right-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن منتج (شنطة كروشيه، مصباح 3D، خزف...)"
              className="input-field pr-10"
            />
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
            <option value="">كل الفئات</option>
            {Object.entries(CATEGORY_AR).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field">
            <option value="newest">الأحدث</option>
            <option value="popular">الأكثر مبيعاً</option>
            <option value="price_asc">السعر: من الأقل للأعلى</option>
            <option value="price_desc">السعر: من الأعلى للأقل</option>
          </select>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card-surface h-80 animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="card-surface p-12 text-center text-muted">لا توجد منتجات منشورة مطابقة للبحث.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((prod) => (
              <div key={prod.id} className="card-surface overflow-hidden flex flex-col group">
                <Link href={`/marketplace/${prod.slug}`} className="aspect-[4/3] overflow-hidden bg-snow relative">
                  <img
                    src={resolveImageUrl(prod.primaryImageUrl)}
                    alt={prod.titleAr}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-3 right-3 text-[11px] font-semibold bg-white/95 text-navy px-2.5 py-1 rounded-lg">
                    {CATEGORY_AR[prod.category]}
                  </span>
                  {prod.soldCount > 0 && (
                    <span className="absolute top-3 left-3 text-[11px] font-bold bg-peach text-navy px-2.5 py-1 rounded-lg tabular-nums">
                      اتّباع {prod.soldCount} مرات
                    </span>
                  )}
                </Link>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <Link href={`/marketplace/${prod.slug}`} className="font-bold text-navy text-base hover:text-teal-dark">
                      {prod.titleAr}
                    </Link>
                    <p className="text-xs text-muted mt-1">
                      بإبداع: {prod.student?.displayName} · {prod.institution?.nameAr}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-borderLight">
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold text-teal-dark tabular-nums">
                        {formatEgp(prod.cost?.sellingPrice)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-navy">
                        <Star className="w-3.5 h-3.5 fill-peach text-peach" />
                        {Number(prod.ratingAvg || 4.8).toFixed(1)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleAddToCart(prod.id)}
                        disabled={prod.stockQty < 1}
                        className="btn-primary flex-1 text-xs py-2"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>{prod.stockQty > 0 ? 'أضف للسلة' : 'نفد المخزون'}</span>
                      </button>
                      <Link href={`/marketplace/${prod.slug}`} className="btn-outline text-xs py-2 px-3">
                        التفاصيل
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
