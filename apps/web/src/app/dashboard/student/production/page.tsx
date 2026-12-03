'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calculator, Camera, CheckCircle2, Plus, Send, Trash2, Upload } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { apiFetch, CATEGORY_AR, formatEgp, resolveImageUrl } from '@/lib/api';

const PRESET_IMAGES = [
  '/images/prod-crochet-bag.jpg',
  '/images/prod-ceramic-candle.jpg',
  '/images/prod-wood-frame.jpg',
  '/images/prod-acrylic-art.jpg',
  '/images/prod-3d-lamp.jpg',
  '/images/prod-leather-pouch.jpg',
];

export default function ProductionWorkspacePage() {
  const router = useRouter();
  const [skills, setSkills] = useState<any[]>([]);
  const [workshops, setWorkshops] = useState<any[]>([]);
  const [form, setForm] = useState({
    titleAr: '',
    descriptionAr: '',
    category: 'CROCHET',
    skillId: '',
    workshopId: '',
    stockQty: 5,
    images: ['/images/prod-crochet-bag.jpg'],
    materials: [
      { name: 'خيط قطن مكرمية', unitCost: '85', qty: '1' },
      { name: 'قماش بطانة وسحّاب', unitCost: '30', qty: '1' },
    ],
    laborHours: '3',
    laborRatePerHour: '25',
    packagingCost: '15',
    additionalCost: '10',
    sellingPrice: '320',
  });
  const [preview, setPreview] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    apiFetch<any[]>('/skills').then((list) => {
      setSkills(list);
      if (list[0]) setForm((f) => ({ ...f, skillId: list[0].id }));
    });
    apiFetch<any[]>('/workshops?mine=true').then((ws) => {
      setWorkshops(ws);
      if (ws[0]) setForm((f) => ({ ...f, workshopId: ws[0].id }));
    });
  }, []);

  // Live backend Decimal cost calculation preview
  useEffect(() => {
    const timer = setTimeout(() => {
      apiFetch('/production/cost-preview', {
        method: 'POST',
        body: JSON.stringify({
          materials: form.materials,
          laborHours: form.laborHours,
          laborRatePerHour: form.laborRatePerHour,
          packagingCost: form.packagingCost,
          additionalCost: form.additionalCost,
          sellingPrice: form.sellingPrice,
        }),
      })
        .then(setPreview)
        .catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [
    form.materials,
    form.laborHours,
    form.laborRatePerHour,
    form.packagingCost,
    form.additionalCost,
    form.sellingPrice,
  ]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch<{ url: string }>('/production/upload-image', {
        method: 'POST',
        body: fd,
      });
      setForm((f) => ({ ...f, images: [res.url, ...f.images] }));
      setMsg({ type: 'ok', text: 'تم رفع صورة المنتج بنجاح.' });
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setUploading(false);
    }
  };

  const addMaterial = () => {
    setForm((f) => ({
      ...f,
      materials: [...f.materials, { name: '', unitCost: '0', qty: '1' }],
    }));
  };

  const updateMaterial = (idx: number, field: string, val: string) => {
    setForm((f) => ({
      ...f,
      materials: f.materials.map((m, i) => (i === idx ? { ...m, [field]: val } : m)),
    }));
  };

  const removeMaterial = (idx: number) => {
    setForm((f) => ({
      ...f,
      materials: f.materials.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (submitForReview: boolean) => {
    if (!form.titleAr.trim() || !form.descriptionAr.trim() || !form.skillId) {
      setMsg({ type: 'err', text: 'يرجى استكمال اسم المنتج والوصف والمهارة.' });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const created = await apiFetch<any>('/production/products', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      if (submitForReview) {
        await apiFetch(`/production/products/${created.id}/submit`, { method: 'POST' });
        setMsg({ type: 'ok', text: 'تم حفظ المنتج وإرساله للمدرب للاعتماد والنشر!' });
      } else {
        setMsg({ type: 'ok', text: 'تم حفظ المنتج كمسودة بنجاح.' });
      }
      setTimeout(() => router.push('/dashboard/student/products'), 1200);
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell allowedRoles={['STUDENT']}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy">مساحة التصنيع وحساب التكلفة</h1>
          <p className="text-sm text-muted">
            حوّل مهارتك إلى منتج جاهز للبيع: ارفع الصور، احسب التكلفة بدقة، وقدّم منتجك للاعتماد.
          </p>
        </div>

        {/* 4-Step Indicator */}
        <div className="card-surface p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            '1. صوّر منتجك',
            '2. تفاصيل المنتج والمهارة',
            '3. احسب التكلفة والربح',
            '4. قدّم للاعتماد والمعرض',
          ].map((step, idx) => (
            <div key={idx} className="rounded-xl bg-cyanSoft/70 border border-sky/60 px-3 py-2.5 font-bold text-navy text-center">
              {step}
            </div>
          ))}
        </div>

        {msg && (
          <div
            className={`rounded-xl px-4 py-3 text-sm font-medium border ${
              msg.type === 'ok'
                ? 'bg-cyanSoft border-sky text-navy'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {msg.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Right 7 Cols: Product Form & Materials */}
          <div className="lg:col-span-7 space-y-6">
            {/* Photos */}
            <div className="card-surface p-6 space-y-4">
              <h2 className="font-bold text-navy flex items-center gap-2">
                <Camera className="w-5 h-5 text-teal-dark" /> صور المنتج
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <img
                  src={resolveImageUrl(form.images[0])}
                  alt="معاينة المنتج"
                  className="w-24 h-24 rounded-2xl object-cover border-2 border-teal"
                />
                <label className="btn-outline text-xs cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{uploading ? 'جاري الرفع...' : 'رفع صورة من جهازك'}</span>
                  <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
                </label>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs text-muted">أو اختر صورة استوديو سريعة:</p>
                <div className="flex flex-wrap gap-2">
                  {PRESET_IMAGES.map((img) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, images: [img] }))}
                      className={`w-12 h-12 rounded-xl overflow-hidden border-2 ${
                        form.images[0] === img ? 'border-teal' : 'border-borderLight'
                      }`}
                    >
                      <img src={img} alt="خيار صورة" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Product Details */}
            <div className="card-surface p-6 space-y-4">
              <h2 className="font-bold text-navy">بيانات المنتج</h2>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-navy">اسم المنتج</label>
                  <input
                    type="text"
                    value={form.titleAr}
                    onChange={(e) => setForm({ ...form, titleAr: e.target.value })}
                    placeholder="مثال: حقيبة كروشيه يدوية بلون التركواز"
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-navy">وصف المنتج للمشتري</label>
                  <textarea
                    rows={3}
                    value={form.descriptionAr}
                    onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })}
                    placeholder="اشرحي الخامات والمقاس والاستخدام..."
                    className="input-field mt-1"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-navy">الفئة</label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="input-field mt-1"
                    >
                      {Object.entries(CATEGORY_AR).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-navy">المهارة المرتبطة</label>
                    <select
                      value={form.skillId}
                      onChange={(e) => setForm({ ...form, skillId: e.target.value })}
                      className="input-field mt-1"
                    >
                      {skills.map((s) => (
                        <option key={s.id} value={s.id}>{s.titleAr}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-navy">الكمية المتاحة</label>
                    <input
                      type="number"
                      min={1}
                      value={form.stockQty}
                      onChange={(e) => setForm({ ...form, stockQty: Number(e.target.value) })}
                      className="input-field mt-1 tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Materials & Expenses */}
            <div className="card-surface p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-navy">الخامات ومصروفات التصنيع</h2>
                <button type="button" onClick={addMaterial} className="btn-outline text-xs py-1.5 px-3">
                  <Plus className="w-3.5 h-3.5" /> إضافة خامة
                </button>
              </div>
              <div className="space-y-2.5">
                {form.materials.map((m, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={m.name}
                      onChange={(e) => updateMaterial(idx, 'name', e.target.value)}
                      placeholder="اسم الخامة"
                      className="input-field col-span-6 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={m.unitCost}
                      onChange={(e) => updateMaterial(idx, 'unitCost', e.target.value)}
                      placeholder="السعر"
                      className="input-field col-span-3 text-xs tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      value={m.qty}
                      onChange={(e) => updateMaterial(idx, 'qty', e.target.value)}
                      placeholder="الكمية"
                      className="input-field col-span-2 text-xs tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => removeMaterial(idx)}
                      className="col-span-1 p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-borderLight">
                <div>
                  <label className="text-[11px] font-semibold text-muted">ساعات العمل</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={form.laborHours}
                    onChange={(e) => setForm({ ...form, laborHours: e.target.value })}
                    className="input-field mt-1 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-muted">أجر الساعة (ج.م)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.laborRatePerHour}
                    onChange={(e) => setForm({ ...form, laborRatePerHour: e.target.value })}
                    className="input-field mt-1 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-muted">التغليف (ج.م)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.packagingCost}
                    onChange={(e) => setForm({ ...form, packagingCost: e.target.value })}
                    className="input-field mt-1 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-muted">مصاريف إضافية</label>
                  <input
                    type="number"
                    min={0}
                    value={form.additionalCost}
                    onChange={(e) => setForm({ ...form, additionalCost: e.target.value })}
                    className="input-field mt-1 text-xs tabular-nums"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Left 5 Cols: Backend-Verified Cost & Profit Calculator */}
          <div className="lg:col-span-5 card-surface p-6 space-y-5 sticky top-6">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-navy text-lg flex items-center gap-2">
                <Calculator className="w-5 h-5 text-teal-dark" /> حاسبة التكلفة والربح
              </h2>
              <span className="text-[11px] font-semibold bg-cyanSoft text-teal-dark px-2.5 py-1 rounded-lg">
                حساب دقيق بالخادم
              </span>
            </div>

            {preview && (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-muted">
                  <span>تكلفة الخامات</span>
                  <span className="font-semibold text-navy tabular-nums">{formatEgp(preview.rawMaterialCost)}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>قيمة الجهد والوقت</span>
                  <span className="font-semibold text-navy tabular-nums">{formatEgp(preview.laborCost)}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>التغليف والتشطيب</span>
                  <span className="font-semibold text-navy tabular-nums">{formatEgp(preview.packagingCost)}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>مصاريف إضافية</span>
                  <span className="font-semibold text-navy tabular-nums">{formatEgp(preview.additionalCost)}</span>
                </div>
                <div className="flex justify-between font-bold text-navy text-base pt-3 border-t border-borderLight">
                  <span>إجمالي تكلفة الإنتاج</span>
                  <span className="tabular-nums">{formatEgp(preview.totalProductionCost)}</span>
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-snow border border-borderLight p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-navy">سعر البيع المقترح (ج.م)</label>
                {preview && (
                  <span className="text-xs font-bold bg-peach/30 text-navy px-2.5 py-1 rounded-lg tabular-nums">
                    هامش الربح: {preview.profitMarginPct}%
                  </span>
                )}
              </div>
              <input
                type="number"
                min={1}
                value={form.sellingPrice}
                onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                className="input-field text-lg font-bold text-teal-dark tabular-nums"
              />
              {preview && (
                <div className="space-y-2 pt-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted">الربح المتوقع فوق التكلفة:</span>
                    <span className="font-bold text-navy tabular-nums">{formatEgp(preview.expectedProfit)}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-borderLight overflow-hidden flex">
                    <div
                      className="bg-teal h-full"
                      style={{ width: `${preview.studentSharePct}%` }}
                      title="حصة الطالب"
                    />
                    <div
                      className="bg-peach h-full"
                      style={{ width: `${preview.institutionSharePct}%` }}
                      title="حصة المؤسسة"
                    />
                    <div
                      className="bg-navy h-full"
                      style={{ width: `${preview.platformSharePct}%` }}
                      title="رسوم المنصة"
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-muted">
                    <span>حصتك ({preview.studentSharePct}%): <strong className="text-teal-dark">{formatEgp(preview.studentRevenueEstimate)}</strong></span>
                    <span>المؤسسة ({preview.institutionSharePct}%): {formatEgp(preview.institutionRevenueEstimate)}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="btn-primary w-full py-3"
              >
                <Send className="w-4 h-4" />
                <span>{saving ? 'جاري الحفظ...' : 'حفظ وتقديم للاعتماد بالمعرض'}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(false)}
                className="btn-outline w-full py-2.5 text-sm"
              >
                حفظ كمسودة فقط
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
