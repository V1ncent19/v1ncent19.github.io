/** Production check for loading optimization with the existing radial entrance. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'output/playground-performance');
await fs.mkdir(output,{recursive:true});
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const mime={'.html':'text/html','.txt':'text/x-component','.js':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
const server=http.createServer(async(req,res)=>{
  try{
    let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(name.endsWith('/'))name+=req.headers.rsc==='1'?'index.txt':'index.html';
    const file=path.resolve(root,'out','.'+name);
    if(!file.startsWith(path.join(root,'out')+path.sep))throw Error('Invalid path');
    res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');
    res.end(await fs.readFile(file));
  }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,
  args:['--no-proxy-server','--disable-gpu-shader-disk-cache']});
const results=[];
try{
  for(const options of [{width:1280,music:false,reduce:false,keyboard:true},{width:390,music:false,reduce:false},
    {width:1280,music:true,reduce:false},{width:390,music:true,reduce:false},{width:1280,music:false,reduce:true}]){
    const {width,music,reduce}=options;
    const page=await browser.newPage({viewport:{width,height:800},hasTouch:width<720,reducedMotion:reduce?'reduce':'no-preference'});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    const gpuErrors=[];page.on('console',message=>{if(message.type()==='error'&&/WebGLProgram|Sundial preparation failed/.test(message.text()))gpuErrors.push(message.text());});
    await page.addInitScript(()=>{
      const data=window.__openingCheck={frames:[],warmSeen:false,warmInterfacePainted:false,earlyEntry:false,
        entryMask:null,radii:[],longTasks:[],clickedAt:0,revealAt:0,doneAt:0};
      new PerformanceObserver(list=>{for(const task of list.getEntries())data.longTasks.push({at:task.startTime,ms:task.duration});})
        .observe({type:'longtask',buffered:true});
      let previous=0;
      function sample(now){
        const root=document.querySelector('.playground-sundial');
        const warming=root?.hasAttribute('data-preparing-iris');
        if(warming){
          data.warmSeen=true;if(document.querySelector('.sundial-opening-options'))data.earlyEntry=true;
          const ui=document.querySelector('.sundial-interface');
          if(ui){const style=getComputedStyle(ui);if(style.visibility==='visible'&&Number(style.opacity)>.9)data.warmInterfacePainted=true;}
        }
        if(data.clickedAt&&!warming&&root?.dataset.opening==='revealing'){
          if(!data.revealAt)data.revealAt=now;
          const veil=document.querySelector('.sundial-opening');
          if(veil){const style=getComputedStyle(veil);data.entryMask=style.maskImage;data.radii.push(parseFloat(style.getPropertyValue('--sundial-iris-radius')));}
        }
        if(data.revealAt&&root?.dataset.opening==='done'&&!data.doneAt)data.doneAt=now;
        if(previous)data.frames.push({at:now,ms:now-previous,phase:root?.dataset.opening,warming});
        previous=now;requestAnimationFrame(sample);
      }requestAnimationFrame(sample);
    });
    const started=performance.now();
    await page.goto(`http://127.0.0.1:${server.address().port}/playground/`,{waitUntil:'domcontentloaded'});
    const button=page.getByRole('button',{name:music?'Enter with music':'Enter quietly',exact:true});
    await button.waitFor({timeout:90000});
    const readyMs=performance.now()-started;
    assert.equal(await page.locator('.sundial-loading-cover,[data-preparing-iris]').count(),0,'prewarm resets before offering entry');
    await page.evaluate(()=>window.__openingCheck.clickedAt=performance.now());
    if(options.keyboard){await button.focus();await page.keyboard.press('Enter');}else await button.click();
    await page.waitForSelector('[data-opening="done"]',{timeout:30000});
    await page.waitForTimeout(850);
    assert.equal(await page.locator('.sundial-opening,.sundial-loading-cover').count(),0);
    assert.equal(await page.locator('.playground-scene').getAttribute('aria-busy'),'false');
    const data=await page.evaluate(()=>{
      const gl=document.querySelector('.playground-scene canvas').getContext('webgl2');
      const debug=gl.getExtension('WEBGL_debug_renderer_info');
      return {...window.__openingCheck,renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null};
    });
    assert.equal(data.earlyEntry,false);
    assert.equal(data.warmSeen,!reduce);
    if(!reduce){
      assert(data.warmInterfacePainted,'controls actually paint under the loading cover');
      assert(data.entryMask?.startsWith('radial-gradient'),'visible entry retains the existing radial mask');
      assert(data.radii[0]>data.radii.at(-1),'the original veil shrinks toward the title dot');
      assert(data.doneAt-data.revealAt>=1450&&data.doneAt-data.revealAt<2000,'visible duration remains the original 1.55 seconds');
    }
    await page.screenshot({path:path.join(output,`opening-${width}-${music?'music':'quiet'}-${reduce?'reduced':'normal'}.png`)});
    await page.locator('.sundial-menu-logs [data-window-index="0"]').click();
    await page.waitForSelector('[data-stage="preview"]');
    await page.keyboard.press('Escape');if(width<720)await page.keyboard.press('Escape');
    await page.waitForSelector('[data-stage="menu"]');
    assert.deepEqual(errors,[]);assert.deepEqual(gpuErrors,[]);
    const frames=data.frames.filter(frame=>frame.at>=data.clickedAt&&!frame.warming&&frame.phase==='revealing').map(frame=>frame.ms).sort((a,b)=>a-b);
    results.push({...options,renderer:data.renderer,readyMs,warmSeen:data.warmSeen,warmInterfacePainted:data.warmInterfacePainted,
      revealMs:data.doneAt-data.revealAt,entranceMaxMs:frames.at(-1)??0,entranceP95Ms:frames[Math.floor(frames.length*.95)]??0,
      over50ms:frames.filter(ms=>ms>50).length,preEntryLongTasks:data.longTasks.filter(task=>task.at>=data.clickedAt&&task.at<data.revealAt),errors});
    await page.close();
  }
  const page=await browser.newPage();
  await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl/.test(type)?null:original.call(this,type,...args);};});
  await page.goto(`http://127.0.0.1:${server.address().port}/playground/`);
  await page.waitForSelector('[data-opening="done"]');
  assert.equal(await page.locator('.sundial-loading-cover').count(),0);
  assert(await page.locator('.playground-page a[href^="/travel/"]').count()>0);
  results.push({webglUnavailable:true,loadingReleased:true});await page.close();
  await fs.writeFile(path.join(output,'opening-check.json'),JSON.stringify(results,null,2));
  console.log(JSON.stringify(results));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
