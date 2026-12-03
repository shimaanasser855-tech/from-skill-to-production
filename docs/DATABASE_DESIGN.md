# Database Design — من المهارة إلى الإنتاج

## Entity Relationship Summary
The PostgreSQL schema (managed via Prisma in `apps/api/prisma/schema.prisma`) comprises 25 normalized tables with strict foreign keys, composite unique constraints, and performance indexes:

1. **Multi-Tenancy & Access**: `Institution`, `Subscription`, `User`, `StudentProfile`, `TrainerProfile`, `AuditLog`, `Notification`
2. **Education & Skills**: `Skill`, `Workshop`, `Lesson`, `Enrollment`, `Attendance`, `Assignment`, `AssignmentSubmission`
3. **Production & Approvals**: `Product`, `ProductCost`, `ProductApproval`
4. **Marketplace, Orders & Payments**: `CartItem`, `Order`, `OrderItem`, `Payment`, `ProductReview`
5. **Financial Ledger & Withdrawals**: `FinancialLedger`, `WithdrawalRequest`
6. **Exhibitions & Portfolios**: `Exhibition`, `ExhibitionRegistration`, `Certificate`, `Achievement`, `StudentAchievement`, `Portfolio`

## Key Constraints & Integrity Rules
- `Enrollment`: `@@unique([workshopId, studentId])` prevents duplicate workshop enrollment.
- `Attendance`: `@@unique([lessonId, studentId])` prevents duplicate attendance records per session.
- `AssignmentSubmission`: `@@unique([assignmentId, studentId])` enforces one active submission per assignment (updatable before grading).
- `CartItem`: `@@unique([userId, productId])` consolidates cart quantities cleanly.
- `ProductReview`: `@@unique([productId, customerId])` prevents review spam.
- `ExhibitionRegistration`: `@@unique([exhibitionId, studentId, productId])` prevents duplicate product booth registrations.
- `ProductCost`: `1:1` relation to `Product` storing itemized `materialsBreakdown` JSON and exact `DECIMAL(12,2)` totals.
- `FinancialLedger`: Append-only ledger (`transactionRef` unique) recording `CREDIT`/`DEBIT` operations and `balanceAfter`.
