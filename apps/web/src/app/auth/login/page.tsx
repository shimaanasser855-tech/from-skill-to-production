'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Box, Lock, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { Navbar } from '@/components/Navbar';
import { getDashboardRouteForRole } from '@/lib/api';

const DEMO_ACCOUNTS = [
  {
    label: 'شيماء ناصر (طالبة)',
    role: 'STUDENT',
    email: 'shaimaa@alnoor.edu.eg',
    pass: 'Shaimaa@2026!',
    badge: 'الحساب الرئيسي للعرض',
  },
  {
    label: 'م. سارة عبد الله (مدربة)',
    role: 'TRAINER',
    email: 'sara.trainer@alnoor.edu.eg',
    pass: 'Trainer@2026!',
    badge: 'اعتماد المنتجات والورش',
  },
  {
    label: 'د. حازم المنصوري (إدارة مؤسسة)',
    role: 'INSTITUTION_ADMIN',
    email: 'admin@alnoor.edu.eg',
    pass: 'InstAdmin@2026!',
    badge: 'مدارس النور',
  },
  {
    label: 'م. طارق الشاذلي (سوبر أدمن)',
    role: 'SUPER_ADMIN',
    email: 'superadmin@skilltoprod.com',
    pass: 'SuperAdmin@2026!',
    badge: 'إدارة المنصة',
  },
  {
    label: 'ندى خالد (عميلة)',
    role: 'CUSTOMER',
    email: 'customer@example.com',
    pass: 'Customer@2026!',
    badge: 'التسوق والطلبات',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('shaimaa@alnoor.edu.eg');
  const [password, setPassword] = useState('Shaimaa@2026!');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const performLogin = async (eMail: string, pass: string) => {
    setError('');
    setSubmitting(true);
    try {
      const user = await login(eMail, pass);
      router.push(getDashboardRouteForRole(user.role));
    } catch (err: any) {
      setError(err.message || 'فشل تسجيل الدخول');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(email, password);
  };

  return (
    <div className="min-h-screen bg-snow flex flex-col">
      <Navbar />
      <div className="flex-1 max-w-5xl w-full mx-auto px-4 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <div className="lg:col-span-6 card-surface p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-navy flex items-center justify-center">
              <Box className="w-6 h-6 text-sky" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-navy">تسجيل الدخول</h1>
              <p className="text-sm text-muted">أهلاً بك في منصة من المهارة إلى الإنتاج</p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-navy">البريد الإلكتروني</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute right-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pr-10"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-navy">كلمة المرور</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute right-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pr-10"
                  dir="ltr"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'جاري التحقق...' : 'دخول إلى حسابي'}
            </button>
          </form>

          <p className="text-center text-sm text-muted">
            ليس لديك حساب؟{' '}
            <Link href="/auth/register" className="text-teal-dark font-semibold hover:underline">
              إنشاء حساب جديد
            </Link>
          </p>
        </div>

        {/* Demo Quick Switcher */}
        <div className="lg:col-span-6 card-surface p-6 space-y-4">
          <div className="flex items-center gap-2 text-navy">
            <Sparkles className="w-5 h-5 text-teal-dark" />
            <h2 className="font-bold text-lg">حسابات العرض التجريبي (5 أدوار)</h2>
          </div>
          <p className="text-xs text-muted">
            اضغط على أي حساب لتجربة الصلاحيات الكاملة وقاعدة البيانات الحقيقية مباشرة:
          </p>
          <div className="space-y-2.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                  performLogin(acc.email, acc.pass);
                }}
                className="w-full text-right rounded-2xl border border-borderLight bg-snow hover:bg-cyanSoft/60 hover:border-sky p-3.5 transition-all flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-bold text-navy text-sm">{acc.label}</p>
                  <p className="text-xs text-muted" dir="ltr">
                    {acc.email}
                  </p>
                </div>
                <span className="text-[11px] font-semibold bg-white border border-borderLight text-teal-dark px-2.5 py-1 rounded-lg shrink-0">
                  {acc.badge}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
