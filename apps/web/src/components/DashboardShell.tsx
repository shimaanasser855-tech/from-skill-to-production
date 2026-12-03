'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award,
  BarChart3,
  BookOpen,
  Box,
  Building2,
  CalendarDays,
  CheckSquare,
  FileText,
  Hammer,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from './AuthProvider';
import { resolveImageUrl } from '@/lib/api';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_MENUS: Record<string, { title: string; items: NavItem[] }> = {
  STUDENT: {
    title: 'بوابة الطالب المنتج',
    items: [
      { href: '/dashboard/student', label: 'الرئيسية', icon: LayoutDashboard },
      { href: '/dashboard/student/workshops', label: 'ورشي وتعلّمي', icon: BookOpen },
      { href: '/dashboard/student/production', label: 'مساحة التصنيع والتسعير', icon: Hammer },
      { href: '/dashboard/student/products', label: 'منتجاتي وطلباتي', icon: Package },
      { href: '/dashboard/student/finance', label: 'أرباحي والمحفظة', icon: Wallet },
      { href: '/dashboard/student/portfolio', label: 'ملف الأعمال والشهادات', icon: Award },
    ],
  },
  TRAINER: {
    title: 'لوحة المدرب والمشرف',
    items: [
      { href: '/dashboard/trainer', label: 'الورش والحضور', icon: LayoutDashboard },
      { href: '/dashboard/trainer/approvals', label: 'اعتماد المنتجات', icon: CheckSquare },
      { href: '/workshops', label: 'دليل الورش', icon: BookOpen },
      { href: '/exhibitions', label: 'المعارض', icon: CalendarDays },
    ],
  },
  INSTITUTION_ADMIN: {
    title: 'إدارة المؤسسة التعليمية',
    items: [
      { href: '/dashboard/institution', label: 'نظرة عامة', icon: Building2 },
      { href: '/dashboard/institution/finance', label: 'التقارير المالية والسحوبات', icon: Wallet },
      { href: '/exhibitions', label: 'إدارة المعارض', icon: CalendarDays },
      { href: '/workshops', label: 'الورش والمهارات', icon: BookOpen },
    ],
  },
  SUPER_ADMIN: {
    title: 'إدارة المنصة المركزية',
    items: [
      { href: '/dashboard/super-admin', label: 'تحليلات المنصة والمؤسسات', icon: ShieldCheck },
      { href: '/marketplace', label: 'السوق الإلكتروني', icon: Store },
      { href: '/exhibitions', label: 'المعارض', icon: CalendarDays },
    ],
  },
  CUSTOMER: {
    title: 'حساب المشتري',
    items: [
      { href: '/dashboard/customer', label: 'طلباتي وتتبع الشحن', icon: ShoppingBag },
      { href: '/marketplace', label: 'تصفح معرض المنتجات', icon: Store },
      { href: '/cart', label: 'سلة التسوق', icon: Package },
    ],
  },
};

export function DashboardShell({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: string[];
}) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-snow flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-4 border-teal border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-muted">جاري تحميل بيانات المنصة...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-snow flex items-center justify-center p-4">
        <div className="card-surface p-8 max-w-md w-full text-center space-y-4">
          <h2 className="text-xl font-bold text-navy">يرجى تسجيل الدخول للمتابعة</h2>
          <p className="text-sm text-muted">هذه الصفحة تتطلب حساباً نشطاً في منصة من المهارة إلى الإنتاج.</p>
          <Link href="/auth/login" className="btn-primary w-full">
            تسجيل الدخول
          </Link>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-snow flex items-center justify-center p-4">
        <div className="card-surface p-8 max-w-md w-full text-center space-y-4">
          <ShieldCheck className="w-12 h-12 text-peach mx-auto" />
          <h2 className="text-xl font-bold text-navy">صلاحية غير كافية</h2>
          <p className="text-sm text-muted">حسابك الحالي لا يملك صلاحية الوصول إلى هذه اللوحة.</p>
          <Link href="/" className="btn-outline w-full">
            العودة للصفحة الرئيسية
          </Link>
        </div>
      </div>
    );
  }

  const menu = ROLE_MENUS[user.role] || ROLE_MENUS.STUDENT;

  const handleLogout = async () => {
    await logout();
    router.push('/auth/login');
  };

  return (
    <div className="min-h-screen bg-snow flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-borderLight px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-xl border border-borderLight text-navy"
            aria-label="فتح القائمة الجانبية"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-bold text-navy text-sm">من المهارة إلى الإنتاج</span>
        </div>
        <Link href="/marketplace" className="text-xs font-semibold text-teal-dark bg-cyanSoft px-3 py-1.5 rounded-lg">
          المعرض
        </Link>
      </header>

      {/* Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-navy/30 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 right-0 z-50 h-screen w-72 bg-white border-l border-borderLight flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-navy flex items-center justify-center">
                <Box className="w-5 h-5 text-sky" />
              </div>
              <div>
                <p className="font-bold text-navy text-sm leading-tight">من المهارة إلى الإنتاج</p>
                <p className="text-[11px] text-muted">{menu.title}</p>
              </div>
            </Link>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-muted hover:text-navy"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* User Mini Card */}
          <div className="rounded-2xl bg-cyanSoft/60 border border-sky/50 p-3.5 flex items-center gap-3">
            {user.avatarUrl ? (
              <img
                src={resolveImageUrl(user.avatarUrl)}
                alt={user.arabicName}
                className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-sm"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-navy text-white font-bold flex items-center justify-center shrink-0">
                {user.displayName.slice(0, 1)}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-bold text-navy text-sm truncate">{user.arabicName}</p>
              <p className="text-[11px] text-muted truncate">
                {user.institution?.nameAr || 'حساب منصة مركزي'}
              </p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="space-y-1">
            {menu.items.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? 'bg-navy text-white shadow-sm'
                      : 'text-ink hover:bg-cyanSoft/60 hover:text-navy'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-sky' : 'text-teal-dark'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-borderLight space-y-1">
            <Link
              href="/skills"
              className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium text-muted hover:text-navy hover:bg-snow"
            >
              <Sparkles className="w-4 h-4" />
              <span>تصفح دليل المهارات</span>
            </Link>
            <Link
              href="/marketplace"
              className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium text-muted hover:text-navy hover:bg-snow"
            >
              <Store className="w-4 h-4" />
              <span>زيارة المعرض الإلكتروني</span>
            </Link>
          </div>
        </div>

        <div className="p-4 border-t border-borderLight">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-rose-700 bg-rose-50/70 hover:bg-rose-100 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
