import { play } from './launch.ts';
import { test, expect, type Page } from '@playwright/test';
import {
  levels,
  arrival,
  predict,
  type Level,
} from '../../src/games/christmas-drive-by/simulation.ts';
const route = levels('christmas-drive-by:2026-12-24:v2');
async function open(page: Page) {
  const t = Date.parse('2026-12-24T12:00Z');
  await page.clock.install({ time: t - 10000 });
  await page.clock.pauseAt(t);
  await page.goto('/games/christmas-drive-by/');
  await expect(page.locator('#action')).toBeEnabled();
}
function center(level: Level, i: number) {
  let t = Math.round(arrival(level, level.houses[i]!) - 950);
  while (predict(level, i, t).offset < 0) t += 5;
  return t;
}
test('thirty timed deliveries by mouse and Space persist across reload', async ({ page }, info) => {
  await open(page);
  await page.click('#audio');
  await page.screenshot({ path: info.outputPath('ready.png') });
  for (const [round, level] of route.entries()) {
    if (!round) await play(page);
    const rect = (await page.locator('#field').boundingBox())!;
    let t = 0;
    for (let i = 0; i < 10; i++) {
      const next = center(level, i);
      await page.clock.fastForward(next - t);
      if (i % 2) await page.keyboard.press('Space');
      else await page.mouse.click(rect.x + 10, rect.y + 10);
      await page.clock.fastForward(300);
      t = next + 300;
      if (i === 0) {
        await expect(page.locator('#loaded')).toBeHidden();
        await page.screenshot({ path: info.outputPath('flight-' + round + '.png') });
      }
    }
    await page.clock.fastForward(level.clock.end - t + 40);
    await expect(page.locator('#round-points')).toHaveText('1,000 pts');
    await play(page);
  }
  await expect(page.locator('#score')).toHaveText('3,000');
  await page.reload();
  await expect(page.locator('#score')).toHaveText('3,000');
  await expect(page.locator('#played')).toHaveText('1');
  await page.goto('/');
  await page.screenshot({ path: info.outputPath('home.png'), fullPage: true });
});
test('phone touch, missed delivery feedback and isolated practice settings', async ({
  browser,
}, info) => {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 375, height: 812 },
  });
  await open(page);
  await page.tap('#mode');
  await page.locator('#speed').press('Home');
  await expect(page.locator('#value-speed')).toHaveText('65');
  await page.tap('#mode');
  await play(page, '#action', true);
  await page.clock.fastForward(200);
  await page.tap('#field');
  await page.clock.fastForward(990);
  await expect(page.locator('#delivery-0 .call')).toHaveText('Early');
  await page.tap('#field');
  await page.clock.fastForward(center(route[0]!, 1) - 1190);
  await page.tap('#field');
  await page.clock.fastForward(960);
  await expect(page.locator('#delivery-0 .call')).toBeHidden();
  await expect(page.locator('#delivery-1 .call')).toBeVisible();
  await expect(page.locator('#total')).toHaveText('100');
  await page.screenshot({ path: info.outputPath('phone.png') });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.clock.fastForward(route[0]!.clock.end);
  await expect(page.locator('#recap')).toHaveText('1/10 delivered');
  await page.reload();
  await expect(page.locator('#round')).toHaveText('Level 2 / 3');
  await page.close();
});
