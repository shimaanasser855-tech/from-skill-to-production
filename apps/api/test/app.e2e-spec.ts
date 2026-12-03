import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import * as cookieParser from 'cookie-parser';
import { AppModule } from '../src/app.module';

describe('From Skill to Production API (e2e)', () => {
  let app: INestApplication;
  let shaimaaToken: string;
  let saraTrainerToken: string;
  let customerToken: string;
  let createdProductId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health verifies database connection', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(res.body.status).toBe('ok');
  });

  it('POST /api/v1/auth/login logs in Shaimaa Nasser and returns personalized dashboard', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'shaimaa@alnoor.edu.eg', password: 'Shaimaa@2026!' })
      .expect(200);

    shaimaaToken = loginRes.body.accessToken;
    expect(loginRes.body.user.arabicName).toBe('شيماء ناصر');
    expect(loginRes.body.user.displayName).toBe('شيماء');

    const dashRes = await request(app.getHttpServer())
      .get('/api/v1/dashboards/student')
      .set('Authorization', `Bearer ${shaimaaToken}`)
      .expect(200);

    expect(dashRes.body.profile.arabicName).toBe('شيماء ناصر');
    expect(dashRes.body.enrollments.length).toBeGreaterThan(0);
  });

  it('Enforces RBAC and cross-tenant isolation', async () => {
    // Student cannot access Super Admin or Institution Admin dashboards
    await request(app.getHttpServer())
      .get('/api/v1/dashboards/super-admin')
      .set('Authorization', `Bearer ${shaimaaToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/dashboards/institution')
      .set('Authorization', `Bearer ${shaimaaToken}`)
      .expect(403);

    // Al-Noor student cannot enroll in Cairo Engineering Faculty workshop
    const wsRes = await request(app.getHttpServer()).get('/api/v1/workshops').expect(200);
    const cairoWs = wsRes.body.find((w: any) => w.slug === '3d-printing-cairo-eng');
    expect(cairoWs).toBeDefined();

    await request(app.getHttpServer())
      .post(`/api/v1/workshops/${cairoWs.id}/enroll`)
      .set('Authorization', `Bearer ${shaimaaToken}`)
      .expect(403);

    // Duplicate enrollment in already enrolled workshop returns 409 Conflict
    const alNoorEnrolledWs = wsRes.body.find((w: any) => w.slug === 'modern-crochet-bags-alnoor');
    await request(app.getHttpServer())
      .post(`/api/v1/workshops/${alNoorEnrolledWs.id}/enroll`)
      .set('Authorization', `Bearer ${shaimaaToken}`)
      .expect(409);
  });

  it('Supports full Production -> Cost Calculation -> Submission -> Trainer Approval -> Marketplace workflow', async () => {
    const skillsRes = await request(app.getHttpServer()).get('/api/v1/skills').expect(200);
    const skillId = skillsRes.body[0].id;

    // 1. Shaimaa creates a draft product
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/production/products')
      .set('Authorization', `Bearer ${shaimaaToken}`)
      .send({
        titleAr: 'اختبار حقيبة كروشيه صيفية',
        descriptionAr: 'حقيبة صيفية خفيفة بخيوط القطن',
        category: 'CROCHET',
        skillId,
        stockQty: 5,
        images: ['/images/prod-crochet-bag.jpg'],
        materials: [{ name: 'خيط قطن', unitCost: '80', qty: '1' }],
        laborHours: '2',
        laborRatePerHour: '25',
        packagingCost: '10',
        additionalCost: '0',
        sellingPrice: '250',
      })
      .expect(201);

    createdProductId = createRes.body.id;
    expect(createRes.body.cost.totalProductionCost).toBe('140');
    expect(createRes.body.cost.expectedProfit).toBe('110');

    // 2. Submit for approval
    await request(app.getHttpServer())
      .post(`/api/v1/production/products/${createdProductId}/submit`)
      .set('Authorization', `Bearer ${shaimaaToken}`)
      .expect(201);

    // 3. Student cannot self-approve
    await request(app.getHttpServer())
      .post(`/api/v1/production/products/${createdProductId}/review`)
      .set('Authorization', `Bearer ${shaimaaToken}`)
      .send({ decision: 'APPROVED', feedbackAr: 'self' })
      .expect(403);

    // 4. Trainer Sara approves and publishes
    const trainerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'sara.trainer@alnoor.edu.eg', password: 'Trainer@2026!' })
      .expect(200);
    saraTrainerToken = trainerLogin.body.accessToken;

    const reviewRes = await request(app.getHttpServer())
      .post(`/api/v1/production/products/${createdProductId}/review`)
      .set('Authorization', `Bearer ${saraTrainerToken}`)
      .send({ decision: 'APPROVED', feedbackAr: 'اعتماد اختباري ممتاز', publishImmediately: true })
      .expect(201);

    expect(reviewRes.body.status).toBe('PUBLISHED');
  });

  it('Verifies Checkout, HMAC Webhook Signature Security, and Sandbox Payment Capture', async () => {
    const custLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'customer@example.com', password: 'Customer@2026!' })
      .expect(200);
    customerToken = custLogin.body.accessToken;

    // Create order
    const orderRes = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        shippingName: 'ندى خالد',
        shippingPhone: '+201556667788',
        shippingCity: 'القاهرة',
        shippingAddress: 'المعادي',
        items: [{ productId: createdProductId, quantity: 1 }],
      })
      .expect(201);

    expect(orderRes.body.status).toBe('AWAITING_PAYMENT');
    expect(orderRes.body.totalAmount).toBe('290'); // 250 + 40 shipping

    // Reject forged webhook without valid HMAC signature
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook/sandbox')
      .set('x-webhook-signature', 'forged_sig')
      .send({ providerRef: orderRes.body.payments[0].providerRef, status: 'CAPTURED' })
      .expect(401);

    // Confirm via sandbox gateway
    const payRes = await request(app.getHttpServer())
      .post('/api/v1/payments/sandbox/confirm')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ orderId: orderRes.body.id, outcome: 'SUCCESS' })
      .expect(201);

    expect(payRes.body.orderStatus).toBe('PAID');
  });

  it('Generates real PDF portfolio for Shaimaa Nasser', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/portfolios/shaimaa-nasser/pdf')
      .expect(200);
    expect(res.headers['content-type']).toContain('application/pdf');
  });
});
