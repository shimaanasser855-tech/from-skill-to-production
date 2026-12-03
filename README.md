# من المهارة إلى الإنتاج (From Skill to Production)

منصة تجارية متكاملة للتعليم العملي والإنتاج الطلابي وريادة الأعمال، تربط بين اكتشاف المهارات، والورش التدريبية، وتصنيع المنتجات، وحساب التكلفة وهوامش الربح، والمعارض الإلكترونية والواقعية، والسوق الإلكتروني، والتقارير المالية وملفات الأعمال (Portfolios).

## Architecture Overview
- **Frontend (`apps/web`)**: Next.js (App Router), React, TypeScript, Tailwind CSS, full RTL Arabic UI (`IBM Plex Sans Arabic` & `Tajawal`).
- **Backend (`apps/api`)**: NestJS modular monolith, TypeScript, Prisma ORM, Decimal.js financial arithmetic, RBAC + multi-tenant isolation, BullMQ/Redis queue support, Sandbox payment provider with HMAC-SHA256 webhook verification.
- **Shared (`packages/shared`)**: Shared domain enums, financial calculation constants, and DTO types.
- **Database**: PostgreSQL with normalized relational schema, tenant isolation (`institutionId`), immutable financial ledger, and audit logs.

## Demo Accounts (Seeded)
| Role | Email | Password | Arabic Name |
|------|-------|----------|-------------|
| Student (Primary Demo) | `shaimaa@alnoor.edu.eg` | `Shaimaa@2026!` | شيماء ناصر |
| Student (University) | `mahmoud@cairo-eng.edu.eg` | `Student@2026!` | محمود علاء |
| Trainer / Teacher | `sara.trainer@alnoor.edu.eg` | `Trainer@2026!` | م. سارة عبد الله |
| Institution Admin | `admin@alnoor.edu.eg` | `InstAdmin@2026!` | د. حازم المنصوري |
| Super Admin | `superadmin@skilltoprod.com` | `SuperAdmin@2026!` | م. طارق الشاذلي |
| Customer | `customer@example.com` | `Customer@2026!` | ندى خالد |

## Quick Start (Local Development)
1. Copy `.env.example` to `.env` (and `apps/api/.env` / `apps/web/.env.local`).
2. Start PostgreSQL (`npm run db:start` or Docker Compose `docker compose up -d postgres redis`).
3. Install dependencies: `npm install`
4. Generate Prisma client, migrate, and seed:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   npm run prisma:seed
   ```
5. Run development servers: `npm run dev`
   - Web App: http://localhost:3000
   - API & Swagger Docs: http://localhost:4000/api/docs

## Documentation
- [Development Progress](./DEVELOPMENT_PROGRESS.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Database Design](./docs/DATABASE_DESIGN.md)
- [API Documentation](./docs/API_DOCUMENTATION.md)
- [Security](./docs/SECURITY.md)
- [Testing](./docs/TESTING.md)
- [Deployment](./docs/DEPLOYMENT.md)
- [Image Licenses](./docs/IMAGE_LICENSES.md)
