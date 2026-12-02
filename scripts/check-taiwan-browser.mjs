#!/usr/bin/env node
/** Focused journal smoke against the static export; screenshots stay ignored. */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const shots = path.join(root, "output/taiwan-2026");
await fs.mkdir(shots, { recursive: true });
const mime = { ".html": "text/html", ".txt": "text/x-component", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png" };
const server = http.createServer(async (req, res) => {
  try {
    let name = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (name.endsWith("/")) name += req.headers.rsc === "1" ? "index.txt" : "index.html";
    const file = path.resolve(root, "out", `.${name}`);
    if (!file.startsWith(path.join(root, "out") + path.sep)) throw new Error("Invalid path");
    res.setHeader("Content-Type", mime[path.extname(file)] || "application/octet-stream");
    res.end(await fs.readFile(file));
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true,
  args: ["--no-proxy-server", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const results = [];
try {
  for (const [lang, width] of [["en", 1440], ["zh", 1440], ["en", 390], ["zh", 390], ["zh", 1023], ["zh", 1024]]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: width === 390 ? "reduce" : "no-preference" });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const response = await page.goto(`${base}/travel/${lang === "zh" ? "zh/" : ""}taiwan-2026/`, { waitUntil: "domcontentloaded" });
    assert.equal(response.status(), 200);
    await page.waitForSelector("[data-log-map] canvas", { timeout: 20000 });
    await page.waitForFunction(() => window.__tmapReady && window.__tmap?.isStyleLoaded() && window.__tmap.areTilesLoaded(), null, { timeout: 30000 });
    await page.waitForFunction(() => !/\b(tl-veil-boot|tl-veil-open)\b/.test(document.body.className));
    await page.waitForFunction(() => window.__tpoints?.length === 7485);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator(".day-block").count(), 11);
    assert.equal(await page.locator("[data-period-block]").count(), 38);
    assert.equal(await page.locator("[data-scene-id]").count(), 45); // 43 + intro/finale
    assert.equal(await page.locator(".day-capsule .dc-label").first().innerText(), "Day 0");
    assert((await page.locator(".story-pane").innerText()).includes("壽山 LOVE 觀景臺"));
    assert.equal(await page.locator('.intro h1').innerText(), lang === "zh" ? "台灣遊記 2026" : "Taiwan 2026");
    const canvas = page.locator("[data-log-map] canvas"), box = await canvas.boundingBox();
    assert(box.width > 250 && box.height > 100);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    assert(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName === "CANVAS",
      { x: box.x + box.width / 2, y: box.y + box.height / 2 }), "Canvas receives pointer input");
    await page.screenshot({ path: path.join(shots, `${lang}-${width}-intro.png`) });
    if (width < 1024) {
      await page.locator(".tnav-toc-btn").click();
      await page.waitForSelector('.tnav-drawer.open');
      assert.equal(await page.locator(".tnav-row").count(), 11);
      await page.locator(".tnav-row").nth(6).click();
    } else {
      await page.locator('.tnav-rail .tnav-tick[aria-label^="Day 6 ·"]').click();
    }
    await page.waitForFunction(() => document.querySelector('.timeline-day')?.textContent === "2026-08-13", null, { timeout: 12000 });
    await delay(500);
    await page.screenshot({ path: path.join(shots, `${lang}-${width}-alishan.png`) });
    await page.mouse.move(box.x + box.width * .45, box.y + box.height * .55);
    await page.mouse.down(); await page.mouse.move(box.x + box.width * .6, box.y + box.height * .62, { steps: 10 }); await page.mouse.up();
    await page.waitForSelector('[data-camera-mode="manual"]');
    await page.locator(".resume-story").click();
    await page.waitForSelector('[data-camera-mode="follow"]');
    if (width < 1024) {
      await page.locator(".tnav-toc-btn").click();
      await page.locator(".tnav-row").last().click();
    } else {
      await page.locator('.tnav-rail .tnav-tick[aria-label^="Day 10 ·"]').click();
    }
    await page.waitForFunction(() => document.querySelector('.timeline-day')?.textContent === "2026-08-17", null, { timeout: 12000 });
    assert.deepEqual(errors, []);
    results.push({ lang, width, map: [Math.round(box.width), Math.round(box.height)], days: 11, passages: 43, errors });
    await page.close();
  }
  console.log(JSON.stringify(results, null, 2));
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
