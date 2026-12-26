/**
 * Photographs the site's own hero at 1200x630 for link previews.
 * Run with the site being served, and Playwright available:
 *
 *   npm run build && npm run preview
 *   node scripts/make-og.mjs
 */
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await page.goto(process.argv[2] ?? 'http://localhost:4321/');
await page.addStyleTag({
  content: `
    header, .ask, .skip { display: none !important; }
    .hero { --u: 0.9px !important; padding-top: 34px !important; }
    .words { display: block !important; margin-top: 26px !important; padding-inline: 64px !important; }
    h1 { font-size: 88px !important; white-space: nowrap; }
    h1::after { content: 'Rebecca Ann Coat Foundation'; display: block; margin-top: 26px;
      font-size: 32px; letter-spacing: 0; color: var(--burgundy-dark); }
  `,
});
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 88 });
await browser.close();
