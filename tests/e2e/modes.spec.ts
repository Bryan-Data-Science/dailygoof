import { test, expect, type Page } from '@playwright/test';
import { firstDrop, levels } from '../../src/games/half-empty/simulation.ts';
import { schedule, type Mode } from '../../src/platform/modes.ts';

const day = '2026-06-30';
async function open(page: Page, id: Mode) {
  const t = Date.parse(day + 'T12:00Z');
  await page.clock.install({ time: t - 10000 });
  await page.clock.pauseAt(t);
  await page.goto('/' + id + '/');
  await expect(page.locator('#lineup li')).toHaveCount(id === 'gauntlet' ? 30 : 10);
  await expect(page.locator('.game-rail')).toHaveCount(0);
  return page.frameLocator('iframe');
}
test('Gauntlet clears a perfect pour then stops on the next failed game, independently of daily play', async ({
  page,
}) => {
  test.setTimeout(90000);
  const frame = await open(page, 'gauntlet');
  const list = schedule('gauntlet', day);
  await expect(frame.locator('#half-empty')).toBeVisible();
  await expect(frame.locator('.game-rail')).toBeHidden();
  await frame.locator('#action').click();
  await page.clock.fastForward(1200);
  await frame.locator('#field').hover();
  await page.mouse.down();
  const l = levels(list[0]!.seed)[0]!;
  await page.clock.fastForward(
    Math.round(firstDrop + (l.duration * (1.2 - Math.sqrt(1.04))) / 0.4),
  );
  await page.mouse.up();
  await expect(page.locator('#points')).toHaveText('1,000 pts');
  await expect(page.locator('#position')).toHaveText('1 cleared');
  await frame.getByText('Next game', { exact: true }).click();
  await expect(frame.locator('#wave-jumper')).toBeVisible();
  await page.reload();
  await expect(frame.locator('#wave-jumper')).toBeVisible();
  await frame.locator('#action').click();
  await page.clock.fastForward(1200);
  await page.clock.fastForward(2600);
  await frame.getByText('See results', { exact: true }).click();
  await expect(page.locator('#headline')).toHaveText('1 / 30 cleared');
  await expect(page.locator('#final')).toContainText('Stopped at Wave Jumper');
  await page.reload();
  await expect(page.locator('#headline')).toHaveText('1 / 30 cleared');
  await page.goto('/');
  await expect(page.locator('#half-empty [data-status]')).toHaveText('Not played');
  await expect(page.locator('#gauntlet')).toContainText('1 cleared');
  await page.click('#show-stats');
  await expect(page.locator('#stats-gauntlet .run-best')).toContainText('1 cleared');
});
test('Mega Mashup runs all ten games with three shots and three pitches, persists the total', async ({
  page,
}) => {
  test.setTimeout(180000);
  const frame = await open(page, 'mega-mashup');
  for (const { game, title } of schedule('mega-mashup', day)) {
    await expect(frame.locator('article#' + title.id)).toBeVisible({ timeout: 15000 });
    await frame.locator('.launch-actions button').click();
    await page.clock.fastForward(1200);
    if (title.id === 'homerundle') {
      for (let i = 0; i < 3; i++) {
        await expect(frame.locator('#count')).toHaveText(i + 1 + ' / 3');
        await page.clock.fastForward(4000);
        await page.clock.fastForward(2050);
      }
      continue;
    }
    for (let i = 0; i < game.rounds; i++) {
      if (title.id === 'hoop-shot') {
        await expect(frame.locator('#round')).toHaveText('Shot ' + (i + 1) + ' / 3');
        await frame.locator('#field').focus();
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('Space');
      }
      if (title.id === 'half-empty') await frame.locator('#field').click();
      await page.clock.fastForward(50000);
      await expect(frame.locator('#board')).toHaveAttribute('data-phase', 'reveal');
      await frame.locator('#action').click();
    }
  }
  await expect(page.locator('#position')).toHaveText('10 / 10');
  await expect(page.locator('#final')).toHaveText('All ten games complete!');
  const result = await page.locator('#headline').innerText();
  await page.reload();
  await expect(page.locator('#headline')).toHaveText(result);
  await page.goto('/games/homerundle/');
  await expect(page.locator('#count')).toHaveText('1 / 10');
});
test('all feedback categories open a labeled draft and High Moon stays hidden', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('a[href*="high-moon"]')).toHaveCount(0);
  await page.goto('/games/hypnotize/');
  await page.locator('#feedback-open').click();
  const dialog = page.locator('#feedback-box');
  await expect(dialog.locator('option')).toHaveCount(4);
  await dialog.locator('select').selectOption({ index: 2 });
  await dialog.locator('textarea').fill('A bird & a kite');
  await page.evaluate(() => {
    window.open = (url) => {
      document.body.dataset.url = String(url);
      return null;
    };
  });
  await dialog.locator('.cta').click();
  const draft = new URL((await page.locator('body').getAttribute('data-url'))!);
  expect(draft.searchParams.get('title')).toBe('Hypnotize — Suggest a new game');
  expect(draft.searchParams.get('body')).toBe('A bird & a kite');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});
