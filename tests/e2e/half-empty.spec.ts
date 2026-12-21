import { play } from './launch.ts';
import { test, expect, type Page } from '@playwright/test';
import { levels, lift, firstDrop, fillHeight } from '../../src/games/half-empty/simulation.ts';

const daily = levels('half-empty:2026-06-30:v4');
async function open(page: Page) {
  const t = Date.parse('2026-06-30T12:00:00Z');
  await page.clock.install({ time: t - 10000 });
  await page.clock.pauseAt(t);
  await page.goto('/games/half-empty/');
  await expect(page.locator('#field')).toBeEnabled();
}
test('mouse capture, keyboard pour, overflow and saved daily results', async ({ page }, info) => {
  await open(page);
  await play(page);
  const field = page.locator('#field');
  await expect(page.locator('#phase')).toHaveText(daily[0]!.cup.shape);
  await page.screenshot({ path: info.outputPath('ready.png') });
  const pitcher = page.locator('#pitcher');
  const rest = await pitcher.getAttribute('transform');
  await expect(page.locator('#target')).toBeHidden();
  await field.hover();
  await page.mouse.down();
  const first = daily[0]!;
  await page.clock.fastForward(lift / 2);
  await expect(pitcher).not.toHaveAttribute('transform', rest!);
  await expect(page.locator('#stream')).toBeHidden();
  await expect(page.locator('#cup-juice')).toHaveAttribute('height', '0');
  const half = Math.round(firstDrop + (first.duration * (1.2 - Math.sqrt(1.04))) / 0.4);
  await page.clock.fastForward(half - lift / 2);
  await expect(page.locator('#stream')).toBeVisible();
  await page.mouse.move(10, 10);
  await page.mouse.up();
  await expect(page.locator('#sign')).toHaveText('PERFECT');
  await expect(page.locator('#poured')).toHaveText('50% full');
  await expect(page.locator('#target')).toBeVisible();
  const height = await page.locator('#cup-juice').getAttribute('height');
  expect(Number(height)).toBeCloseTo(fillHeight(first.cup, first.cup.capacity / 2), 0);
  await expect(page.locator('#stream')).toBeHidden();
  await page.clock.fastForward(5000);
  await expect(page.locator('#cup-juice')).toHaveAttribute('height', height!);
  await expect(page.locator('#total')).toHaveText('1,000');
  await page.screenshot({ path: info.outputPath('perfect.png') });
  await play(page);
  await expect(page.locator('#phase')).toHaveText(daily[1]!.cup.shape);
  await expect(pitcher).toHaveAttribute('transform', rest!);
  await expect(page.locator('#target')).toBeHidden();
  await page.keyboard.down('Space');
  await page.clock.fastForward(1000);
  await page.screenshot({ path: info.outputPath('pour.png') });
  await page.keyboard.up('Space');
  await expect(page.locator('#sign')).toHaveText('SHORT');
  await play(page);
  await expect(page.locator('#phase')).toHaveText(daily[2]!.cup.shape);
  await field.hover();
  await page.mouse.down();
  await page.clock.fastForward(daily[2]!.clock.end + 40);
  await page.mouse.up();
  await expect(page.locator('#sign')).toHaveText('SPILL');
  await play(page);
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
  await play(page, '#action', true);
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
  await play(page, '#action', true);
  await page.tap('#mode');
  await expect(page.locator('#round')).toHaveText('Round 1 / 3');
  await play(page);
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

test('the old game link opens Half Empty and the new daily has its own record', async ({
  page,
}) => {
  await page.goto('/games/measurable/');
  await expect(page).toHaveURL(/\/games\/half-empty\/$/);
  await expect(page.locator('h1')).toContainText('Half Empty');
  await expect(page.locator('#round')).toHaveText('Round 1 / 3');
  await page.locator('.brand').click();
  await expect(page.locator('#half-empty h2')).toHaveText('Half Empty');
});
