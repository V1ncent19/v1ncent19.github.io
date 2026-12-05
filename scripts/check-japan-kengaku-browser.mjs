#!/usr/bin/env node
/** Regional reading/map regression. Set PLAYWRIGHT_MODULE and CHROME_PATH locally. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
await fs.mkdir(path.join(root,'output/japan-kengaku'),{recursive:true});
const out = path.join(root, 'out');
const types = { '.html':'text/html', '.txt':'text/x-component', '.js':'application/javascript', '.css':'text/css', '.json':'application/json', '.woff2':'font/woff2', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp' };
const server = http.createServer(async (req,res) => {
  try {
    let name = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(name.endsWith('/')) name += req.headers.rsc === '1' ? 'index.txt' : 'index.html';
    const file = path.resolve(out, `.${name}`);
    if(!file.startsWith(out + path.sep)) throw Error('invalid path');
    const bytes = await fs.readFile(file);
    res.setHeader('Content-Type',types[path.extname(file)] || 'application/octet-stream');
    res.end(bytes);
  } catch {res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH,headless:true,args:['--no-proxy-server','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const results=[];
const index=JSON.parse(await fs.readFile('content/travel/japan-kengaku/index.json','utf8'));
const coreIds=index.regions[0].placeIds;
const broadIds=index.regions[1].placeIds;
const articles=JSON.parse(await fs.readFile('content/travel/japan-kengaku/hangar-articles.json','utf8'));
const paragraphById=new Map(articles.articles.flatMap(a=>a.sections.flatMap(s=>s.blocks.filter(b=>b.type==='paragraph').map(b=>[b.id,b.text]))));
async function cameraSettled(page) {
  await page.waitForTimeout(120);
  await page.waitForFunction(()=>{
    const signature=[...document.querySelectorAll('.place-record-marker')].map(e=>e.style.transform).join('|');
    const previous=window.__cameraCheck;
    if(!previous||previous.signature!==signature){window.__cameraCheck={signature,since:performance.now()};return false;}
    return performance.now()-previous.since>250;
  },null,{timeout:8000});
}
async function markerPaint(page,id) {
  return page.locator(`.place-record-marker[data-place-record-id="${id}"]`).evaluate(el=>{
    const style=selector=>getComputedStyle(el.querySelector(selector));
    return {color:getComputedStyle(el).color,fill:style('.place-record-marker-core').fill,
      dash:style('.place-record-marker-core').strokeDasharray,
      ringOpacity:Number(style('.place-record-marker-hot-ring').opacity),
      animation:style('.place-record-marker-pulse').animationName,
      duration:style('.place-record-marker-pulse').animationDuration};
  });
}
async function frames(page) {
  return page.locator('.place-record-map').evaluate(map=>{
    const r=map.getBoundingClientRect();
    return {width:r.width,height:r.height,points:Object.fromEntries([...map.querySelectorAll('.place-record-marker')].map(e=>{
      const b=e.getBoundingClientRect();return [e.dataset.placeRecordId,{x:b.x+b.width/2-r.x,y:b.y+b.height/2-r.y,display:getComputedStyle(e).display}];
    }))};
  });
}
function inside(frame,id){const p=frame.points[id];assert(p&&p.display!=='none',id+' marker must remain present');assert(p.x>=10&&p.x<=frame.width-10&&p.y>=10&&p.y<=frame.height-10,id+' must be within regional frame '+JSON.stringify(p));}
function sameCamera(before,after){for(const id of Object.keys(before.points))assert(Math.hypot(before.points[id].x-after.points[id].x,before.points[id].y-after.points[id].y)<2,'camera moved within a region: '+id);}
async function jump(page,id) {
  await page.evaluate(id=>{
    dispatchEvent(new WheelEvent('wheel',{deltaY:1}));
    const el=document.getElementById(id), map=document.querySelector('[data-log-map]');
    const top=innerWidth<1024?Math.max(0,map.getBoundingClientRect().bottom):0;
    const line=top>0?top+(innerHeight-top)*.35:innerHeight*.475;
    scrollTo({top:el.getBoundingClientRect().top+scrollY-line+4,behavior:'instant'});
  },id);
}
async function region(page,id){await page.waitForFunction(id=>document.querySelector('.place-record-map').dataset.readingRegion===id,id);await cameraSettled(page);assert.equal(await page.locator('.place-record-marker').count(),32);}
async function alignTrigger(page,paragraphId,pairId) {
  const trigger=page.locator(`#${paragraphId} [data-comparison="${pairId}"]`);
  await trigger.evaluate(el=>{
    dispatchEvent(new WheelEvent('wheel',{deltaY:1}));
    const map=document.querySelector('[data-log-map]');
    const top=innerWidth<1024?Math.max(0,map.getBoundingClientRect().bottom):0;
    const line=top+(innerHeight-top)*.6;
    scrollTo({top:el.getBoundingClientRect().top+scrollY-line,behavior:'instant'});
  });
  await page.waitForTimeout(80);
  return trigger;
}
async function landed(page,id) {
  await page.waitForFunction(id=>{
    const map=document.querySelector('[data-log-map]');
    const top=innerWidth<1024?Math.max(0,map.getBoundingClientRect().bottom):0;
    const line=top>0?top+(innerHeight-top)*.35:innerHeight*.475;
    return Math.abs(document.getElementById(id).getBoundingClientRect().top-line)<12;
  },id);
}
async function comparisonReady(page,label) {
  await page.waitForFunction(label=>[...document.querySelectorAll('.place-comparison-popover')].some(el=>
    el.getAttribute('aria-label')===label && getComputedStyle(el).visibility==='visible' &&
    Number(getComputedStyle(el).opacity)>.99 && el.querySelector('.place-comparison-excerpt')?.innerText.trim()),label,{timeout:5000}).catch(async error=>{
      await page.screenshot({path:root+'/output/japan-kengaku/comparison-timeout.png'});
      console.log(JSON.stringify(await page.evaluate(label=>({label,focus:document.activeElement?.outerHTML,scrollY,expanded:[...document.querySelectorAll('[data-comparison][aria-expanded="true"]')].map(el=>el.outerHTML),popovers:[...document.querySelectorAll('.place-comparison-popover')].map(el=>({html:el.outerHTML,opacity:getComputedStyle(el).opacity,visibility:getComputedStyle(el).visibility})),active:[...document.querySelectorAll('.place-record-story .is-active')].map(el=>el.id)}),label)));
      throw error;
    });
}
async function checkArticles(page,width,lang) {
  assert.equal(await page.locator('.place-article-photo').count(),5);
  assert.equal(await page.locator('[data-comparison]').count(),10);
  assert.equal(await page.locator('.place-record-recommendation').count(),10);
  for(const place of ['jal-sky-museum','ana-blue-hangar','ghibli-museum','morinaga-morium-tsurumi','nissan-yokohama','ichigaya-memorial','bank-of-japan','ozu-washi','tokyo-stock-exchange','house-of-representatives','akasaka-palace','kyoto-state-guest-house'])
    assert.equal(await page.locator(`#${place} .place-record-article`).count(),1,place+' has its authored review');
  assert.equal(await page.locator('#ozu-washi .place-record-recommendation, #tokyo-stock-exchange .place-record-recommendation').count(),0,'unrated places remain unrated');
  for(const id of ['akasaka-palace','kyoto-state-guest-house']) {
    await jump(page,id);await region(page,id==='akasaka-palace'?'tokyo-yokohama':'keihan');
    await page.waitForFunction(id=>document.getElementById(id).classList.contains('is-active'),id);
    assert.deepEqual(await page.locator('.place-record-marker.active').evaluateAll(es=>es.map(e=>e.dataset.placeRecordId)),[id]);
  }
  for(const ref of await page.locator('[data-paragraph-reference]').all()) {
    const id=await ref.getAttribute('data-paragraph-reference');
    assert.equal((await ref.innerText()).replace(/\s/g,''),paragraphById.get(id).replace(/\s/g,''),'shared review uses canonical prose');
    assert.equal(await page.locator(`#${id}`).count(),1,'shared prose has no duplicate anchor');
  }
  await page.evaluate(()=>document.fonts.ready);
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  const {root:documentRoot}=await cdp.send('DOM.getDocument');
  const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:documentRoot.nodeId,selector:'#jal-common-arrival'});
  const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
  assert(fonts.some(font=>font.isCustomFont&&font.familyName.includes('GenWanMin')&&font.glyphCount>0),'mixed Chinese/Japanese prose uses the bundled webfont');
  await cdp.detach();
  assert((await page.locator('#jal-2025-change-4').innerText()).includes('不太确定是不是单纯我遇到的讲解员不一样'));
  for(const articleId of ['haneda-hangars-intro','hangars-comparison','hangars-booking']) {
    await jump(page,articleId);await region(page,'tokyo-yokohama');
    await page.waitForFunction(()=>document.querySelectorAll('.place-record-marker.active').length===2);
    await page.waitForFunction(id=>{
      const el=document.getElementById(id);
      return el.classList.contains('is-active') && Number(getComputedStyle(el,'::before').opacity)>.99;
    },articleId);
    assert.equal(await page.locator('.place-record-story .is-active').count(),1,'only the current text section has an activation bar');
    if(articleId==='hangars-comparison')await page.screenshot({path:root+`/output/japan-kengaku/shared-active-${width}-${lang}.png`});
    assert.deepEqual((await page.locator('.place-record-marker.active').evaluateAll(es=>es.map(e=>e.dataset.placeRecordId))).sort(),['ana-blue-hangar','jal-sky-museum']);
  }
  const camera=await frames(page);
  for(const pair of articles.comparisons) {
    const trigger=await alignTrigger(page,pair.later.paragraphId,pair.id);
    const before=await page.evaluate(()=>scrollY);
    if(width>=1024)await trigger.hover();else await trigger.tap();
    const popover=page.getByRole('dialog',{name:`${pair.earlier.label} · ${pair.title}`});
    await comparisonReady(page,`${pair.earlier.label} · ${pair.title}`);
    const excerpt=(await popover.locator('.place-comparison-excerpt').innerText()).replace(/\s/g,'');
    assert.equal(excerpt,paragraphById.get(pair.earlier.paragraphId).replace(/【\d+】|\s/g,''));
    const box=await popover.boundingBox();
    const map=await page.locator('[data-log-map]').boundingBox();
    if(!(box.x>=0&&box.x+box.width<=width+1&&box.y>=0&&box.y+box.height<=900))await page.screenshot({path:root+`/output/japan-kengaku/comparison-overflow-${width}.png`});
    assert(box.x>=0&&box.x+box.width<=width+1&&box.y>=0&&box.y+box.height<=900,'comparison must fit viewport '+JSON.stringify({width,pair:pair.id,box,map}));
    if(width<1024)assert(box.y>=map.y+map.height,'comparison must remain below mobile map');
    else {assert(box.x>=map.x+map.width,'comparison must stay in story column');await popover.locator('header strong').hover();await page.waitForTimeout(230);assert(await popover.isVisible(),'pointer can enter popover');}
    const after=await page.evaluate(()=>scrollY);
    if(Math.abs(after-before)>=2)await page.screenshot({path:root+`/output/japan-kengaku/comparison-scroll-${width}.png`});
    assert(Math.abs(after-before)<2,'preview must not scroll '+JSON.stringify({width,pair:pair.id,before,after}));
    sameCamera(camera,await frames(page));
    if(pair.id==='jal-change-0')await page.screenshot({path:root+`/output/japan-kengaku/comparison-${width}-${lang}.png`});
    await popover.getByRole('button',{name:lang==='zh'?'查看对应段落':'Go to this passage'}).click();
    await landed(page,pair.earlier.paragraphId);
    const reverse=await alignTrigger(page,pair.earlier.paragraphId,pair.id);
    await reverse.focus();
    // Explicit keyboard activation also reopens a focused preview after scrolling.
    await reverse.press('Enter');
    const opposite=page.getByRole('dialog',{name:`${pair.later.label} · ${pair.title}`});await comparisonReady(page,`${pair.later.label} · ${pair.title}`);
    assert.equal((await opposite.locator('.place-comparison-excerpt').innerText()).replace(/\s/g,''),paragraphById.get(pair.later.paragraphId).replace(/【\d+】|\s/g,''));
    await page.keyboard.press('Tab');
    assert.equal(await opposite.getByRole('button').first().evaluate(el=>el===document.activeElement),true,'keyboard can enter comparison');
    await page.keyboard.press('Escape');await opposite.waitFor({state:'detached'});
    assert.equal(await reverse.evaluate(el=>el===document.activeElement),true,'Escape restores trigger focus');
    sameCamera(camera,await frames(page));
  }
  await jump(page,'ana-hangar');await page.waitForSelector('#ana-blue-hangar.is-active');
  assert.equal(await page.locator('.place-record-shared.is-active').count(),0,'shared bars clear after returning to a place');
  await page.screenshot({path:root+`/output/japan-kengaku/hangars-${width}-${lang}.png`});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow');
}
async function check(width,lang='zh',reduce=false) {
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<1024,reducedMotion:reduce?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://basemaps.cartocdn.com/**/style.json',route=>route.fulfill({json:{version:8,sources:{},layers:[{id:'bg',type:'background',paint:{'background-color':'#e8ede8'}}]}}));
  await page.goto(base+'/travel/'+(lang==='zh'?'zh/':'')+'japan-kengaku/');
  await page.waitForSelector('[data-map-visual-ready="true"]');
  await page.waitForFunction(()=>!document.body.classList.contains('tl-veil-boot')&&!document.body.classList.contains('tl-veil-open'));
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('[data-place-region]').count(),3);
  assert.equal(await page.locator('[data-place-record]').count(),32);
  assert.equal(await page.locator('.place-record-marker').count(),32);
  assert.equal(new Set(await page.locator('[data-place-record]').evaluateAll(es=>es.map(e=>e.id))).size,32);
  assert.equal(await page.locator('[data-place-region="tokyo-yokohama"] [data-place-status="visited"] [data-place-record]').count(),11);
  assert.equal(await page.locator('[data-place-region="tokyo-yokohama"] [data-place-status="wishlist"] [data-place-record]').count(),7);
  assert.equal(await page.locator('[data-place-region="greater-tokyo"] [data-place-record]').count(),12);
  assert.equal(await page.locator('[data-place-region="keihan"] [data-place-record]').count(),2);
  assert.equal(await page.locator('.tnav-row').count(),3);
  await jump(page,'region-tokyo-yokohama');await region(page,'tokyo-yokohama');
  const core=await frames(page);for(const id of coreIds)inside(core,id);
  await page.locator('.place-record-marker[data-place-record-id="ghibli-museum"]').click();
  await page.waitForSelector('#ghibli-museum.is-active');
  await page.waitForFunction(()=>{const map=document.querySelector('[data-log-map]');const top=innerWidth<1024?Math.max(0,map.getBoundingClientRect().bottom):0;const line=top>0?top+(innerHeight-top)*.35:innerHeight*.475;return Math.abs(document.getElementById('ghibli-museum').getBoundingClientRect().top-line)<12;});
  await cameraSettled(page);
  sameCamera(core,await frames(page));
  await page.mouse.move(1,1);
  await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('[data-place-record-id="ghibli-museum"] .place-record-marker-hot-ring')).opacity)>.999);
  const visitedPaint=await markerPaint(page,'ghibli-museum');
  assert(visitedPaint.ringOpacity>.99,'reading activation shows the settled ring');
  assert.equal(visitedPaint.fill,visitedPaint.color,'visited core stays solid');
  assert.equal(visitedPaint.animation==='none',reduce,'visited pulse respects reduced motion');
  if(!reduce)assert.equal(visitedPaint.duration,'2.6s');
  await page.screenshot({path:root+`/output/japan-kengaku/marker-visited-${width}-${lang}.png`});
  await jump(page,'ajinomoto-kawasaki');await page.waitForSelector('#ajinomoto-kawasaki.is-active');await cameraSettled(page);
  sameCamera(core,await frames(page));
  await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('[data-place-record-id="ajinomoto-kawasaki"] .place-record-marker-hot-ring')).opacity)>.999);
  const wishlistPaint=await markerPaint(page,'ajinomoto-kawasaki');
  assert(wishlistPaint.ringOpacity>.99,'wishlist reading activation shows its ring');
  assert.notEqual(wishlistPaint.color,visitedPaint.color,'wishlist activation keeps its own orange accent');
  assert.equal(wishlistPaint.fill,'none','wishlist core stays transparent and hollow');
  assert.notEqual(wishlistPaint.dash,'none','wishlist keeps the globe dashed symbol');
  assert.equal(wishlistPaint.animation==='none',reduce,'wishlist pulse respects reduced motion');
  const inactivePaint=await markerPaint(page,'ghibli-museum');
  assert(inactivePaint.ringOpacity<.01,'previous reading marker deactivates');
  assert.equal(inactivePaint.animation,'none','inactive markers do not keep pulsing');
  await page.screenshot({path:root+`/output/japan-kengaku/marker-wishlist-${width}-${lang}.png`});
  await page.screenshot({path:root+'/output/japan-kengaku/regions-'+width+'-'+lang+'.png'});
  await jump(page,'region-greater-tokyo');await region(page,'greater-tokyo');
  const broad=await frames(page);for(const id of [...coreIds,...broadIds])inside(broad,id);
  const distance=f=>Math.hypot(f.points['jal-sky-museum'].x-f.points['ghibli-museum'].x,f.points['jal-sky-museum'].y-f.points['ghibli-museum'].y);
  assert(distance(broad)<distance(core)*.65,'Greater Tokyo must be wider than the core');
  await jump(page,'kirin-fuji-gotemba');await page.waitForSelector('#kirin-fuji-gotemba.is-active');await cameraSettled(page);sameCamera(broad,await frames(page));
  // A direct core-to-Keihan jump must skip the intervening Greater Tokyo camera.
  await jump(page,'region-tokyo-yokohama');await region(page,'tokyo-yokohama');
  await page.evaluate(()=>{window.__regionTransitions=[];const map=document.querySelector('.place-record-map');new MutationObserver(()=>window.__regionTransitions.push(map.dataset.readingRegion)).observe(map,{attributes:true,attributeFilter:['data-reading-region']});});
  if(width>=1024){await page.locator('.tnav-rail .tnav-tick').last().click();}
  else {await page.getByRole('button',{name:lang==='zh'?'目录':'Chapter index',exact:true}).click();await page.locator('.tnav-row').last().click();}
  await region(page,'keihan');
  await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(()=>[...new Set(window.__regionTransitions)]),['keihan'],'jump must not refocus intermediate regions');
  const keihan=await frames(page);inside(keihan,'kyoto-state-guest-house');inside(keihan,'suntory-yamazaki');
  await checkArticles(page,width,lang);
  await page.evaluate(()=>{dispatchEvent(new WheelEvent('wheel',{deltaY:-1}));scrollTo({top:0,behavior:'instant'});});await region(page,'overview');
  assert.equal(await page.locator('.place-record-marker').evaluateAll(es=>es.filter(e=>getComputedStyle(e).display==='none').length),0);
  assert.deepEqual(errors,[]);
  results.push({width,lang,reduce,regions:3,places:32,photos:5,bidirectionalPairs:5,sharedHighlights:true,markerEffects:{visited:visitedPaint,wishlist:wishlistPaint},keyboardAndTouch:true,coreAndBroadContainment:true,stableWithinRegion:true,directRegionalJump:true,allMarkersRetained:true,errors});
  await page.close();
}
try {
  const selected=process.argv.find(arg=>arg.startsWith('--case='))?.slice(7);
  if(!selected||selected==='desktop')await check(1440);
  if(!selected||selected==='mobile')await check(390);
  if(!selected||selected==='en')await check(1440,'en',true);
  await fs.writeFile(root+'/output/japan-kengaku/region-check'+(selected?`-${selected}`:'')+'.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));
}
finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
