import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const screenshots = path.join(root, "output/flightly");
await fs.mkdir(screenshots, { recursive: true });
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright-core");
const types = { ".html": "text/html", ".txt": "text/x-component", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const server = process.env.FLIGHTLY_BASE_URL ? null : http.createServer(async (req, res) => {
  try {
    let name = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (name.endsWith("/")) name += req.headers.rsc === "1" ? "index.txt" : "index.html";
    const file = path.resolve(root, "out", `.${name}`);
    if (!file.startsWith(path.join(root, "out") + path.sep)) throw new Error("Invalid path");
    const bytes = await fs.readFile(file);
    res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
    res.end(bytes);
  } catch { res.writeHead(404).end(); }
});
if (server) await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const base = process.env.FLIGHTLY_BASE_URL?.replace(/\/$/, "") || `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH,
  args: ["--no-proxy-server", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const results = [];
async function checkAirportHoverBridge(page) {
  for (const id of ["ORD", "FCO"]) {
    await page.keyboard.press("Escape");
    await page.evaluate(() => { document.activeElement?.blur(); });
    const marker = page.locator(`[data-feature="airport:${id}"]`);
    await marker.hover();
    const panel = page.locator(".flightly-airport-panel");
    assert((await panel.innerText()).includes(id));
    const markerBox = await marker.boundingBox();
    const panelBox = await panel.boundingBox();
    const a = { x: markerBox.x + markerBox.width / 2, y: markerBox.y + markerBox.height / 2 };
    const edgeX = a.x < panelBox.x ? panelBox.x : panelBox.x + panelBox.width;
    const edgeY = Math.abs(a.y - panelBox.y) > Math.abs(a.y - panelBox.y - panelBox.height)
      ? panelBox.y + 1 : panelBox.y + panelBox.height - 1;
    for (const fraction of [0.2, 0.4, 0.6, 0.8, 0.96]) {
      await page.mouse.move(a.x + (edgeX - a.x) * fraction, a.y + (edgeY - a.y) * fraction, { steps: 3 });
      await page.waitForTimeout(280);
      assert.equal(await panel.count(), 1, `${id}: slow diagonal movement through the triangle keeps the panel open`);
      assert((await panel.innerText()).includes(id), "crossing map features does not replace the active airport inside its triangle");
    }
    await panel.locator(".flightly-airport-panel-body").hover();
    await page.waitForTimeout(280);
    assert.equal(await panel.count(), 1);
    const map = await page.locator(".flightly-viewport").boundingBox();
    await page.mouse.move(map.x + 12, map.y + map.height - 12);
    await page.waitForFunction(() => !document.querySelector(".flightly-airport-panel"), null, { timeout: 1500 });
  }
}
async function checkWrappedNavigation(page, lang) {
  const viewport = page.locator(".flightly-viewport");
  const reset = page.getByRole("button", { name: lang === "zh" ? "地图复位" : "Reset map", exact: true });
  const readView = () => page.locator(".flightly-world").evaluate(el => {
    const m = el.transform.baseVal.consolidate().matrix;
    return { k: m.a, x: m.e, y: m.f };
  });
  const bounds = await viewport.boundingBox();
  // Drag beyond a complete circumference in both directions, at minimum zoom.
  for (const direction of [1, -1]) {
    const before = await readView();
    for (let i = 0; i < 3; i++) {
      const start = direction === 1 ? 0.2 : 0.8;
      await page.mouse.move(bounds.x + bounds.width * start, bounds.y + bounds.height * 0.7);
      await page.mouse.down();
      await page.mouse.move(bounds.x + bounds.width * (start + direction * 0.4), bounds.y + bounds.height * 0.7, { steps: 8 });
      await page.mouse.up();
    }
    const after = await readView();
    assert(direction * (after.x - before.x) > 1000, "horizontal drag passes a full world without clamping");
    assert.equal(after.k, 1);
    assert(await viewport.evaluate(el => {
      const world = el.querySelector(".flightly-world");
      const m = world.transform.baseVal.consolidate().matrix;
      const spans = [...el.querySelectorAll("[data-world-copy]")].map(copy => m.e + copy.transform.baseVal.consolidate().matrix.e * m.a);
      return Math.min(...spans) <= 0 && Math.max(...spans) + 1000 * m.a >= 1000;
    }), "repeated worlds cover the entire viewport across the seam");
    assert.equal(await page.locator('.flightly-airport[tabindex="0"], .flightly-route[tabindex="0"]').count(), 1);
    if (Math.abs(after.x) > 0.001) assert(await reset.isEnabled(), "reset is available after panning at minimum zoom");
    if (direction === 1) {
      const candidates = await page.locator('[data-copy-feature="route:CDG--ORD"] .flightly-route-hit').evaluateAll(elements => elements.map(el => {
        const point = el.getPointAtLength(el.getTotalLength() * 0.12);
        const screen = new DOMPoint(point.x, point.y).matrixTransform(el.getScreenCTM());
        return { x: screen.x, y: screen.y };
      }));
      const point = candidates.find(p => p.x > bounds.x + 5 && p.x < bounds.x + bounds.width - 5 && p.y > bounds.y && p.y < bounds.y + bounds.height);
      assert(point, "route remains visible in a repeated world");
      await page.mouse.move(point.x, point.y);
      assert.equal(await page.locator('[data-copy-feature="route:CDG--ORD"][data-active="true"]').count(), 3, "all copies and split route segments highlight together");
      await page.locator("[data-flightly-section]").screenshot({ path: path.join(screenshots, `flightly-${lang}-wrapped.png`) });
    }
  }
  const keyboardAirport = page.locator('[data-feature="airport:ANC"]');
  await keyboardAirport.focus();
  await page.keyboard.press("Enter");
  assert.equal(await keyboardAirport.getAttribute("aria-pressed"), "true", "keyboard selection still works immediately after dragging");
  await page.keyboard.press("Escape");
  if (await reset.isEnabled()) await reset.click();
  const anchor = { x: bounds.width * 0.35, y: bounds.height * 0.45 };
  await page.mouse.move(bounds.x + anchor.x, bounds.y + anchor.y);
  const before = await readView();
  const browserBefore = await page.evaluate(() => ({ scroll: scrollY, dpr: devicePixelRatio, width: innerWidth }));
  await viewport.evaluate(el => el.addEventListener("wheel", event => {
    const rect = el.getBoundingClientRect();
    el.dataset.wheelAnchor = JSON.stringify({ x: (event.clientX - rect.left) * 1000 / rect.width,
      y: (event.clientY - rect.top) * 1000 / rect.width });
  }, { once: true, capture: true }));
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -120);
  await page.waitForFunction(() => document.querySelector(".flightly-world").transform.baseVal.consolidate().matrix.a > 1);
  const after = await readView();
  const svgAnchor = JSON.parse(await viewport.getAttribute("data-wheel-anchor"));
  assert(Math.abs((svgAnchor.x - before.x) / before.k - (svgAnchor.x - after.x) / after.k) < 0.01, "wheel keeps pointer longitude fixed");
  assert(Math.abs((svgAnchor.y - before.y) / before.k - (svgAnchor.y - after.y) / after.k) < 0.01, "wheel keeps pointer latitude fixed");
  assert.deepEqual(await page.evaluate(() => ({ scroll: scrollY, dpr: devicePixelRatio, width: innerWidth })), browserBefore,
    "Ctrl+wheel changes the map, not page scroll or browser zoom");
  for (let i = 0; i < 7; i++) await page.mouse.wheel(0, -5000);
  await page.waitForFunction(() => document.querySelector(".flightly-world").transform.baseVal.consolidate().matrix.a === 6);
  for (let i = 0; i < 7; i++) await page.mouse.wheel(0, 5000);
  await page.waitForFunction(() => document.querySelector(".flightly-world").transform.baseVal.consolidate().matrix.a === 1);
  await page.keyboard.up("Control");
  const ordinaryBefore = await readView();
  await page.mouse.wheel(0, 80);
  await page.waitForFunction(scroll => scrollY > scroll + 20, browserBefore.scroll);
  assert.deepEqual(await readView(), ordinaryBefore, "ordinary wheel scrolls the page without changing the map");
  await page.locator("[data-flightly-section]").scrollIntoViewIfNeeded();
  if (await reset.isEnabled()) await reset.click();
  // The toolbar belongs to the map too: Ctrl+wheel here must not zoom Chrome.
  await page.getByRole("button", { name: lang === "zh" ? "放大" : "Zoom in", exact: true }).hover();
  const dpr = await page.evaluate(() => devicePixelRatio);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -120);
  await page.keyboard.up("Control");
  await page.waitForFunction(() => document.querySelector(".flightly-world").transform.baseVal.consolidate().matrix.a > 1);
  assert.equal(await page.evaluate(() => devicePixelRatio), dpr);
  await reset.click();
}
try {
  for (const width of process.env.FLIGHTLY_QA_WIDTH ? [Number(process.env.FLIGHTLY_QA_WIDTH)] : [1440, 390]) for (const lang of process.env.FLIGHTLY_QA_LANG ? [process.env.FLIGHTLY_QA_LANG] : ["en", "zh"]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: "reduce", hasTouch: width === 390 });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(`${base}/travel/${lang === "zh" ? "zh/" : ""}`, { waitUntil: "networkidle" });
    const section = page.locator("[data-flightly-section]");
    const viewport = page.locator(".flightly-viewport");
    await section.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector(".flightly-airport-hit")?.getAttribute("r") !== "10");
    assert.equal(await section.locator("h2").innerText(), "§\nFlightly");
    assert.equal(await page.locator("[data-travel-section-heading]").count(), 3);
    assert(await page.locator("[data-travel-section-heading]").evaluateAll(headings => headings.every(heading => parseFloat(getComputedStyle(heading).borderBottomWidth) === 1)), "all Travel chapter headings have the same divider");
    assert.equal(await page.locator('[data-world-copy="0"] .flightly-route').count(), 58);
    assert.equal(await page.locator('[data-world-copy="0"] .flightly-airport').count(), 51);
    assert.equal(await page.locator('[data-world-copy]').count(), 3);
    assert.equal(await page.locator('.flightly-airport[tabindex="0"], .flightly-route[tabindex="0"]').count(), 1);
    assert.equal(await page.locator(".flightly-tools button").count(), 3);
    assert(await page.locator(".flightly-route-ink").first().evaluate(el => parseFloat(getComputedStyle(el).strokeWidth) >= 1.3), "route ink is slightly thicker");
    assert.equal(await page.locator('[data-feature="route:FCO--HKG"]').count(), 1);
    assert.equal(await page.locator('[data-feature="route:PVG--SZX"]').count(), 1);
    assert.equal(await page.locator('[data-feature="airport:hohhot-baita"]').count(), 1);
    assert.equal(await page.locator('[data-feature="airport:hohhot-shengle"]').count(), 0);
    assert.equal(await page.locator('[data-feature^="airport:city-"]').count(), 0, "researched airports replace the recalled city placeholders");
    const recalledCity = page.locator('[data-feature="airport:FCO"]');
    await recalledCity.focus();
    assert((await page.locator(".flightly-caption").innerText()).includes("FCO"));
    await page.keyboard.press("Escape");
    await page.evaluate(() => { document.activeElement?.blur(); });
    assert(await section.evaluate(el => Boolean(el.compareDocumentPosition(document.querySelector('[aria-label="Stories and frames"], [aria-label="游记与照片"]')) & Node.DOCUMENT_POSITION_FOLLOWING)));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const html = await page.content();
    assert(!/sourceRecord|bookingReference|OneDrive|United-My Activity\.csv|assets-src\/flight-evidence/.test(html), "no private archive payload");
    const shenzhen = page.locator('[data-feature="airport:SZX"]');
    await shenzhen.focus();
    const airportPanel = page.locator(".flightly-airport-panel");
    assert.equal(await airportPanel.locator('[data-destination-id="SHA"]').count(), 1);
    assert.equal(await airportPanel.locator('[data-destination-id="PVG"]').count(), 1);
    assert.equal(await airportPanel.locator("h3").innerText(), lang === "zh" ? "旅行记录" : "Travel history");
    assert.equal(await airportPanel.locator("section").count(), 1);
    assert.equal(await airportPanel.locator("[data-uncertain-destination-id]").count(), 0);
    assert.equal(await airportPanel.locator('[data-destination-id="ICN"]').count(), 1);
    assert((await airportPanel.locator('[data-destination-id="ICN"]').innerText()).includes(lang === "zh" ? "仁川" : "Incheon"));
    for (const code of ["SHE", "KWE", "HGH"]) assert.equal(await airportPanel.locator(`[data-destination-id="${code}"]`).count(), 1);
    assert((await airportPanel.locator('[data-destination-id="hohhot-baita"]').innerText()).includes(lang === "zh" ? "白塔" : "Baita"));
    assert(!(await airportPanel.innerText()).includes(lang === "zh" ? "机场待确认" : "Airport to confirm"));
    const panelBounds = await airportPanel.boundingBox();
    const mapBounds = await viewport.boundingBox();
    assert(panelBounds.x >= mapBounds.x && panelBounds.y >= mapBounds.y &&
      panelBounds.x + panelBounds.width <= mapBounds.x + mapBounds.width + 1 &&
      panelBounds.y + panelBounds.height <= mapBounds.y + mapBounds.height + 1, "airport panel stays inside the map");
    await section.screenshot({ path: path.join(screenshots, `flightly-${lang}-${width}-destinations.png`) });
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await section.screenshot({ path: path.join(screenshots, `flightly-${lang}-${width}-destinations-dark.png`) });
    await page.evaluate(() => document.documentElement.classList.remove("dark"));
    if (width === 1440) {
      const listBody = airportPanel.locator(".flightly-airport-panel-body");
      await listBody.hover();
      await page.waitForTimeout(260);
      assert.equal(await airportPanel.count(), 1, "the list stays open while the pointer enters it");
      assert(await listBody.evaluate(el => el.scrollHeight > el.clientHeight), "long destination lists are scrollable");
      const pageScroll = await page.evaluate(() => scrollY);
      await page.mouse.wheel(0, 140);
      await page.waitForFunction(() => document.querySelector(".flightly-airport-panel-body")?.scrollTop > 0);
      assert.equal(await page.evaluate(() => scrollY), pageScroll, "scrolling the list does not scroll the page");
    }
    await page.keyboard.press("Escape");
    await page.evaluate(() => { document.activeElement?.blur(); });
    if (width === 1440) {
      await page.locator('[data-feature="airport:ORD"]').hover();
      assert((await airportPanel.innerText()).includes("ORD"), "mouse hover opens the airport destination list");
      const listBody = airportPanel.locator(".flightly-airport-panel-body");
      await listBody.hover();
      await page.waitForTimeout(260);
      assert.equal(await airportPanel.count(), 1, "the list stays open while the pointer enters it");
      assert.equal(await listBody.evaluate(el => el.scrollTop), 0, "switching airports starts at the top of the list");
      await page.keyboard.press("Escape");
      assert.equal(await page.locator(".flightly-airport-panel").count(), 0, "Escape dismisses a hovered list without needing focus");
      await page.mouse.move(0, 0);
      await checkAirportHoverBridge(page);
    }
    const route = page.locator('[data-feature="route:CDG--ORD"]');
    assert.equal((await route.locator(".flightly-route-ink").getAttribute("d")).match(/M/g).length, 2);
    if (width === 1440) {
      const point = await route.locator(".flightly-route-hit").evaluate(el => {
        const p = el.getPointAtLength(el.getTotalLength() * 0.12);
        const matrix = el.getScreenCTM();
        const screen = new DOMPoint(p.x, p.y).matrixTransform(matrix);
        return { x: screen.x, y: screen.y };
      });
      await page.mouse.move(point.x, point.y);
      assert.equal(await route.getAttribute("data-active"), "true", "hover selects the whole split transatlantic route");
      assert((await page.locator(".flightly-caption").innerText()).includes("CDG"));
      await section.screenshot({ path: path.join(screenshots, `flightly-${lang}-hover.png`) });
      await page.mouse.move(0, 0);
    }
    // Keyboard selection uses one roving entry, keeping the map out of a long Tab trap.
    const firstAirport = page.locator('[data-feature="airport:ANC"]');
    await firstAirport.focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator('.flightly-airport[tabindex="0"]').getAttribute("data-feature"), "airport:ASW");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator('[data-feature="airport:ASW"]').getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator('.flightly-airport-panel [data-destination-id="CAI"]').count(), 1, "arrival-only airports show connected places too");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".flightly-caption").getAttribute("data-visible"), "false");
    await viewport.focus();
    await page.keyboard.press("+");
    assert.equal(await viewport.getAttribute("data-zoomed"), "true");
    const before = await page.locator(".flightly-world").getAttribute("transform");
    const bounds = await viewport.boundingBox();
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.down();
    await page.mouse.move(bounds.x + bounds.width / 2 + 55, bounds.y + bounds.height / 2 + 25, { steps: 8 });
    await page.mouse.up();
    assert.notEqual(await page.locator(".flightly-world").getAttribute("transform"), before, "drag pans the zoomed map");
    await page.getByRole("button", { name: lang === "zh" ? "地图复位" : "Reset map", exact: true }).click();
    assert.equal(await viewport.getAttribute("data-zoomed"), "false");
    assert.equal(await viewport.evaluate(el => getComputedStyle(el).touchAction), "pan-y pinch-zoom");
    assert(await page.locator(".flightly-world").evaluate(el => parseFloat(getComputedStyle(el).transitionDuration) < 0.001));
    if (width === 1440) await checkWrappedNavigation(page, lang);
    await page.mouse.move(0, 0);
    await page.evaluate(() => { document.activeElement?.blur(); });
    if (width === 390) {
      await firstAirport.tap();
      await page.waitForFunction(() => document.querySelector(".flightly-caption").textContent.includes("ANC"), null, { timeout: 3000 });
      await viewport.focus(); await page.keyboard.press("Escape");
    }
    await page.evaluate(() => { document.activeElement?.blur(); });
    if (width === 390) {
      const bounds = await viewport.boundingBox();
      const cdp = await page.context().newCDPSession(page);
      const touch = (x, y) => [{ x, y, id: 1 }];
      const y = bounds.y + bounds.height * 0.65;
      const scroll = await page.evaluate(() => scrollY);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: touch(bounds.x + bounds.width * 0.2, y) });
      for (let step = 1; step <= 8; step++) await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove", touchPoints: touch(bounds.x + bounds.width * (0.2 + 0.4 * step / 8), y),
      });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      assert(await page.locator(".flightly-world").evaluate(el => el.transform.baseVal.consolidate().matrix.e > 250),
        `horizontal touch pans at minimum zoom: ${JSON.stringify(await viewport.evaluate(el => ({ transform: el.querySelector(".flightly-world").getAttribute("transform"), touch: getComputedStyle(el).touchAction, scroll: scrollY, dragging: el.dataset.dragging })))}`);
      assert.equal(await page.evaluate(() => scrollY), scroll, "horizontal touch drags the map without scrolling the page");
      await page.getByRole("button", { name: lang === "zh" ? "地图复位" : "Reset map", exact: true }).click();
      await cdp.detach();
    }
    await page.evaluate(() => { document.activeElement?.blur(); });
    await section.screenshot({ path: path.join(screenshots, `flightly-${lang}-${width}-light.png`) });
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await section.screenshot({ path: path.join(screenshots, `flightly-${lang}-${width}-dark.png`) });
    assert.deepEqual(errors, []);
    results.push({ width, lang, routes: 58, airports: 51, errors });
    await page.close();
  }
  // Ordinary motion remains restrained and no animation timer or aircraft exists.
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(`${base}/travel/`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  assert.equal(await page.locator(".flightly-world").evaluate(el => getComputedStyle(el).transitionDuration), "0.22s");
  assert.equal(await page.locator(".flightly-map animate, .flightly-map animateMotion, .flightly-map canvas").count(), 0);
  await page.close();
  // The complete map is available before hydration and without JavaScript.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const staticPage = await context.newPage();
  await staticPage.goto(`${base}/travel/`, { waitUntil: "domcontentloaded" });
  assert.equal(await staticPage.locator('[data-world-copy="0"] .flightly-route-ink').count(), 58);
  await context.close();
  console.log(JSON.stringify({ base, checks: results, staticMap: true, screenshots }, null, 2));
} finally {
  await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
}
