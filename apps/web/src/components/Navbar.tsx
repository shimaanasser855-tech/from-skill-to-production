'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Box,
  LayoutDashboard,
  LogOut,
  Menu,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from './AuthProvider';
import { getDashboardRouteForRole, resolveImageUrl } from '@/lib/api';

const navLinks = [
  { href: '/', label: 'الرئيسية' },
  { href: '/skills', label: 'دليل المهارات' },
  { href: '/workshops', label: 'الورش التدريبية' },
  { href: '/marketplace', label: 'معرض المنتجات' },
  { href: '/exhibitions', label: 'المعارض' },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, cartCount, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-borderLight">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-navy flex items-center justify-center text-white shadow-sm">
            <Box className="w-5 h-5 text-sky" />
          </div>
          <div>
            <span className="block text-base font-bold text-navy leading-tight">
              من المهارة إلى الإنتاج
            </span>
            <span className="block text-[11px] text-muted">
              منصة التعليم والإنتاج الطلابي
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-cyanSoft text-navy font-semibold'
                    : 'text-ink hover:bg-snow hover:text-teal-dark'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/cart"
            className="relative p-2.5 rounded-xl border border-borderLight bg-white hover:bg-cyanSoft/50 text-navy transition-colors"
            aria-label="سلة التسوق"
          >
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -left-1.5 min-w-5 h-5 px-1 rounded-full bg-teal text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href={getDashboardRouteForRole(user.role)}
                className="flex items-center gap-2 rounded-xl bg-cyanSoft/80 border border-sky/60 px-3 py-1.5 text-sm font-semibold text-navy hover:bg-cyanSoft"
              >
                {user.avatarUrl ? (
                  <img
                    src={resolveImageUrl(user.avatarUrl)}
                    alt={user.arabicName}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <LayoutDashboard className="w-4 h-4 text-teal-dark" />
                )}
                <span>لوحة {user.displayName}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl border border-borderLight text-muted hover:text-rose-600 hover:bg-rose-50 transition-colors"
                title="تسجيل الخروج"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link href="/auth/login" className="btn-outline text-sm py-2 px-4">
                دخول
              </Link>
              <Link href="/auth/register" className="btn-primary text-sm py-2 px-4">
                ابدأ الآن
              </Link>
            </div>
          )}

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-xl border border-borderLight text-navy"
            aria-label="القائمة"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-borderLight bg-white px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block px-4 py-2.5 rounded-xl text-sm font-medium text-navy hover:bg-cyanSoft/60"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-borderLight flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  href={getDashboardRouteForRole(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary text-sm justify-center"
                >
                  <UserIcon className="w-4 h-4" />
                  <span>لوحة تحكم {user.displayName}</span>
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    handleLogout();
                  }}
                  className="btn-outline text-sm justify-center text-rose-700"
                >
                  تسجيل الخروج
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-outline text-sm justify-center"
                >
                  تسجيل الدخول
                </Link>
                <Link
                  href="/auth/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary text-sm justify-center"
                >
                  إنشاء حساب
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
