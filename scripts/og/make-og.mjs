// Renders scripts/og/og.html to public/og.png (1200×630), the picture shown when
// the link is shared. Needs Playwright: pass its path as the first argument,
//   node scripts/og/make-og.mjs ~/Documents/threshold-agents/node_modules/playwright/index.mjs
const pw = await import(process.argv[2]);
const browser = await pw.chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(new URL("./og.html", import.meta.url).href);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: new URL("../../public/og.png", import.meta.url).pathname });
await browser.close();
console.log("public/og.png written");
