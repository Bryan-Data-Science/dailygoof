import { test, expect, type Page } from '@playwright/test';
import { play } from './launch.ts';
import * as cats from '../../src/games/cat-burglar/simulation.ts';
import * as waves from '../../src/games/wave-jumper/simulation.ts';
import * as watch from '../../src/games/hypnotize/simulation.ts';

async function open(page: Page, id: string) {
  const t = Date.parse('2026-06-30T12:00:00Z');
  await page.clock.install({ time: t - 10000 });
  await page.clock.pauseAt(t);
  await page.goto('/games/' + id + '/');
  await expect(page.locator('.launch-menu')).toBeVisible();
  return id + ':2026-06-30:v' + (id === 'hypnotize' ? 3 : 2);
}
test('start choices, practice defaults and a negative Cat Burglar score survive the right transitions', async ({
  page,
}) => {
  const seed = await open(page, 'cat-burglar');
  await page.getByText('Instructions', { exact: true }).click();
  await expect(page.locator('dialog[open]')).toContainText('Lead your target');
  await page.keyboard.press('Escape');
  await page.locator('.launch-tools button').nth(1).click();
  await expect(page.locator('input[type=range]')).toHaveCount(0);
  await page.locator('.launch-tools button').nth(1).click();
  await page.click('#action');
  await expect(page.locator('.briefing')).toContainText('Bag a cat');
  await page.clock.fastForward(700);
  await page.reload();
  await expect(page.locator('#round')).toHaveText('Level 1 / 3');
  for (const [i, l] of cats.levels(seed).entries()) {
    if (!i) await play(page);
    if (i) {
      const target = l.walkers.find((w) => w.person && w.crossing > l.fall)!;
      await page.clock.fastForward(Math.round(target.crossing - l.fall));
      await page.click('.drop-key');
    }
    await page.clock.fastForward(l.clock.end);
    await expect(page.locator('.tap-call')).toHaveText(i ? 'OOPS!' : 'MISS');
    await play(page);
  }
  await page.reload();
  await expect(page.locator('#score')).toHaveText('-2,000');
});
test('Wave Jumper keyboard jumps can clear all three levels', async ({ page }) => {
  const seed = await open(page, 'wave-jumper');
  await play(page);
  for (const l of waves.levels(seed)) {
    let prev = 0;
    for (const at of l.arrivals) {
      await page.clock.fastForward(at - 360 - prev);
      await page.keyboard.press('Space');
      prev = at - 360;
    }
    await page.clock.fastForward(10020 - prev);
    await expect(page.locator('.tap-call')).toHaveText('CLEAR!');
    await play(page);
  }
  await expect(page.locator('#score')).toHaveText('3,000');
});
test('Hypnotize counts taps in both directions and stops on a missed crossing', async ({
  browser,
}) => {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 375, height: 812 },
  });
  const seed = await open(page, 'hypnotize');
  const l = watch.levels(seed)[0]!;
  const b = (await page.locator('#action').boundingBox())!;
  expect(b.x + b.width / 2).toBeCloseTo(187.5, 0);
  await play(page, '#action', true);
  await page.clock.fastForward(Math.round(l.first));
  await page.tap('#field');
  await page.clock.fastForward(Math.round(l.crossings[1]!) - Math.round(l.first));
  await page.tap('#field');
  await page.clock.fastForward(40);
  await expect(page.locator('#phase')).toHaveText('2 / 100');
  await page.clock.fastForward(l.interval + 200);
  await expect(page.locator('#phase')).toHaveText('+20 pts');
  await play(page);
  await expect(page.locator('#score')).toHaveText('20');
  await page.close();
});

test('all ten menus stack four centered buttons inside the smallest phone field', async ({
  browser,
}) => {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 320, height: 650 },
  });
  for (const game of [
    'cat-burglar',
    'wave-jumper',
    'hypnotize',
    'half-empty',
    'swish',
    'homerundle',
    'hotdog-boy',
    'flydle',
    'christmas-drive-by',
    'fishin',
  ]) {
    await page.goto('/games/' + game + '/');
    await expect(page.locator('.launch-menu')).toBeVisible();
    const box = (await page.locator('.launch').boundingBox())!;
    const controls = await page.locator('.launch-menu button').all();
    expect(controls).toHaveLength(4);
    let bottom = box.y;
    for (const control of controls) {
      const b = (await control.boundingBox())!;
      expect(b.x + b.width / 2, game).toBeCloseTo(box.x + box.width / 2, 0);
      expect(b.y, game).toBeGreaterThanOrEqual(bottom);
      bottom = b.y + b.height;
    }
    expect(bottom, game).toBeLessThanOrEqual(box.y + box.height);
  }
  await page.close();
});
test('cat and pedestrian catches close fully and the loaded bag moves', async ({ page }) => {
  const seed = await open(page, 'cat-burglar');
  for (const [index, level] of cats.levels(seed).slice(0, 2).entries()) {
    await play(page);
    const walker = level.walkers.findIndex((w) => w.person === !!index && w.crossing > level.fall);
    expect(walker).toBeGreaterThanOrEqual(0);
    await page.clock.fastForward(Math.round(level.walkers[walker]!.crossing - level.fall));
    await page.click('.drop-key');
    await page.clock.fastForward(level.fall + 90);
    await expect(page.locator('#street > g').nth(walker)).toBeHidden();
    await expect(page.locator('#loaded-bag')).toBeVisible();
    const fabric = page.locator('#fabric');
    const shape = await fabric.getAttribute('d');
    await page.clock.fastForward(110);
    expect(await fabric.getAttribute('d')).not.toBe(shape);
    await page.clock.fastForward(700);
    await expect(page.locator('.tap-call')).toHaveText(index ? 'OOPS!' : 'CAUGHT');
  }
});
