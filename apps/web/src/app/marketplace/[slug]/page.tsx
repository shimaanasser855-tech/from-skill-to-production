'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, ShieldCheck, ShoppingBag, Star } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { useAuth } from '@/components/AuthProvider';
import { apiFetch, CATEGORY_AR, formatArDate, formatEgp, resolveImageUrl } from '@/lib/api';

export default function ProductPublicDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, refreshCart } = useAuth();
  const router = useRouter();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = () => {
    apiFetch(`/marketplace/products/${slug}`, { skipAuth: true })
      .then(setProduct)
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [slug]);

  const addToCart = async () => {
    if (!user) {
      router.push('/auth/login');
      return;
    }
    try {
      await apiFetch('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, quantity: qty }),
      });
      await refreshCart();
      setMsg('تمت إضافة المنتج إلى سلة التسوق بنجاح.');
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/marketplace/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, commentAr: comment }),
      });
      setComment('');
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-snow">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <Link href="/marketplace" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-dark hover:underline">
          <ArrowRight className="w-4 h-4" />
          <span>العودة للمعرض</span>
        </Link>

        {loading ? (
          <div className="card-surface h-96 animate-pulse" />
        ) : !product ? (
          <div className="card-surface p-10 text-center">المنتج غير موجود</div>
        ) : (
          <>
            {msg && (
              <div className="rounded-xl bg-cyanSoft border border-sky px-4 py-3 text-sm font-semibold text-navy flex items-center justify-between">
                <span>{msg}</span>
                <Link href="/cart" className="underline text-teal-dark">عرض السلة</Link>
              </div>
            )}

            <div className="card-surface p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6">
                <div className="aspect-square rounded-2xl overflow-hidden bg-snow border border-borderLight">
                  <img
                    src={resolveImageUrl(product.primaryImageUrl)}
                    alt={product.titleAr}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-6 space-y-5 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="bg-navy text-white px-3 py-1 rounded-lg">
                      {CATEGORY_AR[product.category]}
                    </span>
                    <span className="bg-cyanSoft text-teal-dark px-3 py-1 rounded-lg flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> معتمد من المدرب
                    </span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-bold text-navy">{product.titleAr}</h1>

                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-2xl font-bold text-teal-dark tabular-nums">
                      {formatEgp(product.cost?.sellingPrice)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-navy font-semibold">
                      <Star className="w-4 h-4 fill-peach text-peach" />
                      {Number(product.ratingAvg || 4.8).toFixed(1)} ({product.reviewCount} تقييم)
                    </span>
                  </div>

                  <p className="text-sm text-ink/85 leading-relaxed">{product.descriptionAr}</p>

                  <div className="rounded-2xl bg-snow border border-borderLight p-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted">المبدع:</span>
                      <span className="font-bold text-navy">
                        {product.student?.displayName} ({product.institution?.nameAr})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">الكمية المتاحة:</span>
                      <span className="font-semibold text-teal-dark tabular-nums">{product.stockQty} قطعة</span>
                    </div>
                    {product.student?.portfolio?.isPublished && (
                      <div className="pt-1">
                        <Link
                          href={`/portfolio/${product.student.portfolio.slug}`}
                          className="text-teal-dark font-semibold hover:underline"
                        >
                          زيارة ملف أعمال {product.student.displayName} ←
                        </Link>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-borderLight flex items-center gap-3">
                  <input
                    type="number"
                    min={1}
                    max={product.stockQty}
                    value={qty}
                    onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                    className="input-field w-24 text-center tabular-nums"
                  />
                  <button
                    onClick={addToCart}
                    disabled={product.stockQty < 1}
                    className="btn-primary flex-1 py-3"
                  >
                    <ShoppingBag className="w-5 h-5" />
                    <span>{product.stockQty > 0 ? 'أضف إلى سلة التسوق' : 'نفدت الكمية'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Reviews */}
            <div className="card-surface p-6 space-y-5">
              <h2 className="text-lg font-bold text-navy">تقييمات المشترين ({product.reviews?.length || 0})</h2>
              <div className="space-y-3">
                {(product.reviews || []).map((r: any) => (
                  <div key={r.id} className="rounded-2xl bg-snow border border-borderLight p-4 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-navy">{r.customer?.displayName}</span>
                      <span className="text-muted">{formatArDate(r.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-1 text-peach">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-peach" />
                      ))}
                    </div>
                    <p className="text-sm text-ink pt-1">{r.commentAr}</p>
                  </div>
                ))}
              </div>

              {user?.role === 'CUSTOMER' && (
                <form onSubmit={submitReview} className="pt-4 border-t border-borderLight space-y-3">
                  <h3 className="font-semibold text-sm text-navy">أضف تقييمك</h3>
                  <div className="flex items-center gap-3">
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="input-field w-32"
                    >
                      <option value={5}>5 نجوم</option>
                      <option value={4}>4 نجوم</option>
                      <option value={3}>3 نجوم</option>
                      <option value={2}>نجمتان</option>
                      <option value={1}>نجمة واحدة</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="شاركنا تجربتك مع المنتج..."
                      className="input-field flex-1"
                    />
                    <button type="submit" className="btn-navy text-xs py-2.5">إرسال</button>
                  </div>
                </form>
              )}
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
