import type { Metadata } from 'next';
import { IBM_Plex_Sans_Arabic, Tajawal } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';

const ibmArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-arabic',
});

const tajawal = Tajawal({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700'],
  variable: '--font-tajawal',
});

export const metadata: Metadata = {
  title: 'من المهارة إلى الإنتاج | منصة التعليم والإنتاج الطلابي',
  description:
    'منصة تجارية متكاملة تربط بين اكتشاف المهارات، الورش التدريبية، التصنيع الطلابي، حساب التكاليف، المعارض، والبيع الإلكتروني.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${ibmArabic.variable} ${tajawal.variable}`}>
      <body className="font-sans antialiased bg-snow text-ink min-h-screen flex flex-col">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
