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
async function checkYearRange(page, width, lang) {
  const bar = page.locator('.flightly-year-bar');
  const button = id => bar.locator(`[data-flight-year="${id}"]`);
  const pressed = () => bar.locator('[aria-pressed="true"]').evaluateAll(nodes => nodes.map(node => node.dataset.flightYear));
  const routeIds = () => page.locator('[data-world-copy="0"] .flightly-route[data-year-visible="true"]').evaluateAll(nodes => nodes.map(node => node.dataset.feature));
  const unions = [];
  for (const year of ['2026', '2025', '2024']) { await button(year).click(); unions.push(...await routeIds()); }
  const expected = [...new Set(unions)].sort();
  await page.keyboard.press('Escape');
  const mapView = await page.locator('.flightly-world').getAttribute('transform');
  if (width === 1440) {
    for (const [from, to] of [['2026', '2024'], ['2024', '2026']]) {
      const start = await button(from).boundingBox(), end = await button(to).boundingBox();
      await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
      await page.mouse.down();
      await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 12 });
      await page.mouse.up();
      assert.deepEqual(await pressed(), ['2026', '2025', '2024'], 'Dragging either direction selects a continuous range');
      assert.deepEqual((await routeIds()).sort(), expected);
    }
  } else {
    const cdp = await page.context().newCDPSession(page);
    const frame = await bar.boundingBox(), y = frame.y + frame.height / 2;
    const scrollY = await page.evaluate(() => window.scrollY);
    const touch = x => [{ x, y, id: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touch(frame.x + frame.width * .85) });
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: touch(frame.x + frame.width * (.85 - .65 * i / 8)) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForFunction(() => document.querySelector('.flightly-year-bar').scrollLeft > 20);
    assert.deepEqual(await pressed(), ['2026', '2025', '2024', '2019-2023', 'before-2019'], 'An ordinary mobile swipe keeps the default full selection');
    await bar.evaluate(el => { el.scrollLeft = 0; });
    const start = await button('2026').boundingBox(), end = await button('2024').boundingBox();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touch(start.x + start.width / 2) });
    await page.waitForTimeout(450);
    for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: touch(start.x + start.width / 2 + (end.x + end.width / 2 - start.x - start.width / 2) * i / 6) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.deepEqual(await pressed(), ['2026', '2025', '2024'], 'Long-press and drag selects a range without collapsing on release');
    assert.deepEqual((await routeIds()).sort(), expected);
    await page.locator('[data-flightly-section]').screenshot({ path: path.join(screenshots, `flightly-${lang}-${width}-year-range.png`) });
    await bar.evaluate(el => { el.scrollLeft = 0; });
    const again = await button('2026').boundingBox();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touch(again.x + again.width / 2) });
    await page.waitForTimeout(450);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: touch(frame.x + frame.width - 2) });
    await page.waitForTimeout(650);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.deepEqual(await pressed(), ['2026', '2025', '2024', '2019-2023', 'before-2019'], 'Holding near an edge scrolls to previously hidden year groups');
    assert.equal(await page.evaluate(() => window.scrollY), scrollY, 'Range selection does not scroll the page');
    await cdp.detach();
  }
  assert.equal(await page.locator('.flightly-world').getAttribute('transform'), mapView, 'Range selection never pans or zooms the map');
  await button('2026').click();
  await button('2026').focus();
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  assert.deepEqual(await pressed(), ['2026', '2025', '2024'], 'Keyboard users can extend the range');
  await page.keyboard.press('Shift+ArrowLeft');
  assert.deepEqual(await pressed(), ['2026', '2025'], 'Keyboard range shrinks when moving back');
  if (width === 1440) await page.locator('[data-flightly-section]').screenshot({ path: path.join(screenshots, `flightly-${lang}-${width}-year-range.png`) });
  if (width === 390) { await button('2026').tap(); assert.deepEqual(await pressed(), ['2026']); }
  await button('2026').focus();
  await page.keyboard.press('Escape');
  assert.deepEqual(await pressed(), ['2026', '2025', '2024', '2019-2023', 'before-2019']);
  assert.equal((await routeIds()).length, 57);
}
async function checkYearFilters(page, lang, width) {
  const bar = page.locator('.flightly-year-bar');
  assert.equal(await bar.getAttribute('aria-label'), lang === 'zh' ? '年份筛选' : 'Filter by year');
  assert.deepEqual(await bar.locator('button').evaluateAll(nodes => nodes.map(node => node.dataset.flightYear)),
    ['2026', '2025', '2024', '2019-2023', 'before-2019']);
  assert.equal(await bar.locator('[data-flight-year="all"]').count(), 0);
  assert.equal(await bar.locator('[aria-pressed="true"]').count(), 5, 'All year groups are selected initially');
  assert(await bar.locator('button').evaluateAll(nodes => nodes.every(node => Math.abs(node.getBoundingClientRect().top - nodes[0].getBoundingClientRect().top) < 1)), 'Year selector remains a single strip');
  const routeIds = () => page.locator('[data-world-copy="0"] .flightly-route[data-year-visible="true"]').evaluateAll(nodes => nodes.map(node => node.dataset.feature.slice(6)));
  await page.locator('[data-feature="airport:SZX"]').focus();
  await page.keyboard.press('Enter');
  const before = await page.locator('.flightly-world').getAttribute('transform');
  const frame = await page.locator('.flightly-map').boundingBox();
  const capsule = await bar.boundingBox();
  const tools = await page.locator('.flightly-tools').boundingBox();
  assert(capsule.x > frame.x && capsule.y > frame.y && capsule.y + capsule.height < frame.y + frame.height);
  assert(capsule.x + capsule.width <= tools.x - 4, 'Capsule stays left of the zoom controls');
  assert.equal(await bar.locator('[data-flight-year="2026"]').innerText(), '2026');
  for (const filter of ['before-2019', '2019-2023', '2024', '2025', '2026']) {
    await bar.locator(`[data-flight-year="${filter}"]`).click();
    await page.waitForFunction(filter => document.querySelector(`[data-flight-year="${filter}"]`)?.getAttribute('aria-pressed') === 'true', filter);
    assert.equal(await page.locator('.flightly-airport-panel').count(), 0, 'Changing years clears the old airport popup');
    assert.equal(await page.locator('.flightly-world').getAttribute('transform'), before, 'Changing years preserves the current map view');
    assert.equal(await page.locator('.flightly-airport[tabindex="0"], .flightly-route[tabindex="0"]').count(), 1);
    const routes = await routeIds();
    assert(!routes.includes('PVG--SZX'));
    if (filter === 'before-2019') {
      for (const id of ['HKG--SIN', 'HKG--KUL', 'ICN--SZX', 'FCO--HKG', 'HKG--SVO', 'CDG--SVO', 'HGH--SZX', 'SHE--SZX', 'KWE--SZX', 'SZX--hohhot-baita', 'HKG--TPE', 'HKG--KHH']) assert(routes.includes(id), `${id}: recalled year belongs before 2019`);
      assert(!routes.includes('CDG--ORD'));
    }
    if (filter === '2024') assert(routes.includes('CDG--ORD') && !routes.includes('FCO--HKG'));
    if (filter === '2026') assert(routes.includes('HKG--PVG'));

    if (filter === 'before-2019' || filter === '2024') await page.locator('[data-flightly-section]').screenshot({ path: path.join(screenshots, `flightly-${lang}-${width}-years-${filter}.png`) });
  }
  await page.keyboard.press('Escape');
  assert.equal((await routeIds()).length, 57);
  await page.evaluate(() => document.activeElement?.blur());
}
async function checkContentHeight(page, width) {
  await page.mouse.move(0, 0);
  // Revisit a short list after a long one to catch stale measured heights.
  for (const id of ["JFK", "HND", "TPE", "SZX", "TPE"]) {
    await page.keyboard.press("Escape");
    await page.evaluate(() => document.activeElement?.blur());
    await page.locator(`[data-feature="airport:${id}"]`).focus();
    const panel = page.locator(".flightly-airport-panel");
    const metrics = await panel.evaluate(el => ({
      height: el.getBoundingClientRect().height,
      columns: [...el.querySelectorAll(".flightly-airport-column")].map(column => {
        const body = column.querySelector(".flightly-airport-panel-body");
        const list = body.firstElementChild.getBoundingClientRect();
        const frame = body.getBoundingClientRect();
        return { id: column.dataset.airportId, overflow: body.scrollHeight - body.clientHeight,
          bottom: list.bottom - frame.bottom };
      }),
    }));
    if (id === "SZX") {
      for (const source of ["SZX", "HKG"]) assert(metrics.columns.find(column => column.id === source).overflow > 0,
        `${source}: genuinely long lists still scroll`);
      assert.equal(metrics.columns.find(column => column.id === "CAN").overflow, 0, "A short neighboring column never needs scrolling");
    } else {
      assert(metrics.height < (width === 390 ? 260 : 340), `${id}: short lists shrink below the height cap`);
      for (const column of metrics.columns) {
        assert.equal(column.overflow, 0, `${column.id}: complete short list has no scroll range`);
        assert(column.bottom <= 0, `${column.id}: last row fits without fractional clipping`);
      }
    }
  }
  await page.keyboard.press("Escape");
  await page.evaluate(() => document.activeElement?.blur());
}
async function checkRouteFocusIndicator(page) {
  // A real pointer click focuses the SVG group without :focus-visible. The
  // browser's default rectangular outline must be suppressed in that state too.
  const target = await page.evaluate(() => {
    for (const group of document.querySelectorAll('[data-world-copy="0"] .flightly-route')) {
      const hit = group.querySelector('.flightly-route-hit');
      for (let fraction = .15; fraction < .9; fraction += .15) {
        const p = hit.getPointAtLength(hit.getTotalLength() * fraction).matrixTransform(hit.getScreenCTM());
        if (document.elementFromPoint(p.x, p.y)?.closest('.flightly-route') === group)
          return { id: group.dataset.feature, x: p.x, y: p.y };
      }
    }
    return null;
  });
  assert(target, "A route has a directly clickable point");
  await page.mouse.click(target.x, target.y);
  const route = page.locator(`[data-feature="${target.id}"]`);
  assert(await route.evaluate(el => document.activeElement === el));
  assert.equal(await route.evaluate(el => getComputedStyle(el).outlineStyle), "none", "Pointer focus never draws the black SVG box");
  await page.keyboard.press("ArrowRight");
  assert(await page.evaluate(() => {
    const active = document.activeElement;
    return active.classList.contains("flightly-route") && active.matches(":focus-visible") &&
      getComputedStyle(active).outlineStyle === "none" &&
      parseFloat(getComputedStyle(active.querySelector('.flightly-route-ink')).strokeWidth) >= 2.5;
  }), "Keyboard focus remains visible as a highlighted route");
  await page.keyboard.press("Escape");
  await page.evaluate(() => document.activeElement?.blur());
}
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
    await panel.locator(".flightly-airport-panel-body").first().hover();
    await page.waitForTimeout(280);
    assert.equal(await panel.count(), 1);
    const map = await page.locator(".flightly-viewport").boundingBox();
    await page.mouse.move(map.x + 12, map.y + map.height - 12);
    await page.waitForFunction(() => !document.querySelector(".flightly-airport-panel"), null, { timeout: 1500 });
  }
}
async function checkSharedAirportRegions(page, width) {
  const cases = [["HKG--SZX--CAN", ["HKG", "SZX", "CAN"]], ["ORD--MDW", ["ORD", "MDW"]],
    ["JFK--LGA--EWR", ["JFK", "LGA", "EWR"]], ["PEK--PKX", ["PEK", "PKX"]],
    ["SHA--PVG", ["SHA", "PVG"]], ["HND--NRT", ["HND", "NRT"]]];
  for (const [group, ids] of cases) {
    await page.keyboard.press('Escape'); await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
    const point = await page.evaluate(({ group, ids, width }) => {
      const region = document.querySelector(`[data-world-copy="0"] [data-hover-group="${group}"]`);
      const path = region.querySelector('path'), b = path.getBoundingClientRect();
      const centers = [...document.querySelectorAll('[data-world-copy="0"] .flightly-airport')].map(el => {
        const box = el.getBoundingClientRect();
        return { id: el.dataset.feature.slice(8), x: box.x + box.width / 2, y: box.y + box.height / 2 };
      });
      if (width === 390) { const p = centers.find(p => p.id === ids[0]); return { x: p.x, y: p.y }; }
      for (let y = b.top - 11.5; y <= b.bottom + 11.5; y += .5) for (let x = b.left - 11.5; x <= b.right + 11.5; x += .5) {
        const nearest = [...centers].sort((a, b) => Math.hypot(x - a.x, y - a.y) - Math.hypot(x - b.x, y - b.y))[0];
        if (ids.includes(nearest.id) && Math.hypot(x - nearest.x, y - nearest.y) > 10.2 &&
          document.elementFromPoint(x, y)?.closest('[data-hover-group]')) return { x, y };
      }
      return null;
    }, { group, ids, width });
    assert(point, `${group}: shared hit area extends beyond individual airport circles`);
    if (width === 390) await page.touchscreen.tap(point.x, point.y);
    else await page.mouse.move(point.x, point.y);
    const panel = page.locator('.flightly-airport-panel');
    await panel.waitFor();
    const shown = await panel.locator('[data-airport-id]').evaluateAll(nodes => nodes.map(node => node.dataset.airportId));
    assert.deepEqual([...shown].sort(), [...ids].sort());
    if (width === 1440) {
      for (const id of ids) {
        const marker = await page.locator(`[data-feature="airport:${id}"]`).boundingBox();
        await page.mouse.move(marker.x + marker.width / 2, marker.y + marker.height / 2);
        await page.waitForTimeout(250);
        assert.deepEqual(await panel.locator('[data-airport-id]').evaluateAll(nodes => nodes.map(node => node.dataset.airportId)), shown,
          'Moving within the shared region neither dismisses nor reorders the columns');
      }
    }
  }
  await page.keyboard.press('Escape'); await page.evaluate(() => document.activeElement?.blur());
}

async function checkMobileColumns(page) {
  await page.locator('[data-feature="airport:SZX"]').focus();
  await page.keyboard.press('Enter');
  const columns = page.locator('.flightly-airport-panel-columns');
  assert(await columns.evaluate(el => el.scrollWidth > el.clientWidth));
  const box = await columns.boundingBox();
  const before = await page.locator('.flightly-world').getAttribute('transform');
  const scroll = await page.evaluate(() => scrollY);
  const cdp = await page.context().newCDPSession(page);
  const y = box.y + Math.min(35, box.height / 2);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width * .85, y, id: 1 }] });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove',
    touchPoints: [{ x: box.x + box.width * (.85 - .65 * i / 8), y, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => document.querySelector('.flightly-airport-panel-columns').scrollLeft > 80);
  assert.equal(await page.locator('.flightly-world').getAttribute('transform'), before);
  assert.equal(await page.evaluate(() => scrollY), scroll);
  await cdp.detach();
  await page.keyboard.press('Escape'); await page.evaluate(() => document.activeElement?.blur());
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
    assert.equal(await page.locator('[data-gallery-sort-divider]').count(), 1, 'The Stories sort controls have one divider');
    assert(await page.locator("[data-travel-section-heading]").evaluateAll(headings => headings.every(heading => parseFloat(getComputedStyle(heading).borderBottomWidth) === 1)), "all Travel chapter headings have the same divider");
    assert.equal(await page.locator('[data-world-copy="0"] .flightly-route').count(), 57);
    assert.equal(await page.locator('[data-world-copy="0"] .flightly-airport').count(), 51);
    assert.equal(await page.locator('[data-world-copy]').count(), 3);
    assert.equal(await page.locator('.flightly-airport[tabindex="0"], .flightly-route[tabindex="0"]').count(), 1);
    assert.equal(await page.locator(".flightly-tools button").count(), 3);
    await checkRouteFocusIndicator(page);
    await checkContentHeight(page, width);
    assert(await page.locator(".flightly-route-ink").first().evaluate(el => parseFloat(getComputedStyle(el).strokeWidth) >= 1.3), "route ink is slightly thicker");
    assert.equal(await page.locator('[data-feature="route:FCO--HKG"]').count(), 1);
    assert.equal(await page.locator('[data-feature="route:PVG--SZX"]').count(), 0);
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
    const shenzhenColumn = airportPanel.locator('[data-airport-id="SZX"]');
    assert.equal(await shenzhenColumn.locator('[data-destination-id="SHA"]').count(), 1);
    assert.equal(await shenzhenColumn.locator('[data-destination-id="PVG"]').count(), 0);
    assert.equal(await airportPanel.locator(".flightly-airport-panel-heading").innerText(), lang === "zh" ? "旅行记录" : "Travel history");
    assert.equal(await airportPanel.locator("section").count(), 3);
    assert.equal(await airportPanel.locator('[data-airport-id="HKG"] [data-destination-id="PVG"]').count(), 1, "Shared destinations stay in each airport's own history");
    assert.equal(await airportPanel.locator('[data-airport-id="HKG"] [data-destination-id="SHA"]').count(), 0, "No destination is attributed to another airport");
    assert.equal(await airportPanel.locator("[data-uncertain-destination-id]").count(), 0);
    assert.equal(await shenzhenColumn.locator('[data-destination-id="ICN"]').count(), 1);
    assert((await shenzhenColumn.locator('[data-destination-id="ICN"]').innerText()).includes(lang === "zh" ? "仁川" : "Incheon"));
    for (const code of ["SHE", "KWE", "HGH"]) assert.equal(await shenzhenColumn.locator(`[data-destination-id="${code}"]`).count(), 1);
    assert((await shenzhenColumn.locator('[data-destination-id="hohhot-baita"]').innerText()).includes(lang === "zh" ? "白塔" : "Baita"));
    assert(!(await airportPanel.innerText()).includes(lang === "zh" ? "机场待确认" : "Airport to confirm"));
    const panelBounds = await airportPanel.boundingBox();
    const mapBounds = await viewport.boundingBox();
    assert(panelBounds.x >= mapBounds.x - 1 && panelBounds.x + panelBounds.width <= mapBounds.x + mapBounds.width + 1,
      "Airport panel stays within map width");
    if (width === 390) assert(panelBounds.y >= mapBounds.y + mapBounds.height - 1, "Mobile columns sit below the short map");
    else assert(panelBounds.y >= mapBounds.y && panelBounds.y + panelBounds.height <= mapBounds.y + mapBounds.height + 1,
      "Desktop airport panel stays inside the map");
    await section.screenshot({ path: path.join(screenshots, `flightly-${lang}-${width}-destinations.png`) });
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await section.screenshot({ path: path.join(screenshots, `flightly-${lang}-${width}-destinations-dark.png`) });
    await page.evaluate(() => document.documentElement.classList.remove("dark"));
    if (width === 1440) {
      const listBody = shenzhenColumn.locator(".flightly-airport-panel-body");
      const neighborScroll = await airportPanel.locator('[data-airport-id="HKG"] .flightly-airport-panel-body').evaluate(el => el.scrollTop);
      const headingTop = await shenzhenColumn.locator('h3').evaluate(el => el.getBoundingClientRect().top);
      await listBody.hover();
      await page.waitForTimeout(260);
      assert.equal(await airportPanel.count(), 1, "the list stays open while the pointer enters it");
      assert(await listBody.evaluate(el => el.scrollHeight > el.clientHeight), "long destination lists are scrollable");
      const pageScroll = await page.evaluate(() => scrollY);
      await page.mouse.wheel(0, 140);
      await page.waitForFunction(() => document.querySelector('[data-airport-id="SZX"] .flightly-airport-panel-body')?.scrollTop > 0);
      assert.equal(await page.evaluate(() => scrollY), pageScroll, "scrolling the list does not scroll the page");
      assert.equal(await airportPanel.locator('[data-airport-id="HKG"] .flightly-airport-panel-body').evaluate(el => el.scrollTop), neighborScroll, "Each column scrolls independently");
      assert.equal(await shenzhenColumn.locator('h3').evaluate(el => el.getBoundingClientRect().top), headingTop, "The airport column heading stays visible");
    }
    await page.keyboard.press("Escape");
    await page.evaluate(() => { document.activeElement?.blur(); });
    if (width === 1440) {
      await page.locator('[data-feature="airport:ORD"]').hover();
      assert((await airportPanel.innerText()).includes("ORD"), "mouse hover opens the airport destination list");
      const listBody = airportPanel.locator('[data-airport-id="ORD"] .flightly-airport-panel-body');
      await listBody.hover();
      await page.waitForTimeout(260);
      assert.equal(await airportPanel.count(), 1, "the list stays open while the pointer enters it");
      assert.equal(await listBody.evaluate(el => el.scrollTop), 0, "switching airports starts at the top of the list");
      await page.keyboard.press("Escape");
      assert.equal(await page.locator(".flightly-airport-panel").count(), 0, "Escape dismisses a hovered list without needing focus");
      await page.mouse.move(0, 0);
      await checkAirportHoverBridge(page);
    }
    await checkSharedAirportRegions(page, width);
    if (width === 390) await checkMobileColumns(page);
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
    await page.waitForFunction(previous => document.querySelector('.flightly-world').getAttribute('transform') !== previous,
      before, { timeout: 3000 });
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
    await checkYearFilters(page, lang, width);
    await checkYearRange(page, width, lang);
    await section.screenshot({ path: path.join(screenshots, `flightly-${lang}-${width}-light.png`) });
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await section.screenshot({ path: path.join(screenshots, `flightly-${lang}-${width}-dark.png`) });
    assert.deepEqual(errors, []);
    results.push({ width, lang, routes: 57, airports: 51, errors });
    await page.close();
  }
  // Ordinary motion remains restrained and no animation timer or aircraft exists.
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "no-preference" });
  await page.goto(`${base}/travel/`, { waitUntil: "networkidle" });
  const exiting = page.locator('[data-world-copy="0"] [data-flight-route="FCO--HKG"]');
  await exiting.evaluate(el => { el.dataset.continuityCheck = 'same-node'; });
  await page.evaluate(() => {
    const route = document.querySelector('[data-world-copy="0"] [data-flight-route="FCO--HKG"]');
    window.flightlyFadeSample = new Promise(resolve => {
      function capture(event) {
        if (event.propertyName !== 'opacity' || route.dataset.yearVisible !== 'false') return;
        route.removeEventListener('transitionrun', capture);
        // Sample a real browser transition at a deterministic point rather
        // than relying on wall-clock timing across parallel Chrome processes.
        for (const animation of route.getAnimations()) { animation.pause(); animation.currentTime = 80; }
        resolve({ opacity: Number(getComputedStyle(route).opacity), visibility: getComputedStyle(route).visibility,
          interactive: route.hasAttribute('data-feature'), aria: route.getAttribute('aria-hidden'), hit: getComputedStyle(route.querySelector('.flightly-route-hit')).pointerEvents });
      }
      route.addEventListener('transitionrun', capture);
    });
  });
  await page.locator('[data-flight-year="2024"]').click();
  const fade = await page.evaluate(() => window.flightlyFadeSample);
  assert(fade.opacity > 0 && fade.opacity < 1 && fade.visibility === 'visible', 'Outgoing routes remain painted during their fade');
  assert(!fade.interactive && fade.aria === 'true' && fade.hit === 'none', 'Fading routes immediately stop receiving pointer and keyboard input');
  await exiting.evaluate(el => { for (const animation of el.getAnimations()) animation.play(); });
  await page.locator('[data-flight-year="before-2019"]').click();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-world-copy="0"] [data-flight-route="FCO--HKG"]')).opacity === '1');
  assert.equal(await exiting.getAttribute('data-continuity-check'), 'same-node', 'Rapid changes reuse the same SVG node');
  assert.equal(await exiting.evaluate(el => getComputedStyle(el).opacity), '1');
  await page.locator('[data-flight-year="2026"]').focus();
  await page.keyboard.press('Escape');
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  assert.equal(await page.locator(".flightly-world").evaluate(el => getComputedStyle(el).transitionDuration), "0.22s");
  assert.equal(await page.locator(".flightly-map animate, .flightly-map animateMotion, .flightly-map canvas").count(), 0);
  await page.close();
  // The complete map is available before hydration and without JavaScript.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const staticPage = await context.newPage();
  await staticPage.goto(`${base}/travel/`, { waitUntil: "domcontentloaded" });
  assert.equal(await staticPage.locator('[data-world-copy="0"] .flightly-route-ink').count(), 57);
  await context.close();
  console.log(JSON.stringify({ base, checks: results, staticMap: true, screenshots }, null, 2));
} finally {
  await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
}
