# Deployment & Operations Guide — من المهارة إلى الإنتاج

## 1. Containerized Deployment (Docker Compose)
```bash
cp .env.example .env
# Edit JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, PAYMENT_WEBHOOK_SECRET, and DB credentials
docker compose up -d --build
docker compose exec api npx prisma migrate deploy
docker compose exec api npx ts-node prisma/seed.ts
```

## 2. Production Checklist
- [ ] Set `NODE_ENV=production`, `COOKIE_SECURE=true`, strong 32+ char JWT & webhook secrets.
- [ ] Enable Redis (`REDIS_ENABLED=true`) for BullMQ async notifications and order events.
- [ ] Configure daily automated PostgreSQL backups (`pg_dump` to encrypted S3/object storage) with 30-day retention.
- [ ] Configure reverse proxy (Nginx / Caddy / Cloudflare) with TLS termination and HTTPS redirects.
- [ ] Replace `PAYMENT_MODE=sandbox` with live Paymob credentials (`PAYMOB_API_KEY`, `PAYMOB_HMAC_SECRET`) after merchant approval.
- [ ] Monitor `/api/v1/health` and aggregate NestJS structured logs.
