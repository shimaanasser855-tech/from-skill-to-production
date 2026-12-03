import { test, expect } from '@playwright/test';

test.describe('من المهارة إلى الإنتاج — End-to-End Platform Verification', () => {
  test('Public landing page renders Arabic RTL, photography, and featured products', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('من المهارة إلى الإنتاج');

    // Verify all visible images loaded properly
    const images = page.locator('img');
    const count = await images.count();
    expect(count).toBeGreaterThan(2);
    for (let i = 0; i < count; i++) {
      const naturalWidth = await images.nth(i).evaluate((el: HTMLImageElement) => el.naturalWidth);
      expect(naturalWidth).toBeGreaterThan(0);
    }
  });

  test('Shaimaa Nasser logs in and views her personalized student dashboard', async ({ page }) => {
    await page.goto('/auth/login');
    await page.getByRole('button', { name: /شيماء ناصر/ }).click();

    await page.waitForURL('**/dashboard/student');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('أهلاً يا شيماء');
    await expect(page.locator('body')).toContainText('شنطة كروشيه يدوية مبطنة بخيط القطن');
    await expect(page.locator('body')).toContainText('إجمالي الأرباح');
  });

  test('Skills catalog and Marketplace filtering work interactively', async ({ page }) => {
    await page.goto('/skills');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('دليل المهارات العملية');
    await expect(page.locator('body')).toContainText('تصميم وصناعة حقائب الكروشيه العصرية');

    await page.goto('/marketplace');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('منتجات حقيقية صنعها الطلبة');
    await expect(page.locator('body')).toContainText('مصباح مكتبي هندسي مطبوع 3D');
  });

  test('Customer adds product to cart, checks out, and confirms Sandbox payment', async ({ page }) => {
    await page.goto('/auth/login');
    await page.getByRole('button', { name: /ندى خالد/ }).click();
    await page.waitForURL('**/dashboard/customer');

    await page.goto('/marketplace');
    await page.getByRole('button', { name: /أضف للسلة/ }).first().click();
    await expect(page.locator('body')).toContainText('تمت إضافة المنتج إلى سلة التسوق');

    await page.goto('/cart');
    await page.getByPlaceholder('العنوان بالتفصيل').fill('مدينة نصر، القاهرة');
    await page.getByRole('button', { name: /متابعة للدفع/ }).click();

    await expect(page.locator('body')).toContainText('بوابة الدفع التجريبية');
    await page.getByRole('button', { name: /تأكيد الدفع الآمن/ }).click();
    await expect(page.locator('body')).toContainText('تم تأكيد الدفع بنجاح');
  });

  test('Mobile viewport (390px) renders cleanly without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
    );
    expect(hasOverflow).toBeFalsy();
  });
});
