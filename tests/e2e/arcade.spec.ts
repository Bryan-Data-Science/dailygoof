import { play } from './launch.ts';
import { test, expect, type Page } from '@playwright/test';

async function open(page: Page, game: string) {
  const t = Date.parse('2026-06-30T12:00:00Z');
  await page.clock.install({ time: t - 10000 });
  await page.clock.pauseAt(t);
  await page.goto('/games/' + game + '/');
  await expect(page.locator('#round')).toContainText('1 /');
}

test('Fishin reels in the first fish on each cast and remembers the total', async ({
  page,
}, info) => {
  await open(page, 'fishin');
  for (let i = 0; i < 3; i++) {
    if (!i) await play(page);
    await page.clock.fastForward(900);
    await expect(page.locator('#board')).toHaveAttribute('data-phase', 'playing');
    if (!i) await page.screenshot({ path: info.outputPath('cast.png') });
    await page.clock.fastForward(15000);
    await expect(page.locator('#phase')).toHaveText(['+500 pts', '+0 pts', '+0 pts'][i]!);
    await play(page);
  }
  await expect(page.locator('#score')).toContainText('500');
  await page.reload();
  await expect(page.locator('#score')).toContainText('500');
});

test('Swish aims, cancels, flies and persists five baskets', async ({ page }, info) => {
  await open(page, 'swish');
  await play(page);
  await expect(page.locator('h1')).toContainText('Swish');
  for (const [i, power] of [714, 836, 927, 1007, 1002].entries()) {
    await expect(page.locator('#round')).toHaveText('Shot ' + (i + 1) + ' / 5');
    const b = (await page.locator('#field svg').boundingBox())!;
    const move = async (dx: number, dy: number) =>
      page.mouse.move(
        b.x + ((250 + i * 55 + dx) * b.width) / 800,
        b.y + b.height / 2 + ((20 + dy) * b.width) / 800,
      );
    await move(0, 0);
    await page.mouse.down();
    if (i === 0) {
      await move(100, -12);
      await expect(page.locator('#phase')).toContainText('7°');
      await move(20, -130);
      await expect(page.locator('#phase')).toContainText('81°');
      await move(1, 1);
      await page.mouse.up();
      await page.clock.fastForward(12000);
      await expect(page.locator('#board')).toHaveAttribute('data-phase', 'ready');
      await page.reload();
      await expect(page.locator('#round')).toHaveText('Shot 1 / 5');
      await play(page);
      await move(0, 0);
      await page.mouse.down();
    }
    const length = 18 + (power / 1300) * 192,
      angle = (60 * Math.PI) / 180;
    await move(length * Math.cos(angle), -length * Math.sin(angle));
    await page.clock.fastForward(2000);
    await expect(page.locator('#phase')).toContainText('60°');
    await page.mouse.up();
    await page.clock.fastForward(600);
    if (!i) await page.screenshot({ path: info.outputPath('arc.png') });
    await page.clock.fastForward(2500);
    await expect(page.locator('#phase')).toHaveText('+1,000 pts');
    await play(page);
  }
  await expect(page.locator('#score')).toContainText('5,000');
  await page.reload();
  await expect(page.locator('#score')).toContainText('5,000');
});

test('touch steering is speed limited and a touch release launches the basketball', async ({
  browser,
}, info) => {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 375, height: 812 },
  });
  await open(page, 'fishin');
  await page.tap('#mode');
  await play(page, '#action', true);
  await page.clock.fastForward(550);
  await page.locator('#field').tap({ position: { x: 10, y: 140 } });
  await page.clock.fastForward(200);
  const hook = await page.locator('#hook').getAttribute('transform');
  expect(parseFloat(hook!.slice(10))).toBeCloseTo(358, 0);
  await page.screenshot({ path: info.outputPath('steer.png') });
  await page.goto('/games/hoop-shot/');
  await expect(page.locator('#round')).toContainText('1 /');
  await page.tap('#mode');
  await play(page, '#action', true);
  await expect(page).toHaveURL(/games\/swish\/$/);
  await page.locator('#field').tap({ position: { x: 140, y: 55 } });
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'ready');
  const session = await page.context().newCDPSession(page);
  const b = (await page.locator('#field').boundingBox())!;
  const touch = async (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: b.x + x, y: b.y + y }],
    });
  await touch('touchStart', 190, 135);
  await touch('touchMove', 195, 92);
  await expect(page.locator('#phase')).toContainText('83°');
  await touch('touchMove', 220, 114);
  await expect(page.locator('#phase')).toContainText('35°');
  await touch('touchEnd');
  await page.clock.fastForward(3200);
  await expect(page.locator('#shot-call')).toHaveText('SHORT');
  await page.screenshot({ path: info.outputPath('short.png') });
  await page.close();
});
test('Swish keyboard controls adjust, cancel and release without a timer', async ({ page }) => {
  await open(page, 'swish');
  await play(page);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#phase')).toHaveText('55° · 1%');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Space');
  await page.clock.fastForward(9000);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'ready');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await page.clock.fastForward(3300);
  await expect(page.locator('#shot-call')).toHaveText('SHORT');
});
