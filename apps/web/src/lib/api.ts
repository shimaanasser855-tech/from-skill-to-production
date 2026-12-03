export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export const ASSET_BASE_URL =
  process.env.NEXT_PUBLIC_ASSET_URL || 'http://localhost:4000';

export function resolveImageUrl(path?: string | null, fallback = '/images/prod-crochet-bag.jpg'): string {
  if (!path) return fallback;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (path.startsWith('/uploads/')) return `${ASSET_BASE_URL}${path}`;
  return path;
}

export function formatEgp(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  return `${num.toLocaleString('ar-EG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ج.م`;
}

export function formatArDate(dateStr?: string | Date | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('stp_access_token');
}

export function setStoredToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem('stp_access_token', token);
  } else {
    localStorage.removeItem('stp_access_token');
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T = any>(
  endpoint: string,
  options: RequestInit & { skipAuth?: boolean } = {},
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string>),
  };
  if (token && !options.skipAuth) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = 'حدث خطأ أثناء الاتصال بالخادم';
    try {
      const errBody = await res.json();
      message = Array.isArray(errBody.message)
        ? errBody.message.join('، ')
        : errBody.message || message;
    } catch {
      // ignore json parse error
    }
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) return null as T;
  return res.json();
}

export const CATEGORY_AR: Record<string, string> = {
  HANDICRAFTS: 'الأشغال اليدوية',
  CROCHET: 'الكروشيه',
  SEWING: 'الخياطة',
  EMBROIDERY: 'التطريز',
  DRAWING: 'الرسم',
  PAINTING: 'التلوين واللوحات',
  PHOTOGRAPHY: 'التصوير الفوتوغرافي',
  GRAPHIC_DESIGN: 'التصميم الجرافيكي',
  WEB_DEVELOPMENT: 'تطوير المواقع',
  PROGRAMMING: 'البرمجة',
  THREE_D_PRINTING: 'الطباعة ثلاثية الأبعاد',
  PRODUCT_DESIGN: 'تصميم المنتجات',
  MARKETING: 'التسويق الرقمي',
  RECYCLING: 'إعادة التدوير',
  ENTREPRENEURSHIP: 'ريادة الأعمال',
};

export const STAGE_AR: Record<string, string> = {
  PRIMARY: 'الابتدائية',
  PREP_SECONDARY: 'الإعدادية والثانوية',
  UNIVERSITY: 'الجامعية',
};

export const PRODUCT_STATUS_AR: Record<string, { label: string; badge: string }> = {
  DRAFT: { label: 'مسودة', badge: 'bg-slate-100 text-muted border-borderLight' },
  SUBMITTED: { label: 'بانتظار الاعتماد', badge: 'bg-peach/25 text-navy border-peach/40' },
  REVISION_REQUESTED: { label: 'يحتاج تعديل', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  APPROVED: { label: 'معتمد', badge: 'bg-cyanSoft text-navy border-sky' },
  PUBLISHED: { label: 'منشور في المعرض', badge: 'bg-teal/15 text-teal-dark border-teal/30' },
  ARCHIVED: { label: 'مؤرشف', badge: 'bg-slate-100 text-muted border-borderLight' },
};

export const ORDER_STATUS_AR: Record<string, { label: string; badge: string }> = {
  PENDING: { label: 'قيد الانتظار', badge: 'bg-slate-100 text-muted' },
  AWAITING_PAYMENT: { label: 'بانتظار الدفع', badge: 'bg-peach/25 text-navy' },
  PAID: { label: 'مدفوع', badge: 'bg-cyanSoft text-navy' },
  PROCESSING: { label: 'قيد التجهيز', badge: 'bg-sky/30 text-navy' },
  SHIPPED: { label: 'تم الشحن', badge: 'bg-teal/15 text-teal-dark' },
  DELIVERED: { label: 'تم التسليم', badge: 'bg-emerald-50 text-emerald-700' },
  CANCELLED: { label: 'ملغي', badge: 'bg-rose-50 text-rose-700' },
  REFUNDED: { label: 'مسترد', badge: 'bg-slate-100 text-muted' },
};

export function getDashboardRouteForRole(role?: string): string {
  switch (role) {
    case 'STUDENT':
      return '/dashboard/student';
    case 'TRAINER':
      return '/dashboard/trainer';
    case 'INSTITUTION_ADMIN':
      return '/dashboard/institution';
    case 'SUPER_ADMIN':
      return '/dashboard/super-admin';
    case 'CUSTOMER':
      return '/dashboard/customer';
    default:
      return '/auth/login';
  }
}
