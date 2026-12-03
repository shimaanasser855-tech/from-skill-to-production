'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldAlert, UserPlus } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { Navbar } from '@/components/Navbar';
import { getDashboardRouteForRole } from '@/lib/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    arabicName: '',
    englishName: '',
    email: '',
    password: '',
    role: 'STUDENT',
    institutionSlug: 'alnoor-academy',
    educationStage: 'PREP_SECONDARY',
    gradeOrFaculty: '',
    phone: '',
    guardianName: '',
    guardianPhone: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const needsGuardian =
    form.role === 'STUDENT' &&
    (form.educationStage === 'PRIMARY' || form.educationStage === 'PREP_SECONDARY');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await register(form);
      router.push(getDashboardRouteForRole(user.role));
    } catch (err: any) {
      setError(err.message || 'تعذر إنشاء الحساب');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-snow flex flex-col">
      <Navbar />
      <div className="flex-1 max-w-2xl w-full mx-auto px-4 py-10">
        <div className="card-surface p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-cyanSoft flex items-center justify-center text-teal-dark">
              <UserPlus className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-navy">إنشاء حساب جديد</h1>
              <p className="text-sm text-muted">انضم كطالب منتج أو مدرب أو متسوق في المعرض</p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-semibold text-navy">الاسم الكامل بالعربية</label>
                <input
                  type="text"
                  required
                  value={form.arabicName}
                  onChange={(e) => setForm({ ...form, arabicName: e.target.value })}
                  placeholder="مثال: سلمى أحمد"
                  className="input-field"
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-semibold text-navy">الاسم بالإنجليزية</label>
                <input
                  type="text"
                  value={form.englishName}
                  onChange={(e) => setForm({ ...form, englishName: e.target.value })}
                  placeholder="Salma Ahmed"
                  className="input-field"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-semibold text-navy">البريد الإلكتروني</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input-field"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-semibold text-navy">كلمة المرور (8 أحرف فأكثر)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="input-field"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-semibold text-navy">نوع الحساب</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="input-field"
                >
                  <option value="STUDENT">طالب منتج</option>
                  <option value="CUSTOMER">مشتري في المعرض</option>
                  <option value="TRAINER">مدرب / معلم</option>
                </select>
              </div>
              {form.role !== 'CUSTOMER' && (
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-navy">المؤسسة التعليمية</label>
                  <select
                    value={form.institutionSlug}
                    onChange={(e) => setForm({ ...form, institutionSlug: e.target.value })}
                    className="input-field"
                  >
                    <option value="alnoor-academy">مدارس ومجمع النور التعليمي الحديث</option>
                    <option value="cairo-creative-hub">مركز الإبداع الهندسي — جامعة القاهرة</option>
                  </select>
                </div>
              )}
            </div>

            {form.role === 'STUDENT' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-navy">المرحلة التعليمية</label>
                  <select
                    value={form.educationStage}
                    onChange={(e) => setForm({ ...form, educationStage: e.target.value })}
                    className="input-field"
                  >
                    <option value="PRIMARY">المرحلة الابتدائية</option>
                    <option value="PREP_SECONDARY">الإعدادية والثانوية</option>
                    <option value="UNIVERSITY">المرحلة الجامعية</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-navy">الصف / الكلية</label>
                  <input
                    type="text"
                    value={form.gradeOrFaculty}
                    onChange={(e) => setForm({ ...form, gradeOrFaculty: e.target.value })}
                    placeholder="مثال: الصف الثاني الثانوي"
                    className="input-field"
                  />
                </div>
              </div>
            )}

            {needsGuardian && (
              <div className="rounded-2xl bg-cyanSoft/60 border border-sky p-4 space-y-3">
                <div className="flex items-center gap-2 text-navy font-semibold text-sm">
                  <ShieldAlert className="w-4 h-4 text-teal-dark" />
                  <span>بيانات موافقة ولي الأمر (لحماية الطلبة دون سن الجامعة)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={form.guardianName}
                    onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                    placeholder="اسم ولي الأمر"
                    className="input-field"
                  />
                  <input
                    type="text"
                    required
                    value={form.guardianPhone}
                    onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
                    placeholder="هاتف ولي الأمر"
                    className="input-field"
                    dir="ltr"
                  />
                </div>
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب والمتابعة'}
            </button>
          </form>

          <p className="text-center text-sm text-muted">
            لديك حساب بالفعل؟{' '}
            <Link href="/auth/login" className="text-teal-dark font-semibold hover:underline">
              تسجيل الدخول
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
