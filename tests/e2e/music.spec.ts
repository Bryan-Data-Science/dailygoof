import { play } from './launch.ts';
import { test, expect } from '@playwright/test';

test('music follows the sound preference through menus, reveals and game changes', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const { play, pause } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = function () {
      const playing = play.call(this);
      void playing
        .then(() => {
          if (this.loop) document.documentElement.dataset.track = this.src;
        })
        .catch(() => {});
      return playing;
    };
    HTMLMediaElement.prototype.pause = function () {
      if (this.loop) document.documentElement.dataset.track = 'paused';
      pause.call(this);
    };
    const { start, stop } = AudioBufferSourceNode.prototype;
    const active = new Set<AudioBufferSourceNode>();
    function report() {
      document.documentElement.dataset.loops = [...active]
        .map((node) => node.buffer!.duration)
        .join(',');
    }
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args);
      if (this.loop) active.add(this);
      report();
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      stop.apply(this, args);
      active.delete(this);
      report();
    };
  });
  const time = Date.parse('2026-06-30T12:00:00Z');
  await page.clock.install({ time: time - 10000 });
  await page.clock.pauseAt(time);
  const root = page.locator('html');
  await page.goto('/games/hotdog-boy/');
  await expect(page.locator('#action')).toBeEnabled();
  await expect(root).not.toHaveAttribute('data-track');
  await page.click('#audio');
  await expect(root).toHaveAttribute('data-track', /hotdog-boy\/theme.mp3$/);
  await play(page);
  await page.clock.fastForward(5000);
  await expect(page.locator('#board')).toHaveAttribute('data-phase', 'reveal');
  await expect(root).toHaveAttribute('data-track', /hotdog-boy\/theme.mp3$/);
  await play(page);
  await expect(root).toHaveAttribute('data-track', /hotdog-boy\/theme.mp3$/);
  await page.goto('/games/homerundle/');
  await expect(page.locator('#start')).toBeEnabled();
  await page.keyboard.press('Tab');
  await expect(root).toHaveAttribute('data-track', /homerundle\/theme.mp3$/);
  await page.click('#sound');
  await expect(root).toHaveAttribute('data-track', 'paused');
  await page.goto('/games/flydle/');
  await expect(page.locator('#action')).toBeEnabled();
  await expect(root).not.toHaveAttribute('data-loops');
  await page.click('#audio');
  const tune = await root.getAttribute('data-loops');
  expect(Number(tune)).toBeGreaterThan(1);
  await play(page);
  await expect(root).toHaveAttribute('data-loops', tune + ',1');
  await page.clock.fastForward(12000);
  await expect(root).toHaveAttribute('data-loops', tune!);
  await play(page);
  const next = (await root.getAttribute('data-loops'))!.split(',')[0];
  expect(Number(next)).toBeGreaterThan(1);
  expect(next).not.toBe(tune);
  await page.click('#audio');
  await expect(root).toHaveAttribute('data-loops', '');
  await page.goto('/games/half-empty/');
  await page.click('#audio');
  await expect(root).toHaveAttribute('data-track', /half-empty\/theme.mp3$/);
  await play(page);
  await page.locator('#field').hover();
  await page.mouse.down();
  await page.clock.fastForward(1000);
  await expect(root).toHaveAttribute('data-loops', '3');
  await page.mouse.up();
  await expect(root).toHaveAttribute('data-loops', '');
  await expect(root).toHaveAttribute('data-track', /half-empty\/theme.mp3$/);
});
