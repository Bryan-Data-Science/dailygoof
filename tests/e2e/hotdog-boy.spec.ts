import { play } from './launch.ts';
import { test, expect, type Page } from '@playwright/test';
import { levels } from '../../src/games/hotdog-boy/simulation.ts';
const date = '2026-06-30';
const daily = levels('hotdog-boy:' + date + ':v4');
async function open(page: Page) {
  const t = Date.parse(date + 'T12:00:00Z');
  await page.clock.install({ time: t - 10000 });
  await page.clock.pauseAt(t);
  await page.goto('/games/hotdog-boy/');
  await expect(page.locator('#action')).toBeEnabled();
}
test('a perfect catch, a partial catch, and a drop persist on the daily', async ({
  page,
}, info) => {
  await open(page);
  await expect(page.getByRole('navigation', { name: 'Other games' }).getByRole('link')).toHaveCount(
    10,
  );
  await page.screenshot({ path: info.outputPath('ready.png') });
  await page.click('#audio');
  for (const [i, l] of daily.entries()) {
    await play(page);
    await page.clock.fastForward(420);
    if (i === 0) await page.screenshot({ path: info.outputPath('squeeze.png') });
    await page.clock.fastForward(500);
    await expect(page.locator('#phase')).toHaveText('Wait…');
    const field = (await page.locator('#field').boundingBox())!;
    const dog = page.locator('#sausage');
    const waiting = (await dog.boundingBox())!;
    expect(waiting.y + waiting.height).toBeLessThan(field.y);
    await page.clock.fastForward(l.entry + 240 - 920);
    const falling = (await dog.boundingBox())!;
    expect(falling.height).toBeGreaterThan(falling.width * 3);
    expect(falling.y + falling.height).toBeGreaterThan(field.y);
    if (!i) await page.screenshot({ path: info.outputPath('falling.png') });
    if (i === 2) await page.clock.fastForward(l.clock.end);
    else {
      await page.clock.fastForward(Math.round(l.center) - l.entry - 240 + (i === 0 ? 0 : 26));
      if (!i) await page.locator('#field').click();
      else await page.keyboard.press('Space');
    }
    await expect(page.locator('#call')).toHaveText(
      ['PERFECT', 'CAUGHT', 'YOU DROPPED YOUR GLIZZY!'][i]!,
    );
    await page.screenshot({ path: info.outputPath('catch-' + i + '.png') });
    await play(page);
  }
  await expect(page.locator('#results')).toBeVisible();
  const score = await page.locator('#score').innerText();
  await page.reload();
  await expect(page.locator('#score')).toHaveText(score);
  await expect(page.locator('#played')).toHaveText('1');
  await page.getByRole('link', { name: 'Homerundle' }).click();
  await expect(page.locator('#start')).toBeEnabled();
});
test('mobile practice uses custom timing without spending a daily attempt', async ({
  browser,
}, info) => {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 375, height: 812 },
  });
  await open(page);
  await page.tap('#mode');
  await page.locator('#variance').press('Home');
  await page.locator('#speed').press('End');
  await expect(page.locator('#actual-speed')).toContainText('2600 px/s');
  await play(page, '#action', true);
  await page.clock.fastForward(910);
  await page.tap('#field');
  await expect(page.locator('#call')).toHaveText('YOU DROPPED YOUR GLIZZY!');
  await page.screenshot({ path: info.outputPath('phone.png') });
  await play(page, '#action', true);
  await page.tap('#mode');
  await expect(page.locator('#round')).toHaveText('Round 1 / 3');
  await play(page, '#action', true);
  await page.reload();
  await page.clock.fastForward(5000);
  await expect(page.locator('#round')).toHaveText('Round 2 / 3');
  await page.close();
});
test('the grip closes on a miss, overhangs droop and a caught hot dog stays put', async ({
  page,
}, info) => {
  await open(page);
  const dog = page.locator('#sausage');
  for (const [i, l] of daily.entries()) {
    await play(page);
    await page.clock.fastForward(Math.round(l.center) - [410, 78, 30][i]!);
    const before = await dog.getAttribute('transform');
    await page.locator('#field').click();
    await page.clock.fastForward(450);
    if (i === 0) {
      await expect(dog).toHaveAttribute('data-motion', 'bounce');
      await expect(page.locator('#left-bun')).toHaveAttribute('transform', 'translate(31 0)');
    } else if (i === 1) {
      await expect(page.locator('#call')).toHaveText('SAVED');
      await expect(dog).toHaveAttribute('data-motion', 'droop');
      await expect(page.locator('#bent')).toBeVisible();
      expect(await page.locator('#bend-face').getAttribute('transform')).toContain('rotate(');
    } else {
      await expect(page.locator('#call')).toHaveText('CAUGHT');
      expect(await dog.getAttribute('transform')).toBe(before);
    }
    await page.screenshot({ path: info.outputPath('catch-' + i + '.png') });
    if (i < 2) await play(page);
  }
});

test('a low edge catch stays straight at the release point', async ({ page }, info) => {
  await open(page);
  await play(page);
  await page.clock.fastForward(Math.round(daily[0]!.center) + 91);
  const dog = page.locator('#sausage');
  const where = await dog.getAttribute('transform');
  await page.locator('#field').click();
  await page.clock.fastForward(550);
  await expect(page.locator('#call')).toHaveText('SAVED');
  await expect(page.locator('#bent')).toBeHidden();
  expect(await dog.getAttribute('transform')).toBe(where);
  await page.screenshot({ path: info.outputPath('low.png') });
});
