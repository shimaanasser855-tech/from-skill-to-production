import React from 'react';
import Link from 'next/link';
import { Box, Mail, MapPin, Phone } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-navy text-white mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal/20 border border-sky/30 flex items-center justify-center">
              <Box className="w-5 h-5 text-sky" />
            </div>
            <div>
              <h3 className="font-bold text-lg">من المهارة إلى الإنتاج</h3>
              <p className="text-xs text-sky/80">From Skill to Production</p>
            </div>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            منصة تعليمية إنتاجية متكاملة تحوّل الطلبة من متلقين للمحتوى النظري إلى
            مبدعين ومنتجين يمتلكون حرفة حقيقية ومنتجاً مسعّراً وملف أعمال موثقاً.
          </p>
        </div>

        <div>
          <h4 className="font-semibold text-sky mb-4">استكشف المنصة</h4>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li><Link href="/skills" className="hover:text-white">دليل المهارات العملية</Link></li>
            <li><Link href="/workshops" className="hover:text-white">الورش التدريبية</Link></li>
            <li><Link href="/marketplace" className="hover:text-white">معرض المنتجات الطلابية</Link></li>
            <li><Link href="/exhibitions" className="hover:text-white">المعارض المدرسية والجامعية</Link></li>
            <li><Link href="/portfolio/shaimaa-nasser" className="hover:text-white">نموذج ملف أعمال طالبة</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold text-sky mb-4">للمؤسسات والأفراد</h4>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li><Link href="/auth/login" className="hover:text-white">دخول الطلبة والمدربين</Link></li>
            <li><Link href="/auth/register" className="hover:text-white">تسجيل حساب جديد</Link></li>
            <li><Link href="/#institutions" className="hover:text-white">مزايا المدارس والجامعات</Link></li>
            <li><Link href="/#faq" className="hover:text-white">الأسئلة الشائعة</Link></li>
          </ul>
        </div>

        <div className="space-y-3 text-sm text-slate-300">
          <h4 className="font-semibold text-sky mb-4">تواصل معنا</h4>
          <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-teal" /> القاهرة، جمهورية مصر العربية</p>
          <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-teal" /> hello@skilltoprod.com</p>
          <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-teal" /> 201001112233+</p>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 px-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} منصة من المهارة إلى الإنتاج — جميع الحقوق محفوظة. مهارة جنب الشهادة ودخل جنب الدراسة.
      </div>
    </footer>
  );
}
