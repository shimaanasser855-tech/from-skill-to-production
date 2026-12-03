# Security & Privacy Architecture — من المهارة إلى الإنتاج

## Implemented Controls
1. **Authentication & Password Hashing**:
   - Passwords hashed with `bcryptjs` (10 salt rounds).
   - Dual JWT access/refresh tokens (`15m` / `7d`) stored in `httpOnly`, `SameSite=Lax` cookies; refresh token hashes stored in PostgreSQL and revoked on logout.
2. **Server-Side RBAC & Tenant Isolation**:
   - Global `JwtAuthGuard` and `RolesGuard` enforce authentication and role authorization on every non-`@Public()` endpoint.
   - All tenant-owned queries filter by `user.institutionId` and reject cross-tenant access (`403 Forbidden`), preventing IDOR across institutions.
3. **Financial Integrity & Payment Verification**:
   - All financial math uses `decimal.js` (`ROUND_HALF_UP`) on the server—never trusting client-submitted totals, margins, or payment statuses.
   - Payment webhooks verify HMAC-SHA256 signatures using `crypto.timingSafeEqual` and execute stock decrements + ledger entries inside an atomic Prisma `$transaction`.
4. **Input Validation, Rate Limiting & Headers**:
   - Global `ValidationPipe` (`whitelist: true`, `transform: true`).
   - `Helmet` security headers + `@nestjs/throttler` rate limiting (180 req/min).
   - File upload validation restricting extensions/MIME types (`image/jpeg`, `image/png`, `image/webp`) and max 5MB size.
5. **Minor Privacy & Guardian Consent**:
   - Students in `PRIMARY` or `PREP_SECONDARY` stages record guardian contact and consent status (`GuardianConsentStatus`).
   - Public marketplace cards expose only `displayName` and `institution.nameAr`, never exposing student emails or phone numbers.
6. **Audit Logging**:
   - Sensitive events (`USER_LOGIN`, `USER_REGISTERED`, `WORKSHOP_ENROLLED`, `PRODUCT_CREATED`, `PRODUCT_APPROVED`, `ORDER_CREATED`, `ORDER_STATUS_UPDATED`, `WITHDRAWAL_*`, `INSTITUTION_*`) are persisted to `AuditLog`.
