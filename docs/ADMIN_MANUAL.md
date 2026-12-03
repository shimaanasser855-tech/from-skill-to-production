# Administrator Operations Manual — من المهارة إلى الإنتاج

## Multi-Tenant Provisioning
1. Log in as Super Admin (`superadmin@skilltoprod.com`) and open `/dashboard/super-admin`.
2. Use the "إضافة مؤسسة تعليمية جديدة" panel to provision a new school, university, or training center with its subscription tier (`STARTER`, `GROWTH`, `ENTERPRISE`).
3. Create an Institution Admin user assigned to that tenant's `institutionId`.

## Financial Configuration & Payouts
- Institution Admins configure `studentSharePct`, `institutionSharePct`, and `platformFeePct` (must sum to `100.00`) in `/dashboard/institution`.
- Student withdrawal requests appear in `/dashboard/institution/finance` where admins verify payout transfer and mark them `PAID`.
- Every financial credit/debit is permanently recorded in `FinancialLedger` with `transactionRef` and `balanceAfter`.
