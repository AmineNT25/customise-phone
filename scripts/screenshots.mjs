// Captures README screenshots from a running production server.
// Usage: node scripts/screenshots.mjs [baseUrl]   (default http://localhost:3100)
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:3100';
fs.mkdirSync('screenshots', { recursive: true });

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const shot = async (name) => {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `screenshots/${name}.png` });
  console.log(`saved screenshots/${name}.png`);
};

// 1 — Landing hero with the 3D phones
await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(3000); // let the scene settle mid-float
await shot('landing-hero');

// 2 — Studio with a colorful design applied
await page.goto(`${BASE}/studio`, { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);

// Stop the auto-rotation with a tiny drag (rotY ≈ 0.45 by now), then drag the
// phone around so its textured back (rotY ≈ π) faces the camera.
const canvas = page.locator('.canvas-area canvas');
const box = await canvas.boundingBox();
const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
await page.mouse.move(cx, cy);
await page.mouse.down();
await page.mouse.move(cx + 5, cy, { steps: 2 });
await page.mouse.up();
await page.mouse.down();
await page.mouse.move(cx + 330, cy, { steps: 25 });
await page.mouse.up();
await page.waitForTimeout(400);
await page.locator('.color-grid').first().locator('.sw').nth(2).click();  // base #e94560
await page.locator('.color-grid').nth(1).locator('.sw').nth(8).click();   // gradient #48dbfb
await page.locator('.tbtn').nth(1).click();                               // Pattern tab
await page.locator('.pat-grid .pbtn').nth(5).click();                     // holographic pattern
await page.waitForTimeout(1200);
await shot('studio-design');

// 3 — Color tab: custom swatches + radial gradient
await page.locator('.tbtn').nth(0).click();
const addCustomColor = async (rowIndex, value) => {
  const input = page.locator('.custom-color-row input[type=color]').nth(rowIndex);
  await input.evaluate((el, v) => {
    el.focus();
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.blur();
  }, value);
  await page.waitForTimeout(300);
};
await addCustomColor(0, '#7c3aed'); // custom base swatch
await addCustomColor(0, '#0ea5e9'); // second custom base swatch
await addCustomColor(1, '#f59e0b'); // custom gradient swatch
await page.locator('.gtbtn').nth(1).click(); // radial gradient
await page.waitForTimeout(1000);
await shot('color-tab');

// 4 — Text tab: Google font + rotated text
await page.locator('.tbtn').nth(2).click();
await page.locator('input.cinput[placeholder]').fill('Aurora');
await page.locator('.font-dd-btn').click();
await page.locator('.font-dd-item', { hasText: 'Pacifico' }).click();
await page.waitForTimeout(2500); // let the font load + redraw
const sliderNum = (label) =>
  page.locator('.psec.active .sl-row', { has: page.locator(`.sl-lbl:text-is("${label}")`) })
    .locator('.sl-num');
await sliderNum('Rotate').fill('30');
await page.keyboard.press('Enter');
await page.waitForTimeout(800);
await shot('text-tab');

// 5 — Image tab: uploaded artwork + text layered together
await page.locator('.tbtn').nth(3).click();
const dataUrl = await page.evaluate(() => {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#f59e0b');
  g.addColorStop(1, '#14b8a6');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  x.fillStyle = 'rgba(255,255,255,0.9)';
  x.beginPath(); x.arc(256, 256, 120, 0, Math.PI * 2); x.fill();
  return c.toDataURL('image/png');
});
await page.locator('input[type=file][accept="image/*"]').setInputFiles({
  name: 'artwork.png',
  mimeType: 'image/png',
  buffer: Buffer.from(dataUrl.split(',')[1], 'base64'),
});
await page.waitForTimeout(1500);
await shot('image-tab');

await browser.close();
console.log('done');
