'use strict';
/* Chromium exercises the actual popup, content script and closed-shadow behavior
   on synthetic accounts only. No account requests leave the browser. */
const assert=require('node:assert/strict');
const path=require('node:path');
const launch=require('./chromium-fixture.cjs');
const {fixture,popup,installComparison,bounds,grayscale,errors}=require('./browser-smoke.cjs');
const manifest=require('../extension/manifest.json');

async function dashboard(browser,width,language,theme){
  const page=await popup(browser,width,{language,theme});
  const label=[width,language,theme,'Ultra'].join('/');
  try{
    await installComparison(page);
    await page.evaluate(()=>{
      // Populate a live two-period account and a separate weekly-only profile.
      // Stop only mock polling, keep the production countdown running.
      clearInterval(refreshTimer);
      const H=3600000,at=fixture.now;
      state.updatedAt=at;
      state.usage.effort='ultra';
      for(const w of state.usage.windows){
        w.tierRates={high:5,max:10,ultra:20};
        w.tierContext={model:state.usage.model,speed:'fast'};
      }
      state.usage.resets.details[0].expiresAt=at+H;
      profiles=profiles.map(p=>p.active?{...p,state,connected:true}:p);
      render();
    });
    const data=await page.evaluate(()=>({
      dots:document.querySelectorAll('.effort-chip[data-effort=ultra] .on').length,
      speed:document.querySelector('#poolInfo .speed-chip').textContent,
      tiers:[...document.querySelectorAll('.tier-estimate')].map(e=>[e.dataset.level,e.querySelector('b').textContent]),
      active:document.querySelector('.tier-estimate[aria-current=true]').dataset.level,
      accountTips:[...document.querySelectorAll('.profile')].map(e=>e.querySelectorAll('.redeem-time').length),
      heights:[document.body.scrollHeight,document.documentElement.scrollHeight],
      widths:[document.body.scrollWidth,document.documentElement.scrollWidth]
    }));
    assert.equal(data.dots,5);
    assert.match(data.speed,/1\.5x/);
    assert.deepEqual(data.tiers.map(t=>t[0]),['high','max','ultra']);
    assert.equal(data.active,'ultra');
    assert.match(data.tiers[0][1],/1[hч] 2[34][mм]/);
    assert.match(data.tiers[1][1],/4[12][mм]/);
    assert.match(data.tiers[2][1],/2[01][mм]/);
    assert.deepEqual(data.accountTips,[0,1],'cached work account cannot recommend a redemption');
    assert.ok(data.heights.every(v=>v<=600)&&data.widths.every(v=>v<=width),JSON.stringify(data));
    await bounds(page,label);
    await page.locator('.tier-list').scrollIntoViewIfNeeded();
    await grayscale(page,label,{'.effort-chip[data-effort=ultra]':theme==='dark'?'#b794ff':'#6c38c2'});
    await page.locator('.reset-advice').scrollIntoViewIfNeeded();
    assert.match(await page.locator('.reset-advice .redeem-time').innerText(),language==='ru'?/Лучшее время/:/Best time to redeem/);
    await page.evaluate(()=>{fixture.now+=3600001;UI.tickClocks(q('overview'));render();});
    assert.equal(await page.locator('.redeem-time,.tier-forecast,.effort-chip').count(),0);
    assert.match(await page.locator('.reset-expiry .deadline').innerText(),language==='ru'?/Срок истёк/:/Expired/);
    await page.evaluate(()=>{
      state.updatedAt=fixture.now;state.usage.effort='medium';state.usage.speed='standard';
      render();
    });
    assert.equal(await page.locator('.effort-chip .on').count(),2);
    assert.deepEqual(await page.locator('.tier-estimate b').allTextContents(),['—','—','—']);
    assert.equal(await page.locator('.speed-chip[data-speed=fast]').count(),0);
    await page.evaluate(()=>{cfg=C.settings({...cfg,showPacing:false});render();});
    assert.equal(await page.locator('.tier-forecast,.redeem-time,.burn-rate').count(),0);
  }finally{await page.close();}
}
async function liveHud(browser){
  const page=await fixture(browser,320,{language:'ru',theme:'dark',tooltipDelay:0,diameter:600,widgetLayout:'column'});
  try{
    const routes=new Set();
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!=='https://chatgpt.com'||route.request().method()!=='GET')return route.abort();
      routes.add(url.pathname);
      if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8">
      <article><p>Max 1.5x</p></article><div data-testid="composer">
      <button data-testid="composer-effort-button">Ultra</button>
      <button data-testid="composer-speed-badge">⚡ 1.5x speed</button></div>`});
      if(url.pathname==='/api/auth/session')return route.fulfill({json:{accessToken:'fake',user:{id:'fixture'},account:{id:'test'}}});
      if(url.pathname==='/backend-api/wham/usage')return route.fulfill({json:{
        plan_type:'plus',unified_pool:{model:'gpt-6.3-astra',weekly:{remaining_percent:63,reset_at:Date.now()+86400000},five_hour:{remaining_percent:20,reset_at:Date.now()+3600000}}}});
      return route.abort();
    });
    await page.goto('https://chatgpt.com/');
    await page.evaluate(()=>{
      const attach=Element.prototype.attachShadow;
      Element.prototype.attachShadow=function(o){return attach.call(this,{...o,mode:'open'});};
    });
    for(const script of manifest.content_scripts.find(s=>s.world==='ISOLATED').js)
      await page.addScriptTag({path:path.resolve(__dirname,'../extension',script)});
    const hud=page.locator('#hudContext');
    await hud.locator('[data-effort=ultra]').waitFor({state:'visible'});
    assert.equal(await hud.locator('.tier-dots .on').count(),5);
    assert.equal(await hud.locator('[data-speed=fast]').count(),1);
    const fits=async()=>{
      const b=await page.locator('#chatgpt-limit-live').boundingBox();
      assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=320.5&&b.y+b.height<=600.5,JSON.stringify(b));
    };
    await fits();
    await page.locator('#orb').press('Enter');
    await page.locator('#orbTooltip .tier-forecast').waitFor();
    await page.keyboard.press('Escape');
    await page.evaluate(()=>{
      document.querySelector('[data-testid=composer-effort-button]').textContent='Средний';
      document.querySelector('[data-testid=composer-speed-badge]').remove();
    });
    await hud.locator('[data-effort=medium]').waitFor();
    assert.equal(await hud.locator('[data-speed=fast]').count(),0);
    await page.evaluate(()=>document.querySelector('[data-testid=composer]').remove());
    await hud.waitFor({state:'hidden'});
    assert.deepEqual([...routes].sort(),['/','/api/auth/session','/backend-api/wham/usage']);
  }finally{await page.close();}
}
(async()=>{
  const browser=await launch();
  try{
    for(const width of [320,400])for(const language of ['ru','en'])for(const theme of ['dark','light'])
      {await dashboard(browser,width,language,theme);console.log("Passed",width,language,theme);}
    await liveHud(browser);
    assert.deepEqual(errors,[]);
    console.log('Ultra • 8 dashboard views + live HUD, switching, ETA, expiry and stale-data checks passed');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

