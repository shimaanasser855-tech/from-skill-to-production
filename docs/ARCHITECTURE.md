# System Architecture — من المهارة إلى الإنتاج

## 1. Architectural Pattern
The platform is engineered as a **Modular Monolith** using **NestJS** for the backend API and **Next.js (App Router)** for the frontend web application, backed by **PostgreSQL**, **Prisma ORM**, and optional **Redis + BullMQ** background queues.

```
┌────────────────────────────────────────────────────────────────┐
│                  Next.js 15 App Router (RTL)                   │
│  Public Landing │ Marketplace │ Dashboards (5 RBAC Roles)      │
└───────────────────────────────┬────────────────────────────────┘
                                │ HTTPS / REST JSON + Cookies
┌───────────────────────────────▼────────────────────────────────┐
│                  NestJS Modular Monolith API                   │
│  Helmet │ Throttler │ CookieParser │ Global ValidationPipe     │
│  ┌─────────────┐ ┌──────────────┐ ┌─────────────────────────┐ │
│  │ Auth & RBAC │ │ Tenant Guard │ │ Financial Decimal Engine│ │
│  └─────────────┘ └──────────────┘ └─────────────────────────┘ │
│  Modules: Users, Institutions, Skills, Workshops, Enrollments, │
│  Attendance, Assignments, Production, Approvals, Marketplace,  │
│  Cart, Orders, Payments, Finance, Exhibitions, Portfolios,     │
│  Certificates, Notifications, Subscriptions, AuditLogs         │
└──────────────┬────────────────────────────────┬────────────────┘
               │                                │
┌──────────────▼──────────────┐  ┌──────────────▼────────────────┐
│   PostgreSQL 16/18 (Prisma) │  │  Redis + BullMQ (Async Jobs)  │
│   Normalized Multi-Tenant   │  │  Webhooks, Emails, PDFs       │
└─────────────────────────────┘  └───────────────────────────────┘
```

## 2. Multi-Tenancy & Isolation
- Every educational institution is modeled as an `Institution` tenant with its own branding, subscription plan, and configurable revenue-sharing ratios (`studentSharePct`, `institutionSharePct`, `platformFeePct`).
- Tenant-owned entities (`StudentProfile`, `TrainerProfile`, `Workshop`, `Enrollment`, `Product`, `ProductApproval`, `OrderItem`, `FinancialLedger`, `Exhibition`, `Certificate`, `Portfolio`, `WithdrawalRequest`, `AuditLog`) carry `institutionId`.
- `TenantGuard` + service-level `where: { institutionId }` scoping ensure an `INSTITUTION_ADMIN`, `TRAINER`, or `STUDENT` can never access or mutate another institution's private records (preventing IDOR).
- `SUPER_ADMIN` operates across tenants with full audit logging; `CUSTOMER` operates across the public marketplace of `PUBLISHED` products.

## 3. Financial Integrity
- All currency, production cost, profit margin, and revenue-split calculations are computed server-side using **`decimal.js`** (`ROUND_HALF_UP`, 2 decimal places) and stored as `DECIMAL(12, 2)` in PostgreSQL.
- Every order payment capture writes immutable double-traceable `FinancialLedger` records (`SALE_REVENUE`, `STUDENT_EARNING`, `INSTITUTION_SHARE`, `PLATFORM_FEE`) inside a Prisma `$transaction`.
