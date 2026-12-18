import { test, expect, type Page } from '@playwright/test';
import { pitches, windup } from '../../src/games/homerundle/simulation.ts';
const day = '2026-06-30';
const lineup = pitches('homerundle:' + day + ':v1');
async function visit(page: Page) {
  const time = Date.parse(day + 'T12:00:00Z');
  await page.clock.install({ time: time - 10000 });
  await page.clock.pauseAt(time);
  await page.goto('/games/homerundle/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('#start')).toBeEnabled();
}
test('a centered swing goes deep and ten pitches complete the daily', async ({ page }, info) => {
  await visit(page);
  await page.screenshot({ path: info.outputPath('diamond.png') });
  await page.locator('#start').click();
  const box = (await page.locator('#park').boundingBox())!;
  const pitch = lineup[0]!;
  await page.clock.fastForward(windup + pitch.flight);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'contact');
  await page.mouse.click(
    box.x + (box.width * pitch.target.x) / 960,
    box.y + (box.height * pitch.target.y) / 600,
  );
  await expect(page.locator('#hr')).toHaveText('1');
  await expect(page.locator('#score')).toHaveText('5,000');
  await page.clock.fastForward(2000);
  for (const p of lineup.slice(1)) {
    await page.clock.fastForward(windup + p.flight + 200);
    await page.clock.fastForward(2000);
  }
  await expect(page.locator('#recap li')).toHaveCount(10);
  await expect(page.locator('#final-score')).toHaveText('5,000 pts');
  await page.reload();
  await expect(page.locator('#final-hr')).toHaveText('1 / 10');
  await page.goto('/');
  await expect(page.locator('#homerundle [data-status]')).toHaveText('Completed');
  await page.screenshot({ path: info.outputPath('catalog.png') });
});
test('mobile tuning is isolated and leaving a live daily forfeits one pitch', async ({
  browser,
}, info) => {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    isMobile: true,
  });
  await visit(page);
  await page.tap('#mode');
  await page.locator('#box').press('End');
  await expect(page.locator('#value-box')).toHaveText('125');
  await page.screenshot({ path: info.outputPath('practice.png'), fullPage: true });
  await page.tap('#start');
  await page.clock.fastForward(1000);
  await page.tap('#park');
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'feedback');
  await page.tap('#mode');
  await expect(page.locator('#count')).toHaveText('1 / 10');
  await page.tap('#start');
  await page.reload();
  await page.clock.fastForward(4000);
  await expect(page.locator('#count')).toHaveText('2 / 10');
  await expect(page.locator('#start')).toHaveText('Resume');
  await page.close();
});
