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
const snapshot = JSON.parse(await fs.readFile(path.join(root, "generated/travel/taiwan-2026/track.json"), "utf8"));
const expectedGapLinks = snapshot.points.flatMap((point, i) => point.k === "gap" ? [JSON.stringify([
  [point.lon, point.lat], [snapshot.points[i + 1].lon, snapshot.points[i + 1].lat],
])] : []).sort();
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
    assert.equal(await page.locator("[data-period-block]").count(), 35);
    assert.equal(await page.locator(".unit-transit .scene-body").count(), 1);
    assert((await page.locator('[data-scene-id="day-07-02"] .scene-body').innerText()).includes("故宮南院"));
    assert.equal(await page.locator(".unit-transit .scene-note").count(), 0);
    for (const id of ["day-04-04", "day-06-02"]) {
      const period = page.locator(`[data-period-block="${id}"]`);
      assert.equal(await period.locator(".scene-head").count(), 1);
      assert.equal(await period.locator("[data-scene-id]").count(), 2);
    }
    assert.equal(await page.locator("[data-scene-id]").count(), 44); // 42 + intro/finale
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
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await page.waitForFunction(() => document.querySelector('.timeline-day')?.textContent === "Finale");
    // Poll an awaited source snapshot while the reading-time spring settles.
    let gaps;
    const deadline = Date.now() + 12000;
    while (Date.now() < deadline) {
      gaps = await page.evaluate(async () => {
        const route = await window.__tmap.getSource("route").getData();
        return {
          full: route.features.length > 0 && route.features.every(feature => feature.properties.band === "full"),
          lines: route.features.filter(feature => feature.properties.kind === "gap").flatMap(feature => feature.geometry.coordinates),
          solidDash: window.__tmap.getPaintProperty("route-ground", "line-dasharray"),
          gapDash: window.__tmap.getPaintProperty("route-gap", "line-dasharray"),
        };
      });
      if (gaps.full && gaps.lines.reduce((n, line) => n + line.length - 1, 0) === expectedGapLinks.length) break;
      await delay(80);
    }
    assert(gaps?.full, "Finale shows the completed route");
    // Consecutive missing links share one polyline; compare actual pairs, not runs.
    const drawnGapLinks = gaps.lines.flatMap(line => line.slice(1).map((point, i) => JSON.stringify([line[i], point]))).sort();
    assert.equal(drawnGapLinks.length, 70);
    assert.deepEqual(drawnGapLinks, expectedGapLinks, "Map draws exactly the stored recording holes");
    assert(!gaps.solidDash, "Recorded ground/rail uses a solid line");
    assert.deepEqual(gaps.gapDash, [.5, 2.5]);
    await page.screenshot({ path: path.join(shots, `${lang}-${width}-route-corrected.png`) });
    assert.deepEqual(errors, []);
    results.push({ lang, width, map: [Math.round(box.width), Math.round(box.height)], days: 11, passages: 42, errors });
    await page.close();
  }
  console.log(JSON.stringify(results, null, 2));
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
