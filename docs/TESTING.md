# Testing Strategy & Verification — من المهارة إلى الإنتاج

## Test Suites
1. **Backend Unit Tests (`apps/api/src/common/finance-math.spec.ts`)**:
   - Validates `calculateProductCostAndProfit` and `splitRevenueLine` Decimal arithmetic, negative input rejection, 100% revenue split check, and penny-exact rounding.
   - Command: `npm run test --workspace=apps/api`
2. **Backend Integration / API E2E Tests (`apps/api/test/app.e2e-spec.ts`)**:
   - Runs against real PostgreSQL (`skill_to_production`).
   - Tests health check, Shaimaa Nasser login & personalized dashboard, RBAC (`403`), cross-tenant workshop enrollment blocking (`403`), duplicate enrollment prevention (`409`), full product creation -> submission -> trainer approval -> publish flow, checkout -> forged webhook rejection (`401`) -> HMAC sandbox payment capture (`PAID`), and PDF portfolio export (`application/pdf`).
   - Command: `npm run test:e2e --workspace=apps/api`
3. **Frontend Browser E2E Tests (`apps/web/e2e/platform.spec.ts`)**:
   - Runs with Playwright + Chrome against live Next.js (`:3000`) and NestJS (`:4000`).
   - Tests RTL Arabic rendering, image loading (`naturalWidth > 0`), Shaimaa's personalized dashboard (`"أهلاً يا شيماء"`), skills & marketplace pages, full cart & sandbox checkout flow, and mobile responsiveness (`390x844`, zero horizontal overflow).
   - Command: `npm run test:e2e --workspace=apps/web`
