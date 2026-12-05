/** Browser regression against out/: blocked wheel input must not own the camera.
 * Set PLAYWRIGHT_MODULE and CHROME_PATH as for check-travel-log.mjs.
 */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../out");
const types = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer(async (req, res) => {
  try {
    let name = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (name.endsWith("/")) name += "index.html";
    const file = path.resolve(root, `.${name}`);
    if (!file.startsWith(root + path.sep)) throw new Error("Invalid path");
    res.setHeader("Content-Type", types[path.extname(file)] ?? "application/octet-stream");
    res.end(await fs.readFile(file));
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true,
  args: ["--no-proxy-server", "--enable-webgl", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const snapshot = page => page.evaluate(() => {
  const map = window.__tmap ?? window.__pjMap;
  // Terrain/reconstructed maps have DOM markers instead of a debug handle.
  return JSON.stringify(map ? [map.getCenter().toArray(), map.getZoom(), map.getPitch(), map.getBearing()]
    : [...document.querySelectorAll("[data-log-map] .maplibregl-marker")].map(el => el.style.transform));
});
async function following(page, label) {
  assert.equal(await page.locator('.resume-story, [data-camera-mode="manual"]').count(), 0, label);
}
try {
  for (const id of ["ptes-2025", "taiwan-2026", "egypt-2026", "just-because", "guatemala-2026", "france-2024"]
    .filter(id => process.argv.length < 3 || process.argv.slice(2).includes(id))) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    // Tile-provider availability is irrelevant to wheel ownership.
    await page.route("https://basemaps.cartocdn.com/**/style.json", route => route.fulfill({ json: {
      version: 8, glyphs: base + "/test-fonts/{fontstack}/{range}.pbf", sources: {},
      layers: [{ id: "background", type: "background", paint: { "background-color": "#eee9df" } }],
    } }));
    await page.route("**/test-fonts/**", route => route.fulfill({ body: Buffer.alloc(0) }));
    await page.goto(`${base}/travel/${id}/`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("[data-log-map] canvas", { timeout: 30000 });
    await page.waitForFunction(() => !/\b(tl-veil-boot|pj-boot|tl-veil-open|pj-veil-open)\b/.test(document.body.className), null, { timeout: 30000 });
    await delay(1500);
    await following(page, `${id}: initial follow`);
    const canvas = await page.locator("[data-log-map] canvas").boundingBox();
    await page.mouse.move(canvas.x + canvas.width * .5, canvas.y + canvas.height * .55);
    // Isolate camera changes from legitimate story-driven moves caused by
    // document scrolling. This bubble listener runs after MapLibre's handler.
    await page.evaluate(() => {
      window.__holdScroll = event => event.preventDefault();
      document.addEventListener("wheel", window.__holdScroll, { passive: false });
      window.__wheelHintShown = false;
      new MutationObserver(() => {
        if (document.querySelector(".maplibregl-cooperative-gesture-screen.maplibregl-show")) window.__wheelHintShown = true;
      }).observe(document.querySelector("[data-log-map]"), { subtree: true, attributes: true, attributeFilter: ["class"] });
    });
    const before = await snapshot(page);
    for (const delta of [120, 80, 35, 12, 3, 1]) {
      await page.mouse.wheel(0, delta);
      await delay(50);
      await following(page, `${id}: blocked wheel ${delta}`);
    }
    assert(await page.evaluate(() => window.__wheelHintShown), `${id}: cooperative gesture hint appeared`);
    await delay(600);
    assert.equal(await snapshot(page), before, `${id}: rejected wheel cannot move/zoom the camera`);
    await page.evaluate(() => document.removeEventListener("wheel", window.__holdScroll));
    const scroll = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 650); await delay(900);
    assert(await page.evaluate(() => scrollY) > scroll, `${id}: ordinary wheel still scrolls the story`);
    await following(page, `${id}: story scroll retains follow`);
    // A later section must still move the story camera (programmatic moves
    // cannot take ownership either).
    const priorSection = await snapshot(page);
    await page.locator("[data-log-section]").nth(2).evaluate(el => el.scrollIntoView());
    await delay(2500);
    await following(page, `${id}: later section retains follow`);
    assert.notEqual(await snapshot(page), priorSection, `${id}: the camera still follows a later chapter`);
    const priorZoom = await snapshot(page);
    const currentCanvas = await page.locator("[data-log-map] canvas").boundingBox();
    await page.mouse.move(currentCanvas.x + currentCanvas.width * .5, currentCanvas.y + currentCanvas.height * .55);
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -240);
    await page.keyboard.up("Control");
    await delay(700);
    assert.notEqual(await snapshot(page), priorZoom, `${id}: Ctrl + wheel still zooms`);
    if (id === "just-because") {
      assert.equal(await page.locator("[data-camera-mode]").getAttribute("data-camera-mode"), "manual");
      await page.getByRole("button", { name: "随阅读移动镜头", exact: true }).click();
    } else {
      await page.waitForSelector(".resume-story", { timeout: 2500 }).catch(async error => {
        console.log(id, await page.evaluate(() => ({ scrollY, camera: document.querySelector("[data-camera-mode]")?.outerHTML.slice(0, 220), canvas: document.querySelector("[data-log-map] canvas")?.getBoundingClientRect().toJSON() })));
        throw error;
      });
      await page.locator(".resume-story").click();
    }
    await delay(1000);
    await following(page, `${id}: resume restores follow`);
    // Rejected input after a valid gesture must not re-enter manual mode.
    await page.mouse.move(canvas.x + canvas.width * .5, canvas.y + canvas.height * .55);
    await page.mouse.wheel(0, 2); await delay(700);
    await following(page, `${id}: unmodified remainder after resume`);
    await page.mouse.down();
    await page.mouse.move(canvas.x + canvas.width * .65, canvas.y + canvas.height * .68, { steps: 10 });
    await page.mouse.up(); await delay(700);
    assert(await page.locator('.resume-story, [data-camera-mode="manual"]').count() > 0, `${id}: dragging still takes camera ownership`);
    assert.deepEqual(errors, [], `${id}: browser exceptions`);
    console.log(`${id}: hint only, no wheel zoom/takeover, story scroll, Ctrl zoom and resume OK`);
    await page.close();
  }
} finally { await browser.close(); server.close(); }
