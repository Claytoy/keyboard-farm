// Run after the production build. Use the system browser, or set BROWSER_PATH.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const host = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: false, open: false } });
let browser;
try {
  browser = await chromium.launch(process.env.BROWSER_PATH
    ? { executablePath: process.env.BROWSER_PATH }
    : { channel: process.platform === 'win32' ? 'msedge' : 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1200, height: 720 } });
  page.setDefaultTimeout(8000);
  const errors = [], remote = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1' || ['data:', 'blob:'].includes(url.protocol)) return route.continue();
    remote.push(url.hostname);
    return route.abort();
  });
  const ready = async () => {
    await page.waitForSelector('#garden');
    await page.waitForFunction(() => document.querySelector('#notice').hidden);
  };
  const overlay = page.locator('.kuro-farm-overlay');
  const ledger = page.locator('.kuro-farm-panel');
  const tab = id => ledger.locator(`[data-action=tab][data-id=${id}]`).click();
  const key = 'keyboard-farm-v6';
  await page.goto(host.resolvedUrls.local[0]);
  await ready();
  const openPlot = async (x, y, expected) => {
    const canvas = page.locator('#garden');
    const bounds = await canvas.boundingBox();
    assert.ok(bounds?.width && bounds.height);
    await canvas.click({ position: { x: bounds.width * x, y: bounds.height * y } });
    await overlay.waitFor();
    assert.equal(await overlay.locator('[data-field=key]').inputValue(), expected);
  };
  assert.equal(await page.locator('#pet-canvas, #kurocat-canvas, .kuro-farm-button').count(), 0);
  await openPlot(.48, .515, 'h');
  await overlay.locator('[data-action=close]').click();
  await page.locator('#layout').click();
  assert.equal(await page.locator('#layout').innerText(), '108 键');
  // Pointer use must not leave the layout button consuming the next physical Enter.
  await page.keyboard.press('NumpadEnter');
  assert.equal(await page.locator('#layout').innerText(), '108 键', 'Numpad Enter switched layouts');
  await page.keyboard.press('F8');
  await page.keyboard.down('a');
  await page.keyboard.down('a');
  await page.keyboard.up('a');
  await openPlot(.96, .8, 'np_ent');
  assert.equal(await overlay.getAttribute('data-layout'), '108');
  await overlay.locator('[data-action=shop]').click();
  await tab('friends');
  await page.waitForFunction(() => document.querySelector('[data-my-friend-code]')?.value);
  await ledger.locator('[data-social-name]').press('z');
  await tab('stats');
  const file = page.waitForEvent('download');
  await ledger.locator('[data-action=export-save]').click();
  const save = JSON.parse(await readFile(await (await file).path(), 'utf8'));
  assert.deepEqual(save.keyPressCounts, { np_ent: 1, f8: 1, a: 1 });
  assert.ok(save.plots.np_ent && save.plots.f8 && save.plots.a);
  await page.keyboard.press('Escape');
  await ledger.waitFor({ state: 'hidden' });
  await page.keyboard.press('Escape');
  await overlay.waitFor({ state: 'hidden' });
  await page.reload();
  await ready();
  const restored = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  assert.equal(restored.v, 6);
  assert.equal(restored.totalKeystrokes, 3);
  await page.locator('#layout').click();
  assert.equal(await page.locator('#layout').innerText(), '65%');
  await page.setViewportSize({ width: 360, height: 700 });
  await openPlot(.48, .515, 'h');
  assert.equal(await overlay.getAttribute('data-layout'), '65');
  await overlay.locator('[data-action=close]').click();
  assert.deepEqual(errors, []);
  assert.deepEqual(remote, []);
  console.log('Passed plot selection, keyboard input, both layouts, local friends, export, reload and narrow-screen controls.');
} finally {
  await browser?.close();
  await host.close();
}
