import { play } from './launch.ts';
import { test, expect, type Page } from '@playwright/test';
import { levels, position } from '../../src/games/flydle/simulation.ts';

const route = '/games/flydle/';
const day = '2026-06-30';
test('practice sliders update size, timing and speed, and cutouts reject taps', async ({
  page,
}) => {
  await visit(page);
  await step(page, 'Try practice');
  for (const [key, value] of [
    ['watch', '1'],
    ['wait', '0.5'],
    ['size', '72'],
    ['speed', '180'],
  ] as const) {
    await page.locator('#' + key).evaluate((input: HTMLInputElement, v) => {
      input.value = v;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
  }
  await expect(page.locator('#actual-speed')).toContainText('180 px/s');
  await play(page);
  const field = (await page.locator('#field').boundingBox())!;
  expect((await page.locator('#target').boundingBox())!.width / field.width).toBeCloseTo(0.09, 3);
  await page.clock.fastForward(1100);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'dark');
  await page.clock.fastForward(550);
  const cut = (await page.locator('.cut').first().boundingBox())!;
  await page.mouse.click(
    cut.x + (cut.x > field.x + 1 ? cut.width - 10 : 10),
    cut.y + (cut.y > field.y + 1 ? cut.height - 10 : 10),
  );
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'catch');
  await page.mouse.click(field.x + field.width * 0.53, field.y + field.height * 0.53);
  if (await page.locator('#feedback').isHidden())
    await page.mouse.click(field.x + field.width * 0.47, field.y + field.height * 0.47);
  await expect(page.locator('#action')).toHaveText('Next round');
  await step(page, 'Reset defaults');
  await expect(page.locator('#actual-speed')).toContainText('310 px/s');
  await step(page, 'Next round');
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'track');
});
const challenge = levels('flydle:' + day + ':v4');

async function visit(page: Page, url = route, at = '12:00:00') {
  const time = Date.parse(day + 'T' + at + 'Z');
  await page.clock.install({ time: time - 10000 });
  await page.clock.pauseAt(time);
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
}
async function step(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click();
}
async function snap(page: Page, name: string) {
  await page.screenshot({ path: test.info().outputPath(name + '.png'), animations: 'disabled' });
}
async function catchFly(page: Page, i: number, offset = 0, touch = false) {
  await page.clock.fastForward(6600);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'catch');
  const box = (await page.locator('#field').boundingBox())!;
  const fly = position(challenge[i]!, 6600);
  const x = box.x + ((fly.x - offset) * box.width) / 800;
  const y = box.y + (fly.y * box.height) / 480;
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'reveal');
}
test('three rounds, physical-time clicks, double input, stats and selectable sharing fallback', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await visit(page, '/');
  await expect(page.locator('#flydle [data-status]')).toHaveText('Not played');
  await snap(page, 'home');
  await page.locator('#flydle').getByText('Play now').click();
  await expect(page.locator('#challenge')).toHaveText('#181');
  await snap(page, 'ready');
  for (const [i, offset, result] of [
    [0, 0, 'PERFECT'],
    [1, 46, 'CAUGHT'],
    [2, 110, 'CLOSE'],
  ] as const) {
    if (!i) await play(page);
    await catchFly(page, i, offset);
    await expect(page.locator('#feedback .outcome')).toHaveText(result);
    const value = await page.locator('#feedback').textContent();
    await page.locator('#field').click({ position: { x: 45, y: 45 } });
    expect(await page.locator('#feedback').textContent()).toBe(value);
    await expect(page.locator('#mark')).toBeVisible();
    if (i === 0) {
      await expect(page.locator('#distance')).toHaveText('0.0 px');
      await expect(page.locator('.splat')).toBeVisible();
    }
    if (i === 1) await expect(page.locator('#target .sticks')).toBeVisible();
    const scene = (await page.locator('.scene').boundingBox())!;
    const btn = (await page.locator('#action').boundingBox())!;
    expect(Math.abs(btn.x + btn.width / 2 - (scene.x + scene.width / 2))).toBeLessThan(1);
    expect(Math.abs(btn.y + btn.height / 2 - (scene.y + scene.height / 2))).toBeLessThan(1);
    await expect(page.locator('.launch')).toBeHidden();
    await snap(page, result);
    await step(page, i === 2 ? 'See results' : 'Next round');
  }
  await expect(page.locator('#played')).toHaveText('1');
  await expect(page.locator('#streak')).toHaveText('1');
  const score = await page.locator('#score').innerText();
  await expect(page.locator('#best')).toHaveText(score);
  await snap(page, 'results');
  await step(page, 'Share results');
  await expect(page.locator('#manual')).toHaveValue(
    /Flydle #181\n\n🟪 PERFECT — 0.0 px\n🟨 CAUGHT.*\n⬛ CLOSE/,
  );
  await page.reload();
  await expect(page.locator('#score')).toHaveText(score);
  await expect(page.locator('#action')).toBeHidden();
  await step(page, 'My stats');
  await expect(page.locator('dialog[open] li')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.locator('.brand').click();
  await expect(page.locator('#flydle [data-status]')).toHaveText('Completed');
  await expect(page.getByText('View results')).toBeVisible();
});
test('early mouse input, dark transition, right click, outside click, deadline, reload and sharing APIs', async ({
  page,
}) => {
  await visit(page);
  await play(page);
  await expect(page.locator('.phase-cue')).toHaveText('Watch');
  await page.clock.fastForward(2400);
  await page.locator('#field').click();
  await expect(page.locator('#target')).toBeVisible();
  const bounds = (await page.locator('#field').boundingBox())!;
  const target = (await page.locator('#target').boundingBox())!;
  const expected = position(challenge[0]!, 2400);
  expect(
    Math.abs(((target.x + target.width / 2 - bounds.x) * 800) / bounds.width - expected.x),
  ).toBeLessThan(1);
  expect(
    Math.abs(((target.y + target.height / 2 - bounds.y) * 480) / bounds.height - expected.y),
  ).toBeLessThan(1);
  await snap(page, 'tracking');
  await page.clock.fastForward(599);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'track');
  await page.clock.fastForward(17);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'dark');
  await expect(page.locator('#target')).toBeHidden();
  await expect(page.locator('.phase-cue')).toHaveText('Track');
  await page.clock.fastForward(2900);
  await page.locator('#field').click();
  await page.clock.fastForward(100);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'catch');
  await expect(page.locator('#target')).toBeHidden();
  await expect(page.locator('.phase-cue')).toHaveText('Catch');
  await page.locator('#phase').click();
  await page.locator('#field').click({ button: 'right' });
  await snap(page, 'catch');
  await page.clock.fastForward(5000);
  await expect(page.locator('#feedback .outcome')).toHaveText('MISS');
  await expect(page.locator('#distance')).toHaveText('No attempt');
  await expect(page.locator('#mark')).toBeHidden();
  await expect(page.locator('#points')).toHaveText('+0 pts');
  await page.reload();
  await expect(page.locator('#round')).toHaveText('Round 2 / 3');
  await play(page);
  await page.clock.fastForward(100);
  await page.reload();
  await expect(page.locator('#round')).toHaveText('Round 3 / 3');
  await play(page);
  await page.clock.fastForward(11050);
  await step(page, 'See results');
  await expect(page.locator('#score')).toHaveText('0');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: ({ text }: { text: string }) => (document.body.dataset.shared = text),
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: (text: string) => (document.body.dataset.copied = text) },
    });
  });
  await step(page, 'Share results');
  await expect(page.locator('body')).toHaveAttribute('data-shared', /🟥 MISS — No attempt/);
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await step(page, 'Share results');
  await expect(page.locator('body')).toHaveAttribute('data-copied', /Score: 0 \/ 3,000/);
});
test('UTC rollover while idle and while playing; rounds remain associated with the started day', async ({
  page,
}) => {
  await visit(page, route, '23:59:58');
  await expect(page.locator('#challenge')).toHaveText('#181');
  await expect(page.locator('[data-time]')).toHaveText('00:00:02');
  await page.clock.fastForward(2100);
  await expect(page.locator('#challenge')).toHaveText('#182');
  await page.clock.fastForward(86398000);
  for (let i = 0; i < 3; i++) {
    if (!i) await play(page);
    await page.clock.fastForward(11050);
    await step(page, i === 2 ? 'See results' : 'Next round');
  }
  await expect(page.locator('#challenge')).toHaveText('#182');
  await step(page, 'Play today’s game');
  await expect(page.locator('#challenge')).toHaveText('#183');
  await expect(page.locator('#round')).toHaveText('Round 1 / 3');
});
test('practice never consumes the daily or changes stats; sound preferences persist', async ({
  page,
}) => {
  await visit(page);
  await step(page, 'Sound');
  await step(page, 'Try practice');
  await expect(page.locator('#challenge')).toHaveText('Practice');
  for (let i = 0; i < 3; i++) {
    if (!i) await play(page);
    await page.clock.fastForward(11050);
    await step(page, i === 2 ? 'See results' : 'Next round');
  }
  await expect(page.locator('#share')).toBeHidden();
  await step(page, 'Practice again');
  await step(page, 'Back to daily');
  await expect(page.locator('#round')).toHaveText('Round 1 / 3');
  await page.reload();
  await expect(page.locator('#audio')).toHaveAttribute('aria-pressed', 'true');
  await step(page, 'My stats');
  await expect(page.locator('#stats-flydle [data-key=played]')).toHaveText('0');
});
test('blocked local storage warns but all rounds remain playable', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('blocked');
      },
    }),
  );
  await visit(page);
  await expect(page.locator('#storage-note')).toBeVisible();
  for (let i = 0; i < 3; i++) {
    if (!i) await play(page);
    await page.clock.fastForward(11050);
    await step(page, i === 2 ? 'See results' : 'Next round');
  }
  await expect(page.locator('#played')).toHaveText('1');
});
test.describe('touchscreen', () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  });
  test('phone layout, mapped taps and full game with reduced motion', async ({ page }) => {
    await visit(page, '/');
    await snap(page, 'phone-home');
    await page.locator('#flydle').getByText('Play now').tap();
    await expect(page.locator('#action')).toBeEnabled();
    await snap(page, 'phone-ready');
    for (let i = 0; i < 3; i++) {
      if (!i) await play(page, '#action', true);
      await page.locator('#field').tap();
      await catchFly(page, i, i === 2 ? 240 : 0, true);
      await expect(page.locator('#feedback .outcome')).toHaveText(i === 2 ? 'MISS' : 'PERFECT');
      await expect(page.locator('#distance')).toHaveText(/px/);
      await snap(page, 'phone-reveal-' + i);
      await play(page, '#action', true);
    }
    await expect(page.locator('#results')).toBeVisible();
    await snap(page, 'phone-results');
    for (const width of [320, 360, 430, 740]) {
      await page.setViewportSize({ width, height: 700 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });
});

test('an additional tab waits for a live attempt instead of consuming or replaying it', async ({
  page,
  context,
}) => {
  await visit(page);
  await play(page);
  const other = await context.newPage();
  await other.goto(route);
  await expect(other.locator('#notice')).toContainText('original tab');
  await expect(other.locator('#action')).toBeDisabled();
  await catchFly(page, 0);
  await expect(other.locator('#round')).toHaveText('Round 2 / 3');
  await expect(other.locator('#total')).toHaveText('1,000');
  await expect(other.locator('#action')).toBeEnabled();
});
