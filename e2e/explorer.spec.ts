import { expect, test, type Page } from '@playwright/test';

const status = (page: Page) => page.getByTestId('status');
const card = (page: Page, id: string) => page.locator(`[data-hotspot="${id}"]`);
const electronsVisible = (page: Page) => page.evaluate(() => Boolean(window.__rq?.debug.electronsVisible));
const canvas = (page: Page) => page.locator('canvas[data-engine]');
const project = (page: Page, name: RegExp) => page.getByTestId('projects').getByRole('button', { name }).click();

test('Run starts the blink program', async ({ page }) => {
  await page.goto('/?test');
  await expect(status(page)).toHaveText('Program stopped');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(status(page)).toHaveText('Uploading…'); // Run uploads the sketch first, like a real board
  await expect(status(page)).toHaveText('Pin 13 HIGH · LED on', { timeout: 10_000 });
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await expect(status(page)).toHaveText('Program stopped');
});

test('mint is fixed and settings are absent, even with a saved theme', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('rq.theme', 'lab'));
  await page.goto('/?test&theme=lab');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'mint');
  await expect(page.getByRole('navigation', { name: '主导航' }).getByRole('button', { name: '设置', exact: true })).toHaveCount(0);
});

test('circuit view shows circuit labels and hides board-only ones', async ({ page }) => {
  await page.goto('/?test');
  await expect(card(page, 'usb')).toBeVisible();
  await project(page, /Blink an LED/);
  await expect(card(page, 'usb')).toBeHidden();
  await expect(card(page, 'led')).toBeVisible();
});

test('tapping a label explains the part; tapping the bench closes it', async ({ page }) => {
  await page.goto('/?test');
  await card(page, 'usb').click();
  await expect(page.getByTestId('info-sheet')).toContainText('upload your programs');
  const box = (await canvas(page).boundingBox())!; // empty bench near the left edge, below the labels
  await page.mouse.click(box.x + 14, box.y + box.height * 0.62);
  await expect(page.getByTestId('info-sheet')).toBeHidden();
});

test('the board credit links to the Chinese licence information', async ({ page, request }) => {
  await page.goto('/?test');
  const credit = page.getByRole('link', { name: '主板布局基于 Arduino UNO Rev3 设计文件（CC BY-SA 4.0）' });
  await expect(credit).toHaveAttribute('href', '/about.html');
  const about = await request.get('/about.html');
  expect(about.ok()).toBeTruthy();
  expect(await about.text()).toContain('项目来源与许可');
});

test('current shows only in the circuit view while pin 13 is HIGH, even with rapid toggling', async ({ page }) => {
  await page.goto('/?test&hold');
  await page.getByRole('button', { name: 'Current' }).click();
  await project(page, /Meet the board/);
  await page.waitForTimeout(400);
  expect(await electronsVisible(page)).toBe(false);
  await project(page, /Blink an LED/);
  await expect.poll(() => electronsVisible(page)).toBe(true);
  await expect(status(page)).toHaveText('Current: pin 13 → LED → resistor → GND');
  await page.getByRole('button', { name: 'Current' }).click();
  await expect.poll(() => electronsVisible(page)).toBe(false);
});

const loseContext = (page: Page, restoreAfterMs: number | null) =>
  page.evaluate((ms) => {
    const c = document.querySelector('canvas[data-engine]') as HTMLCanvasElement;
    const gl = c.getContext('webgl2')!;
    const ext = gl.getExtension('WEBGL_lose_context')!;
    ext.loseContext();
    if (ms !== null) setTimeout(() => ext.restoreContext(), ms);
  }, restoreAfterMs);

test('a lost 3D context that comes back leaves no error card', async ({ page }) => {
  await page.goto('/?test');
  await expect(canvas(page)).toBeVisible();
  await loseContext(page, 600);
  await expect(page.getByTestId('gl-guard')).toBeVisible(); // "Restoring 3D…" while the context is gone
  await expect(page.getByTestId('gl-guard')).toBeHidden({ timeout: 3000 });
  await expect(page.getByRole('button', { name: 'Tap to reload 3D' })).toHaveCount(0);
  await expect(canvas(page)).toBeVisible();
});

test('a lost 3D context that never returns offers a reload that works', async ({ page }) => {
  await page.goto('/?test');
  await expect(canvas(page)).toBeVisible();
  await loseContext(page, null);
  const reload = page.getByRole('button', { name: 'Tap to reload 3D' });
  await expect(reload).toBeVisible({ timeout: 5000 }); // guard gives up after 3 s; allow for render + polling
  await reload.click();
  await expect(page.getByTestId('gl-guard')).toBeHidden();
  await expect(canvas(page)).toBeVisible();
  const ok = await page.evaluate(() => !(document.querySelector('canvas[data-engine]') as HTMLCanvasElement).getContext('webgl2')!.isContextLost());
  expect(ok).toBe(true);
});

test('the Chinese privacy and terms pages are served', async ({ request }) => {
  for (const [path, title] of [['/privacy.html', '隐私政策'], ['/terms.html', '使用条款']]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(await response.text()).toContain(title);
  }
});
