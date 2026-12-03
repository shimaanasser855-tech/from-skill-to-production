'use client';

import React, { useEffect, useState } from 'react';
import { Building2, Plus, ShieldCheck } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { apiFetch, formatArDate, formatEgp } from '@/lib/api';

export default function SuperAdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [finance, setFinance] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [newInst, setNewInst] = useState({
    slug: '',
    nameAr: '',
    nameEn: '',
    type: 'SCHOOL',
    city: 'الإسكندرية',
    plan: 'GROWTH',
  });
  const [msg, setMsg] = useState('');

  const load = () => {
    Promise.all([apiFetch('/dashboards/super-admin'), apiFetch('/finance/platform')])
      .then(([d, f]) => {
        setData(d);
        setFinance(f);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const createInst = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/institutions', { method: 'POST', body: JSON.stringify(newInst) });
      setMsg('تم تفعيل المؤسسة الجديدة واشتراكها بنجاح.');
      setNewInst({ slug: '', nameAr: '', nameEn: '', type: 'SCHOOL', city: 'الإسكندرية', plan: 'GROWTH' });
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <DashboardShell allowedRoles={['SUPER_ADMIN']}>
      <div className="space-y-6">
        <div>
          <span className="text-xs font-bold text-teal-dark bg-cyanSoft px-3 py-1 rounded-full">
            إدارة المنصة المركزية (SaaS)
          </span>
          <h1 className="text-2xl font-bold text-navy mt-1">لوحة السوبر أدمن</h1>
        </div>

        {msg && (
          <div className="rounded-xl bg-cyanSoft border border-sky px-4 py-3 text-sm font-semibold text-navy">
            {msg}
          </div>
        )}

        {loading ? (
          <div className="card-surface h-64 animate-pulse" />
        ) : !data ? (
          <div className="card-surface p-8 text-center">تعذر تحميل بيانات المنصة.</div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card-surface p-5">
                <p className="text-xs text-muted">المؤسسات المشتركة</p>
                <p className="text-2xl font-bold text-navy tabular-nums">{data.institutions.length}</p>
              </div>
              <div className="card-surface p-5">
                <p className="text-xs text-muted">إجمالي المستخدمين</p>
                <p className="text-2xl font-bold text-navy tabular-nums">{data.users.length}</p>
              </div>
              <div className="card-surface p-5">
                <p className="text-xs text-muted">حجم المبيعات (GMV)</p>
                <p className="text-2xl font-bold text-teal-dark tabular-nums">{formatEgp(finance?.grossVolume)}</p>
              </div>
              <div className="card-surface p-5 bg-cyanSoft/50 border-sky">
                <p className="text-xs text-navy font-semibold">عمولات المنصة</p>
                <p className="text-2xl font-bold text-navy tabular-nums">{formatEgp(finance?.platformRevenue)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 card-surface p-6 space-y-4">
                <h2 className="font-bold text-navy text-lg flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-teal-dark" /> المؤسسات والاشتراكات
                </h2>
                <div className="space-y-3">
                  {data.institutions.map((inst: any) => (
                    <div key={inst.id} className="rounded-xl bg-snow border border-borderLight p-4 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-navy text-sm">{inst.nameAr}</p>
                        <p className="text-muted">
                          {inst.city} · المستخدمين: {inst._count.users} · المنتجات: {inst._count.products}
                        </p>
                      </div>
                      <div className="text-left">
                        <span className="bg-cyanSoft text-teal-dark font-bold px-2.5 py-1 rounded-lg">
                          {inst.subscription?.plan || 'GROWTH'}
                        </span>
                        <p className="text-muted mt-1 tabular-nums">{formatEgp(inst.subscription?.monthlyPrice)} / شهر</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={createInst} className="lg:col-span-5 card-surface p-6 space-y-3 h-fit">
                <h2 className="font-bold text-navy text-lg flex items-center gap-2">
                  <Plus className="w-5 h-5 text-teal-dark" /> إضافة مؤسسة تعليمية جديدة
                </h2>
                <input
                  type="text"
                  required
                  placeholder="الاسم بالعربية"
                  value={newInst.nameAr}
                  onChange={(e) => setNewInst({ ...newInst, nameAr: e.target.value })}
                  className="input-field text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="English Name"
                  value={newInst.nameEn}
                  onChange={(e) => setNewInst({ ...newInst, nameEn: e.target.value })}
                  className="input-field text-xs"
                  dir="ltr"
                />
                <input
                  type="text"
                  required
                  placeholder="slug (e.g. alex-stem)"
                  value={newInst.slug}
                  onChange={(e) => setNewInst({ ...newInst, slug: e.target.value })}
                  className="input-field text-xs"
                  dir="ltr"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newInst.type}
                    onChange={(e) => setNewInst({ ...newInst, type: e.target.value })}
                    className="input-field text-xs"
                  >
                    <option value="SCHOOL">مدرسة</option>
                    <option value="UNIVERSITY">جامعة</option>
                    <option value="CENTER">مركز تدريب</option>
                  </select>
                  <select
                    value={newInst.plan}
                    onChange={(e) => setNewInst({ ...newInst, plan: e.target.value })}
                    className="input-field text-xs"
                  >
                    <option value="STARTER">STARTER</option>
                    <option value="GROWTH">GROWTH</option>
                    <option value="ENTERPRISE">ENTERPRISE</option>
                  </select>
                </div>
                <button type="submit" className="btn-primary w-full text-xs py-2.5">إنشاء وتفعيل الاشتراك</button>
              </form>
            </div>

            {/* Audit Logs */}
            <div className="card-surface p-6 space-y-4">
              <h2 className="font-bold text-navy text-lg flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-dark" /> سجل التدقيق الأمني (Audit Logs)
              </h2>
              <div className="space-y-2 text-xs">
                {data.auditLogs.slice(0, 12).map((log: any) => (
                  <div key={log.id} className="rounded-xl bg-snow border border-borderLight px-4 py-2.5 flex flex-wrap justify-between gap-2">
                    <span className="font-bold text-navy">
                      {log.action} · <span className="text-muted font-normal">{log.entityType}</span>
                    </span>
                    <span className="text-muted">
                      {log.actor?.arabicName || log.actorRole} · {formatArDate(log.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
