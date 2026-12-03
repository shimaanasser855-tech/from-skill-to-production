# API Documentation — من المهارة إلى الإنتاج

Base URL: `/api/v1` · Interactive Swagger Docs: `http://localhost:4000/api/docs`

## Authentication & Profile
- `POST /auth/register` — Register Student, Customer, or Trainer (enforces guardian fields for primary/prep-secondary students).
- `POST /auth/login` — Authenticate with email/password, sets httpOnly cookies & returns JWT `accessToken` + `user`.
- `POST /auth/refresh` — Rotate access/refresh tokens.
- `POST /auth/logout` — Clear cookies and revoke stored refresh token hash.
- `GET /auth/me` — Retrieve authenticated user, institution, and profile.
- `PATCH /auth/profile` — Update user profile & portfolio visibility.

## Skills & Workshops
- `GET /skills` — Filter skills by `search`, `category`, `stage`, `level`.
- `GET /skills/:slug` — Detailed skill objectives, required materials, associated workshops, and sample products.
- `GET /workshops` — List workshops with `search`, `stage`, `mode`, `skillId`, `mine`.
- `GET /workshops/:id` — Workshop lessons, assignments, trainer info, and enrollment status.
- `POST /workshops/:id/enroll` — Enroll authenticated student (prevents duplicates `409`, enforces tenant & capacity).
- `POST /workshops/:id/attendance` — Trainer/Admin attendance recording & automatic progress calculation.
- `POST /workshops/:id/assignments/:assignmentId/submit` — Student assignment submission.
- `POST /workshops/submissions/:submissionId/grade` — Trainer grading & certificate issuance.

## Production Workspace & Approvals
- `POST /production/cost-preview` — Backend Decimal.js cost, profit margin, and revenue-split calculation.
- `POST /production/upload-image` — Multipart image upload (JPG/PNG/WebP, max 5MB).
- `GET /production/products` — List products scoped by role/tenant.
- `POST /production/products` — Create draft product with itemized cost breakdown.
- `POST /production/products/:id/submit` — Submit draft/revision product for trainer approval.
- `POST /production/products/:id/review` — Trainer/Admin approve (`APPROVED`/`PUBLISHED`) or request revision.

## Marketplace, Orders, Payments & Finance
- `GET /marketplace/products` — Public catalog of `PUBLISHED` products with seller privacy protection.
- `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:productId` — Shopping cart management.
- `POST /orders` — Create order (`AWAITING_PAYMENT`) and initiate Sandbox Payment.
- `POST /payments/sandbox/confirm` — Server-side Sandbox gateway simulator generating HMAC-SHA256 webhook.
- `POST /payments/webhook/sandbox` — Verifies `x-webhook-signature` via `crypto.timingSafeEqual`, decrements stock, and writes immutable `FinancialLedger` entries.
- `GET /finance/student`, `GET /finance/institution`, `GET /finance/platform` — Financial summaries & ledgers.
- `POST /finance/withdrawals`, `PATCH /finance/withdrawals/:id` — Student withdrawal requests & admin payout confirmation.

## Exhibitions, Portfolios & Dashboards
- `GET /exhibitions`, `POST /exhibitions`, `POST /exhibitions/:id/register`
- `GET /portfolios/:slug`, `GET /portfolios/:slug/pdf`, `PATCH /portfolios/me`, `GET /certificates/verify/:code`
- `GET /public/home`, `GET /dashboards/student`, `GET /dashboards/trainer`, `GET /dashboards/institution`, `GET /dashboards/super-admin`
