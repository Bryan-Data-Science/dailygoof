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
    await page.click('#action');
    await page.clock.fastForward(900);
    if (!i) await page.screenshot({ path: info.outputPath('cast.png') });
    await page.clock.fastForward(11000);
    await expect(page.locator('#phase')).toHaveText('+100 pts');
    await page.click('#action');
  }
  await expect(page.locator('#score')).toContainText('300');
  await page.reload();
  await expect(page.locator('#score')).toContainText('300');
});

test('Hoop Shot aims, charges, flies and persists five baskets', async ({ page }, info) => {
  await open(page, 'hoop-shot');
  for (const [i, hold] of [723, 863, 859, 926, 1020].entries()) {
    await expect(page.locator('#round')).toHaveText('Shot ' + (i + 1) + ' / 5');
    if (!i) {
      const b = (await page.locator('#field svg').boundingBox())!;
      await page.mouse.move(
        b.x + (251 * b.width) / 800,
        b.y + ((401 - 150 * Math.tan((54 * Math.PI) / 180)) * b.height) / 520,
      );
      await page.mouse.down();
    } else await page.keyboard.down('Space');
    await page.clock.fastForward(hold);
    await expect(page.locator('#phase')).toContainText('54° · ' + Math.round(hold / 13) + '%');
    if (!i) await page.mouse.up();
    else await page.keyboard.up('Space');
    await page.clock.fastForward(600);
    if (!i) await page.screenshot({ path: info.outputPath('arc.png') });
    await page.clock.fastForward(2500);
    await expect(page.locator('#phase')).toHaveText('+1,000 pts');
    await page.click('#action');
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
  await page.tap('#action');
  await page.clock.fastForward(550);
  await page.locator('#field').tap({ position: { x: 10, y: 140 } });
  await page.clock.fastForward(200);
  const hook = await page.locator('#hook').getAttribute('transform');
  expect(parseFloat(hook!.slice(10))).toBeCloseTo(370, 0);
  await page.screenshot({ path: info.outputPath('steer.png') });
  await page.goto('/games/hoop-shot/');
  await expect(page.locator('#round')).toContainText('1 /');
  await page.tap('#mode');
  await page.locator('#field').tap({ position: { x: 140, y: 55 } });
  await page.clock.fastForward(3200);
  await expect(page.locator('#shot-call')).toHaveText('SHORT');
  await page.screenshot({ path: info.outputPath('short.png') });
  await page.close();
});
