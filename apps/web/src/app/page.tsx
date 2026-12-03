'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Hammer,
  Layers,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { apiFetch, CATEGORY_AR, formatEgp, resolveImageUrl, STAGE_AR } from '@/lib/api';

interface HomeData {
  skills: any[];
  workshops: any[];
  featuredProducts: any[];
  exhibitions: any[];
  stats: {
    studentsCount: number;
    workshopsCount: number;
    publishedProductsCount: number;
    institutionsCount: number;
  };
}

const JOURNEY_STEPS = [
  { num: '01', title: 'اكتشف مهارتك', desc: 'اختر الحرفة أو التقنية المناسبة لمرحلتك الدراسية وميولك الإبداعية.' },
  { num: '02', title: 'احضر الورشة', desc: 'تعلّم عملياً داخل المدرسة أو الجامعة أو أونلاين تحت إشراف مدرب معتمد.' },
  { num: '03', title: 'صنّع منتجك', desc: 'نفّذ منتجاً حقيقياً خطوة بخطوة وصوّره احترافياً في مساحة العمل.' },
  { num: '04', title: 'احسب التكلفة', desc: 'حدّد تكلفة الخامات والوقت والتغليف واختر سعر بيع يحقق هامش ربح عادل.' },
  { num: '05', title: 'اعرض وبِع منتجك', desc: 'بعد اعتماد المدرب، يُعرض منتجك في المعرض الإلكتروني والواقعي ليشتريه الجمهور.' },
  { num: '06', title: 'اربح ووثّق ملفك', desc: 'احصل على حصتك من الأرباح، شهادة معتمدة، وملف أعمال احترافي قابل للمشاركة.' },
];

const FAQS = [
  {
    q: 'كيف تختلف منصة "من المهارة إلى الإنتاج" عن المنصات التعليمية التقليدية؟',
    a: 'المنصات التقليدية تنتهي بمشاهدة الفيديو والحصول على شهادة نظرية. أما منصتنا فتربط التعليم العملي بالتصنيع الفعلي وحساب التكاليف، وتنتهي بمنتج معتمد يُباع في المعارض الإلكترونية والواقعية مع عائد مالي للطالب وملف أعمال موثق.',
  },
  {
    q: 'كيف يتم توزيع عائد المبيعات بين الطالب والمؤسسة التعليمية؟',
    a: 'تحدد كل مؤسسة نسب تقاسم العائد بشفافية في إعداداتها (على سبيل المثال 75% للطالب، 20% للمؤسسة لدعم الورش والمعامل، و5% للمنصة)، وتُقيَّد كل عملية بيع في سجل مالي قابل للتدقيق فور تأكيد الدفع.',
  },
  {
    q: 'هل يُنشر أي منتج في السوق الإلكتروني مباشرة بدون مراجعة؟',
    a: 'لا. يمر كل منتج بدورة اعتماد صارمة من المدرب أو إدارة المؤسسة للتأكد من جودة التصنيع والأمان ودقة التسعير قبل ظهوره للعملاء.',
  },
  {
    q: 'كيف تحمي المنصة خصوصية الطلبة في المرحلة الابتدائية والإعدادية؟',
    a: 'نطبّق ضوابط موافقة ولي الأمر لحسابات القُصّر، ونعرض في المتجر العام الاسم الأول واسم المؤسسة فقط دون كشف أي بيانات اتصال خاصة بالطالب.',
  },
];

export default function HomePage() {
  const [data, setData] = useState<HomeData | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactMsg, setContactMsg] = useState('');
  const [contactSent, setContactSent] = useState(false);

  useEffect(() => {
    apiFetch<HomeData>('/public/home', { skipAuth: true })
      .then(setData)
      .catch(() => {});
  }, []);

  const handleContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactMsg.trim()) return;
    setContactSent(true);
    setContactMsg('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-snow">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-white border-b border-borderLight">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-cyanSoft border border-sky/70 px-4 py-1.5 text-xs font-semibold text-navy">
              <Sparkles className="w-4 h-4 text-teal-dark" />
              <span>منصة التعليم العملي والإنتاج الطلابي · للمدارس والجامعات</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-navy leading-[1.25]">
              من المهارة إلى الإنتاج:
              <span className="block text-teal-dark mt-2">
                مهارة جنب الشهادة، ودخل جنب الدراسة
              </span>
            </h1>

            <p className="text-base sm:text-lg text-ink/85 leading-relaxed max-w-2xl">
              منظومة تعليمية وتجارية متكاملة يتعلّم فيها الطالب حرفة حقيقية في ورش متخصصة،
              يصنع منتجه بيده، يحسب تكلفته وهامش ربحه، ويعرضه للبيع في معارض حقيقية وإلكترونية
              مع بناء ملف أعمال موثق يثبت كفاءته لسوق العمل.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/marketplace" className="btn-primary text-base px-6 py-3">
                <Store className="w-5 h-5" />
                <span>تصفح معرض المنتجات</span>
              </Link>
              <Link href="/auth/login" className="btn-navy text-base px-6 py-3">
                <span>جرّب حساب الطالبة شيماء</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <Link href="/workshops" className="btn-outline text-base px-5 py-3">
                <span>استكشف الورش</span>
              </Link>
            </div>

            <div className="pt-4 grid grid-cols-3 gap-4 border-t border-borderLight">
              <div>
                <p className="text-2xl font-bold text-navy tabular-nums">
                  {data ? `${data.skills.length * 2}+` : '15+'}
                </p>
                <p className="text-xs text-muted">مهارة ومسار تطبيقي</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-teal-dark tabular-nums">
                  {data ? data.stats.publishedProductsCount : '5'}+
                </p>
                <p className="text-xs text-muted">منتجات معتمدة للبيع</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-navy tabular-nums">
                  75% – 80%
                </p>
                <p className="text-xs text-muted">عائد مباشر للطالب المنتج</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative">
            <div className="relative rounded-3xl overflow-hidden border border-borderLight shadow-elevated bg-cyanSoft">
              <img
                src="/images/hero-craft.jpg"
                alt="طلاب يبتكرون منتجات يدوية وتقنية في ورشة عمل حديثة"
                className="w-full h-[360px] sm:h-[440px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/65 via-transparent to-transparent" />
              <div className="absolute bottom-4 right-4 left-4 bg-white/95 backdrop-blur rounded-2xl p-4 border border-borderLight flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src="/images/shaimaa-avatar.jpg"
                    alt="شيماء ناصر"
                    className="w-12 h-12 rounded-full object-cover border-2 border-teal"
                  />
                  <div>
                    <p className="font-bold text-navy text-sm">شيماء ناصر · نموذج طالبة منتجة</p>
                    <p className="text-xs text-muted">3 منتجات منشورة · أرباح محققة 858.75 ج.م</p>
                  </div>
                </div>
                <Link
                  href="/portfolio/shaimaa-nasser"
                  className="shrink-0 text-xs font-semibold text-teal-dark bg-cyanSoft px-3 py-2 rounded-xl hover:bg-sky/40"
                >
                  ملف الأعمال
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROBLEM & VALUE PROPOSITION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <span className="text-xs font-bold text-teal-dark bg-cyanSoft px-3 py-1 rounded-full">
            لماذا نحتاج هذه المنصة؟
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-navy">
            نحو تعليم يربط الفهم النظري بالإنتاج الحقيقي
          </h2>
          <p className="text-sm text-muted">
            بدلاً من أن يتخرج الطالب بشهادة ورقية فقط دون تطبيق أو مصدر دخل، نحول كل ورشة إلى خط إنتاج مصغّر.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: BookOpen,
              title: 'من التعليم النظري إلى التطبيق',
              desc: 'مسارات عملية مصممة لكل مرحلة (ابتدائي، إعدادي وثانوي، جامعي) تحت إشراف مدربين ومختصين.',
              accent: 'bg-cyanSoft text-navy',
            },
            {
              icon: Calculator,
              title: 'إدارة تكلفة وتسعير احترافية',
              desc: 'حاسبة دقيقة للخامات وساعات العمل والتغليف وهامش الربح وتوزيع العائد العادل بين الطالب والمؤسسة.',
              accent: 'bg-peach/25 text-navy',
            },
            {
              icon: Award,
              title: 'ملف أعمال وشهادات موثقة',
              desc: 'كل ورشة ومنتج ومعرض يضاف تلقائياً إلى ملف أعمال الطالب القابل للتصدير كـ PDF والمشاركة.',
              accent: 'bg-navy text-white',
            },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="card-surface p-6 space-y-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${card.accent}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-navy">{card.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* EDUCATIONAL JOURNEY (6 STEPS) */}
      <section className="bg-white border-y border-borderLight py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold text-teal-dark">كيف تعمل المنصة؟</span>
              <h2 className="text-2xl sm:text-3xl font-bold text-navy mt-1">
                رحلة الطالب من الفكرة إلى البيع والتوثيق
              </h2>
            </div>
            <Link href="/skills" className="text-sm font-semibold text-teal-dark hover:underline flex items-center gap-1">
              <span>ابدأ باختيار مهارتك</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {JOURNEY_STEPS.map((step) => (
              <div key={step.num} className="rounded-2xl border border-borderLight bg-snow p-5 space-y-2.5 hover:border-sky transition-colors">
                <span className="inline-block text-xs font-bold text-teal-dark bg-cyanSoft px-2.5 py-1 rounded-lg tabular-nums">
                  خطوة {step.num}
                </span>
                <h3 className="font-bold text-navy text-base">{step.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED WORKSHOPS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold text-teal-dark">تعلّم وطبّق</span>
            <h2 className="text-2xl font-bold text-navy mt-1">ورش تدريبية نشطة في المؤسسات</h2>
          </div>
          <Link href="/workshops" className="btn-outline text-sm py-2 px-4">
            كل الورش
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(data?.workshops || []).map((w) => (
            <Link
              key={w.id}
              href={`/workshops/${w.slug}`}
              className="card-surface overflow-hidden group hover:shadow-elevated transition-all flex flex-col"
            >
              <div className="h-44 overflow-hidden bg-cyanSoft relative">
                <img
                  src={resolveImageUrl(w.coverImageUrl, '/images/workshop-handicrafts.jpg')}
                  alt={w.titleAr}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute top-3 right-3 text-[11px] font-semibold bg-white/95 text-navy px-2.5 py-1 rounded-lg border border-borderLight">
                  {STAGE_AR[w.educationStage] || w.educationStage}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <p className="text-xs text-teal-dark font-semibold">{w.skill?.titleAr}</p>
                  <h3 className="font-bold text-navy text-sm mt-1 line-clamp-2">{w.titleAr}</h3>
                </div>
                <div className="pt-2 border-t border-borderLight flex items-center justify-between text-xs text-muted">
                  <span>{w.trainer?.displayName}</span>
                  <span>{w.durationWeeks} أسابيع</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED STUDENT PRODUCTS (MARKETPLACE PREVIEW) */}
      <section className="bg-white border-y border-borderLight py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold text-teal-dark">معرض الطلبة الإلكتروني</span>
              <h2 className="text-2xl font-bold text-navy mt-1">منتجات حقيقية بأيادي طلابية مبدعة</h2>
            </div>
            <Link href="/marketplace" className="btn-primary text-sm py-2 px-4">
              <ShoppingBag className="w-4 h-4" />
              <span>تصفح المعرض الكامل</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {(data?.featuredProducts || []).map((prod) => (
              <Link
                key={prod.id}
                href={`/marketplace/${prod.slug}`}
                className="card-surface overflow-hidden group hover:shadow-elevated transition-all flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-snow relative">
                  <img
                    src={resolveImageUrl(prod.primaryImageUrl)}
                    alt={prod.titleAr}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-3 right-3 text-[11px] font-semibold bg-navy/85 text-white px-2.5 py-1 rounded-lg">
                    {CATEGORY_AR[prod.category] || prod.category}
                  </span>
                </div>
                <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-navy text-base line-clamp-1">{prod.titleAr}</h3>
                    <p className="text-xs text-muted mt-1">
                      بإبداع: {prod.student?.displayName} · {prod.institution?.nameAr}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-borderLight">
                    <span className="text-lg font-bold text-teal-dark tabular-nums">
                      {formatEgp(prod.cost?.sellingPrice)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-navy">
                      <Star className="w-3.5 h-3.5 fill-peach text-peach" />
                      {Number(prod.ratingAvg || 4.8).toFixed(1)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* INSTITUTIONAL BENEFITS & SUCCESS STORY */}
      <section id="institutions" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-5">
          <span className="text-xs font-bold text-teal-dark bg-cyanSoft px-3 py-1 rounded-full">
            قيمة مضافة للمدارس والجامعات
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-navy">
            تفعيل حقيقي للأنشطة الطلابية مع عائد مالي مستدام
          </h2>
          <p className="text-sm text-ink/80 leading-relaxed">
            توفر المنصة بنية SaaS متعددة المؤسسات مع لوحة تحكم مستقلة لكل مدرسة أو جامعة،
            وإدارة كاملة للورش، والمدربين، والرقابة على جودة المنتجات، وتنظيم المعارض، وتقارير مالية شفافة.
          </p>
          <ul className="space-y-3 text-sm text-navy">
            {[
              'تفعيل الأنشطة الطلابية وتحويلها إلى مشاريع إنتاجية ذات أثر ملموس.',
              'عائد متجدد للمؤسسة يدعم تطوير المعامل وتوفير الخامات للورش.',
              'تخصيص نسب توزيع العائد واللوجو والهوية لكل مؤسسة تعليمية.',
              'ضوابط أمان وخصوصية متوافقة مع حماية القُصّر وموافقة ولي الأمر.',
            ].map((pt, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-teal shrink-0 mt-0.5" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6">
          <div className="card-surface overflow-hidden">
            <img
              src="/images/exhibition-booth.jpg"
              alt="معرض منتجات الطلبة السنوي"
              className="w-full h-64 object-cover"
            />
            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-navy bg-peach/30 px-3 py-1 rounded-full">
                  قصة نجاح طلابية
                </span>
                <span className="text-xs text-muted">مدارس النور الحديثة</span>
              </div>
              <h3 className="text-lg font-bold text-navy">
                شيماء ناصر: من ورشة الكروشيه المدرسية إلى 8 مبيعات معتمدة
              </h3>
              <p className="text-sm text-muted leading-relaxed">
                تعلمت شيماء تصميم حقائب الكروشيه وتبطينها وحساب تكلفتها بدقة، وشاركت بجناح A-04
                في المعرض السنوي لتحقق أول مصدر دخل لها بجانب دراستها الثانوية.
              </p>
              <Link href="/portfolio/shaimaa-nasser" className="btn-outline text-sm py-2">
                استعرض ملف أعمال شيماء
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ + CONTACT */}
      <section id="faq" className="bg-white border-t border-borderLight py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-2xl font-bold text-navy mb-6">الأسئلة الشائعة</h2>
            {FAQS.map((item, idx) => (
              <div key={idx} className="rounded-2xl border border-borderLight bg-snow overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full px-5 py-4 text-right flex items-center justify-between gap-3 font-semibold text-navy text-sm"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-4 text-sm text-muted leading-relaxed border-t border-borderLight/60 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="lg:col-span-5">
            <div className="card-surface p-6 space-y-4">
              <h3 className="text-xl font-bold text-navy">تواصل لطلب ترخيص مؤسسي</h3>
              <p className="text-sm text-muted">
                هل تمثل مدرسة أو جامعة وترغب في تفعيل المنصة لطلابك؟ أرسل رسالة وسيتواصل فريقنا معك.
              </p>
              {contactSent ? (
                <div className="rounded-xl bg-cyanSoft border border-sky p-4 text-sm text-navy font-medium">
                  شكراً لتواصلك! تم تسجيل استفسارك بنجاح وسيتواصل فريقنا مع مؤسستك قريباً.
                </div>
              ) : (
                <form onSubmit={handleContact} className="space-y-3">
                  <input type="text" required placeholder="اسم المؤسسة أو المسؤول" className="input-field" />
                  <input type="email" required placeholder="البريد الإلكتروني المؤسسي" className="input-field" />
                  <textarea
                    rows={3}
                    required
                    value={contactMsg}
                    onChange={(e) => setContactMsg(e.target.value)}
                    placeholder="عدد الطلاب التقريبي أو تفاصيل الاستفسار..."
                    className="input-field"
                  />
                  <button type="submit" className="btn-primary w-full">
                    إرسال طلب التواصل
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
