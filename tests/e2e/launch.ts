import { type Page } from '@playwright/test';
import { leadIn } from '../../src/platform/launch.ts';
export async function play(page: Page, selector = '#action', touch = false) {
  if (touch) await page.tap(selector);
  else await page.click(selector);
  if ((await page.locator('#board').getAttribute('data-intro')) === 'brief')
    await page.clock.fastForward(leadIn);
}
