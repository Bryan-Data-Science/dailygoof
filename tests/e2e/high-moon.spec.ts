import { play } from './launch.ts';
import { test, expect, type Page } from '@playwright/test';
import { levels, position, pan, type Target } from '../../src/games/high-moon/simulation.ts';

const daily = levels('high-moon:2026-06-10:v5');
async function open(page: Page) {
  const t = Date.parse('2026-06-10T12:00:00Z');
  await page.clock.install({ time: t - 10000 });
  await page.clock.pauseAt(t);
  await page.goto('/games/high-moon/');
  await expect(page.locator('#action')).toBeEnabled();
}
async function aim(page: Page, target: Target, time: number, touch = false) {
  const rect = (await page.locator('#field').boundingBox())!;
  const slot = position(target, time);
  const x = rect.x + (rect.width * (slot.x + pan(time) * slot.scale)) / 800;
  const y = rect.y + (rect.height * (slot.y - 52 * slot.scale)) / 600;
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
test('moon gallery awards wolf hits, penalizes civilians and saves a complete day', async ({
  page,
}, info) => {
  await open(page);
  await page.click('#audio');
  await page.screenshot({ path: info.outputPath('ready.png') });
  await play(page);
  const first = daily[0]!;
  const wolf = first.targets.find(
    (t) => t.kind === 'wolf' && first.targets.some((d) => d.kind !== 'wolf' && d.start > t.start),
  )!;
  const decoy = first.targets.find((t) => t.kind !== 'wolf' && t.start > wolf.start)!;
  await page.clock.fastForward(wolf.start + 300);
  await page.screenshot({ path: info.outputPath('playing.png') });
  for (const k of ['q', 'w', 'a', 's', 'z', 'x']) await page.keyboard.press(k);
  await page.clock.fastForward(20);
  await expect(page.locator('#total')).toHaveText('0');
  await aim(page, wolf, wolf.start + 320);
  await page.clock.fastForward(60);
  await page.screenshot({ path: info.outputPath('hit.png') });
  await expect(page.locator('#total')).toHaveText(String(wolf.value));
  await page.clock.fastForward(decoy.start - wolf.start - 60);
  await aim(page, decoy, decoy.start + 320);
  await page.clock.fastForward(60);
  await expect(page.locator('#total')).toHaveText(String(wolf.value! - 100));
  await expect(page.locator('#award-' + decoy.slot)).toHaveText('−100');
  await page.clock.fastForward(first.clock.end);
  await expect(page.locator('#recap')).toHaveText('1/10 wolves · −100');
  await play(page);
  for (const level of daily.slice(1)) {
    await play(page);
    let t = 0;
    for (const target of level.targets.toSorted((a, b) => a.start + a.end - (b.start + b.end))) {
      if (target.kind !== 'wolf') continue;
      const middle = Math.round((target.start + target.end) / 2);
      const next = Math.max(t + 250, middle);
      await page.clock.fastForward(next - t);
      t = next;
      await aim(page, target, t);
    }
    await page.clock.fastForward(level.clock.end - t + 30);
    await expect(page.locator('#round-points')).toHaveText('1,500 pts');
    await play(page);
  }
  await expect(page.locator('#score')).toHaveText((2900 + wolf.value!).toLocaleString('en-US'));
  await page.reload();
  await expect(page.locator('#score')).toHaveText((2900 + wolf.value!).toLocaleString('en-US'));
  await expect(page.locator('#played')).toHaveText('1');
  await page.goto('/');
  await page.screenshot({ path: info.outputPath('home.png') });
});
test('touch aim, interruption and practice pace', async ({ browser }, info) => {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 375, height: 812 },
  });
  await open(page);
  await page.screenshot({ path: info.outputPath('phone.png') });
  await play(page, '#action', true);
  const wolf = daily[0]!.targets.find((t) => t.kind === 'wolf')!;
  await page.clock.fastForward(wolf.start + 320);
  await aim(page, wolf, wolf.start + 320, true);
  await page.clock.fastForward(80);
  await expect(page.locator('#total')).toHaveText(String(wolf.value));
  await page.reload();
  await page.clock.fastForward(20000);
  await expect(page.locator('#round')).toHaveText('Round 2 / 3');
  await expect(page.locator('#total')).toHaveText('0');
  await page.tap('#mode');
  await page.locator('#pace').press('Home');
  await expect(page.locator('#value-pace')).toHaveText('60');
  await play(page, '#action', true);
  await page.clock.fastForward(2500);
  await page.screenshot({ path: info.outputPath('phone-playing.png') });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.close();
});
