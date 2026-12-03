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
async function cameraSettled(page) {
  await page.waitForTimeout(120);
  await page.waitForFunction(()=>{
    const signature=[...document.querySelectorAll('.place-record-marker')].map(e=>e.style.transform).join('|');
    const previous=window.__cameraCheck;
    if(!previous||previous.signature!==signature){window.__cameraCheck={signature,since:performance.now()};return false;}
    return performance.now()-previous.since>250;
  },null,{timeout:8000});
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
async function check(width,lang='zh',reduce=false) {
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:reduce?'reduce':'no-preference'});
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
  await jump(page,'ajinomoto-kawasaki');await page.waitForSelector('#ajinomoto-kawasaki.is-active');await cameraSettled(page);
  sameCamera(core,await frames(page));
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
  await page.evaluate(()=>{dispatchEvent(new WheelEvent('wheel',{deltaY:-1}));scrollTo({top:0,behavior:'instant'});});await region(page,'overview');
  assert.equal(await page.locator('.place-record-marker').evaluateAll(es=>es.filter(e=>getComputedStyle(e).display==='none').length),0);
  assert.deepEqual(errors,[]);
  results.push({width,lang,reduce,regions:3,places:32,coreAndBroadContainment:true,stableWithinRegion:true,directRegionalJump:true,allMarkersRetained:true,errors});
  await page.close();
}
try {await check(1440);await check(390);await check(1440,'en',true);await fs.writeFile(root+'/output/japan-kengaku/region-check.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));}
finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
