import { test, expect, type Page } from '@playwright/test';
import { levels, timeFor } from '../../src/games/measurable/simulation.ts';

const daily = levels('measurable:2026-06-30:v1');
async function open(page: Page) {
  const t = Date.parse('2026-06-30T12:00:00Z');
  await page.clock.install({ time: t - 10000 });
  await page.clock.pauseAt(t);
  await page.goto('/games/measurable/');
  await expect(page.locator('#field')).toBeEnabled();
}
test('mouse capture, keyboard pour, overflow and saved daily results', async ({ page }, info) => {
  await open(page);
  const field = page.locator('#field');
  await expect(page.locator('#phase')).toHaveText('Cylinder');
  await page.screenshot({ path: info.outputPath('ready.png') });
  await field.hover();
  await page.mouse.down();
  const first = daily[0]!;
  await page.clock.fastForward(Math.round(timeFor(first.total / 2, first.total, first.duration)));
  await expect(page.locator('#stream')).toBeVisible();
  await page.mouse.move(10, 10);
  await page.mouse.up();
  await expect(page.locator('#sign')).toHaveText('PERFECT');
  await expect(page.locator('#remaining')).toHaveText('247 mL');
  await expect(page.locator('#poured')).toHaveText('247 mL');
  await expect(page.locator('#stream')).toBeHidden();
  await page.clock.fastForward(5000);
  await expect(page.locator('#total')).toHaveText('1,000');
  await page.click('#action');
  await expect(page.locator('#phase')).toHaveText('Globe');
  await page.keyboard.down('Space');
  await page.clock.fastForward(1000);
  await page.screenshot({ path: info.outputPath('pour.png') });
  await page.keyboard.up('Space');
  await expect(page.locator('#sign')).toHaveText('SHORT');
  await page.click('#action');
  await expect(page.locator('#phase')).toHaveText('Diamond');
  await field.hover();
  await page.mouse.down();
  await page.clock.fastForward(daily[2]!.clock.end + 40);
  await page.mouse.up();
  await expect(page.locator('#sign')).toHaveText('SPILL');
  await page.click('#action');
  await expect(page.locator('#played')).toHaveText('1');
  const score = await page.locator('#score').innerText();
  await page.reload();
  await expect(page.locator('#score')).toHaveText(score);
  await expect(page.locator('#played')).toHaveText('1');
});
test('phone practice supports a held touch, slider and interrupted daily recovery', async ({
  browser,
}, info) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 375, height: 812 },
  });
  await open(page);
  await page.tap('#mode');
  await page.locator('#flow').press('Home');
  await expect(page.locator('#value-flow')).toHaveText('50');
  const session = await page.context().newCDPSession(page);
  const field = (await page.locator('#field').boundingBox())!;
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: field.x + 60, y: field.y + 50 }],
  });
  await page.clock.fastForward(1100);
  await expect(page.locator('#stream')).toBeVisible();
  await page.screenshot({ path: info.outputPath('phone.png') });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('#sign')).toHaveText('SHORT');
  await page.tap('#action');
  await page.tap('#mode');
  await expect(page.locator('#round')).toHaveText('Round 1 / 3');
  await page.locator('#field').focus();
  await page.keyboard.down('Space');
  await page.clock.fastForward(500);
  await page.reload();
  await page.keyboard.up('Space');
  await page.clock.fastForward(6000);
  await expect(page.locator('#round')).toHaveText('Round 2 / 3');
  await expect(page.locator('#total')).toHaveText('0');
  await page.close();
});
