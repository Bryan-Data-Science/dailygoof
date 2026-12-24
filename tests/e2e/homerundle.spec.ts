import { play } from './launch.ts';
import { test, expect, type Page } from '@playwright/test';
import { pitches, windup } from '../../src/games/homerundle/simulation.ts';
const day = '2026-06-30';
const lineup = pitches('homerundle:' + day + ':v3');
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
  await play(page, '#start');
  const box = (await page.locator('#park').boundingBox())!;
  const pitch = lineup[0]!;
  await page.clock.fastForward(windup + pitch.flight);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'contact');
  await expect(page.locator('#meter')).toHaveCount(0);
  await expect(page.locator('h1')).toContainText('Homerun Derby');
  const atPlate = await page.locator('#baseball').boundingBox();
  await page.mouse.click(
    box.x + (box.width * pitch.target.x) / 960,
    box.y + (box.height * pitch.target.y) / 600,
  );
  await expect(page.locator('#hr')).toHaveText('1');
  await expect(page.locator('#score')).toHaveText('1,000');
  await page.clock.fastForward(60);
  const swung = await page.locator('#baseball').boundingBox();
  expect(swung!.y).toBeGreaterThan(atPlate!.y);
  await page.clock.fastForward(1940);
  for (const p of lineup.slice(1)) {
    await page.clock.fastForward(windup + p.flight + p.settings.window + 50);
    await page.clock.fastForward(2000);
  }
  await expect(page.locator('#recap li')).toHaveCount(10);
  await expect(page.locator('#final-score')).toHaveText('1,000 pts');
  await page.reload();
  await expect(page.locator('#recap small')).toHaveCount(0);
  await expect(page.locator('#final-hr')).toHaveText('1 / 10');
  await page.goto('/');
  await expect(page.locator('#homerundle [data-status]')).toHaveText('Completed');
  await page.screenshot({ path: info.outputPath('catalog.png') });
});
test('mobile practice is isolated and leaving a live daily forfeits one pitch', async ({
  browser,
}, info) => {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    isMobile: true,
  });
  await visit(page);
  await page.tap('#mode');
  await expect(page.locator('input[type=range]')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('practice.png'), fullPage: true });
  await play(page, '#start', true);
  await page.clock.fastForward(1000);
  await page.tap('#park');
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'feedback');
  await page.tap('#mode');
  await expect(page.locator('#count')).toHaveText('1 / 10');
  await play(page, '#start', true);
  await page.reload();
  await page.clock.fastForward(4000);
  await expect(page.locator('#count')).toHaveText('2 / 10');
  await expect(page.locator('#start')).toHaveText('Resume');
  await page.close();
});
test('a swing before gold reports timing separately from aim', async ({ page }) => {
  await visit(page);
  await play(page, '#start');
  const pitch = lineup[0]!;
  await page.clock.fastForward(windup + pitch.flight - 160);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'flight');
  await page.locator('#park').click({ position: { x: 85, y: 55 } });
  await page.clock.fastForward(200);
  await expect(page.locator('#call span')).toBeVisible();
  await expect(page.locator('#call span')).toHaveText('160 ms early · Off target');
  await page.clock.fastForward(1800);
  await page.clock.fastForward(windup + lineup[1]!.flight - 300);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'flight');
  await page.locator('#park').click();
  await expect(page.locator('#call span')).toContainText('300 ms early');
});
test('the last 40 ms turn gold and fouls replay the pitch', async ({ page }) => {
  await visit(page);
  await play(page, '#start');
  const pitch = lineup[0]!;
  await page.clock.fastForward(windup + pitch.flight - 46);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'flight');
  await page.clock.fastForward(20);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'contact');
  const box = (await page.locator('#park').boundingBox())!;
  await page.clock.fastForward(26);
  await page.mouse.click(
    box.x + (box.width * (pitch.target.x + 49)) / 960,
    box.y + (box.height * pitch.target.y) / 600,
  );
  await expect(page.locator('#call strong')).toContainText('Foul');
  await page.clock.fastForward(2000);
  await expect(page.locator('#count')).toHaveText('1 / 10');
  await page.clock.fastForward(windup + pitch.flight);
  await page.mouse.click(
    box.x + (box.width * pitch.target.x) / 960,
    box.y + (box.height * pitch.target.y) / 600,
  );
  await expect(page.locator('#score')).toHaveText('1,000');
});
