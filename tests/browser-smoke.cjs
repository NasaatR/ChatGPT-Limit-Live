/* Optional Chromium checks. Run with Playwright available on the Node search path.
   Serve an offline fixture for every page request. Never contact an account. */
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const C=require('../extension/core.js');
const manifest=require('../extension/manifest.json');
const file=name=>path.resolve(__dirname,'../extension',name);
const now=Date.now();
const raw={
  plan_type:'business',
  unified_pool:{model:'gpt-6.3-astra',speed:'fast',windows:[
    {limit_window_seconds:604800,used_percent:26.6,reset_at:now+333000000},
    {limit_window_seconds:18000,used_percent:93,reset_at:now+9700000}
  ]},
  saved_resets:{available_count:1,items:[{status:'available',title:'Full reset',use_by:now+48600000}]}
};
const state=C.snapshot({status:'current',usage:C.normalize(raw),updatedAt:now});
const errors=[];

async function fixture(browser,width,settings={},motion='reduce'){
  const page=await browser.newPage({viewport:{width,height:600},reducedMotion:motion,serviceWorkers:'block'});
  page.setDefaultTimeout(4000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(({cfg,state,version})=>{
    const local={limitLiveSettings:cfg},events=new Set();
    globalThis.fixture={local,copies:[],messages:[]};
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>fixture.copies.push(text)}});
    const listeners={addListener:f=>events.add(f),removeListener:f=>events.delete(f)};
    Object.assign(globalThis.chrome??={},{
      runtime:{id:'local-fixture',getManifest:()=>({version}),sendMessage:async()=>({tabId:1,state}),onMessage:{addListener(){},removeListener(){}}},
      action:{getUserSettings:async()=>({isOnToolbar:true})},i18n:{getUILanguage:()=>cfg.language},
      tabs:{query:async()=>[{id:1}],sendMessage:async(_,m)=>{fixture.messages.push(m.type);return {ok:true};}},
      storage:{local:{get:async k=>({[k]:local[k]}),set:async o=>{
        Object.assign(local,o);
        for(const [k,newValue] of Object.entries(o))events.forEach(f=>f({[k]:{newValue}},'local'));
      }},onChanged:listeners}
    });
  },{state,cfg:C.settings({...C.DEFAULTS,...settings}),version:manifest.version});
  return page;
}
async function popup(browser,width,settings,spacing=false){
  const page=await fixture(browser,width,settings);
  await page.route(/^https?:/,r=>r.abort());
  await page.goto(pathToFileURL(file('popup.html')).href);
  await page.waitForSelector('.quota');
  if(spacing)await page.addStyleTag({content:'* {line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important} p{margin-bottom:2em!important}'});
  return page;
}
async function bounds(page,label){
  const failures=await page.evaluate(()=>{
    const problems=[];
    for(const e of document.querySelectorAll('body,*:not(svg *)')){
      const {x,right,height,width}=e.getBoundingClientRect();
      if(!width||!height||e.matches('.sr-only,input[type=file]'))continue;
      if(x<-.5||right>innerWidth+.5)problems.push([e.id||e.className,'offscreen',x,right]);
      if(e.clientWidth>0&&e.scrollWidth-e.clientWidth>2&&!e.matches('input,textarea,.number-control'))
        problems.push([e.id||e.className,'overflow',e.scrollWidth-e.clientWidth]);
      if(e.matches('button:enabled,input:not([disabled]),a,summary')&&(height<23.9||width<23.9))
        problems.push([e.id||e.className,'small',width,height]);
    }
    return problems;
  });
  assert.deepEqual(failures,[],label+' '+JSON.stringify(failures.slice(0,6)));
}
// Examine rendered pixels too. Inherited colors and native controls can
// introduce hue even when every literal in the stylesheet looks neutral.
async function grayscale(page,label){
  const png=(await page.screenshot({animations:'disabled'})).toString('base64');
  const pixel=await page.evaluate(async data=>{
    const blob=new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'});
    const img=await createImageBitmap(blob);
    const ctx=new OffscreenCanvas(img.width,img.height).getContext('2d');
    ctx.drawImage(img,0,0);
    const {data:bytes}=ctx.getImageData(0,0,img.width,img.height);
    for(let i=0;i<bytes.length;i+=4){
      if(bytes[i]!==bytes[i+1]||bytes[i]!==bytes[i+2])
        return [i/4%img.width,Math.floor(i/4/img.width),...bytes.slice(i,i+3)];
    }
    return null;
  },png);
  assert.equal(pixel,null,label+' colored pixel '+pixel);
}
async function layouts(browser){
  let count=0;
  for(const width of [320,360,375,390,400])for(const language of ['ru','en'])for(const theme of ['light','dark']){
    const spacing=language==='ru'?theme==='dark':theme==='light';
    const page=await popup(browser,width,{language,theme},spacing);
    const tracks=await page.locator('.quota .track').evaluateAll(nodes=>nodes.map(e=>e.getBoundingClientRect().y));
    assert.ok(Math.abs(tracks[0]-tracks[1])<1,'meters aligned');
    assert.equal(await page.locator('[data-expiry="urgent"]').count(),1);
    assert.deepEqual(await page.evaluate(()=>document.getAnimations().map(a=>a.animationName)),[]);
    for(let i=0;i<=5;i++){
      if(i===1)await page.click('#settings');
      if(i)await page.keyboard.press('Digit'+i);
      if(i===2)await page.click('#color_ring');
      if(i===5)await page.click('#toggleJsonBox');
      const label=[width,language,theme,i].join('/');
      await bounds(page,label);
      if(width===320||width===400)await grayscale(page,label);
      count++;
    }
    await page.close();
  }
  console.log(count+' popup views fit, including text spacing and reduced motion');
}
async function controls(browser){
  const page=await popup(browser,320,{language:'ru',theme:'light'});
  const setting=k=>page.evaluate(k=>fixture.local.limitLiveSettings[k],k);
  const event=async(key,code,extra={})=>page.evaluate(args=>{
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,cancelable:true,...args}));
  },{key,code,...extra});
  for(const extra of [{ctrlKey:true},{altKey:true},{metaKey:true},{shiftKey:true},{isComposing:true},{repeat:true}])
    await event('с','KeyC',extra);
  await event('с','KeyX');
  assert.equal(await page.evaluate(()=>fixture.copies.length),0);
  await event('с','KeyC');await event('к','KeyR');
  assert.match(await page.evaluate(()=>fixture.copies[0]),/GPT-6\.3 Astra · Fast 1\.5x/);
  assert.deepEqual(await page.evaluate(()=>fixture.messages),['limit-live-refresh']);
  async function exact(id,str,key,expected){
    const number=page.locator('#'+id);await number.fill(str);
    await number.press('Tab');
    assert.equal(await setting(key),expected,key);
  }
  await exact('diameterNumber','1240','diameter',1240);
  await page.click('#settings');
  await exact('diameterPrefNumber','855','diameter',855);
  await exact('ringWidth','41.75','ringWidth',41.75);
  await exact('numberScale','122.25','numberScale',1.2225);
  await page.locator('#diameterPrefNumber').fill('2400');
  await page.keyboard.press('Escape');
  assert.equal(await page.inputValue('#diameterPrefNumber'),'855');
  await exact('ringWidth','5.75','ringWidth',5.75);
  const range=page.locator('#diameterPrefRange');
  await range.dblclick({position:{x:2,y:12}});
  assert.equal(await setting('ringWidth'),5.75,'the first click cannot shrink the arc during reset');
  assert.equal(await setting('diameter'),50);
  await range.press('ArrowRight');
  assert.equal(await setting('diameter'),51);
  await range.press('Delete');
  assert.equal(await setting('diameter'),50);
  await page.click('#pref_colorsGroup');
  await exact('criticalAt','20','criticalAt',20);
  await page.locator('#warningAtRange').dblclick({position:{x:2,y:12}});
  assert.equal(await setting('criticalAt'),20,'the first click cannot lower the critical threshold');
  await page.click('#pref_geometryGroup');
  await event('ч','Numpad3');
  await exact('tooltipWidth','1920','tooltipWidth',1920);
  await exact('tooltipDelay','12345','tooltipDelay',12345);
  await exact('tooltipFontSize','48','tooltipFontSize',48);
  await page.click('#settings');
  await page.keyboard.press('Digit4');
  await exact('interval','7201','interval',7201);
  await page.click('#settings');
  await page.keyboard.press('Digit2');
  await page.click('#color_ring');
  await page.locator('#hex_ring').fill('#00ff6b');
  await page.locator('#hex_ring').press('Tab');
  await grayscale(page,'custom RGB swatch and preview');
  await page.locator('#colorR').dblclick({position:{x:17,y:12}});
  assert.equal(await page.inputValue('#colorRNumber'),'51');
  await page.click('#settings');
  await page.keyboard.press('Digit5');
  await page.click('#toggleJsonBox');
  await event('1','Digit1');
  assert.ok(await page.locator('textarea').isVisible(),'ignore shortcuts in JSON');
  await page.close();
  console.log('Physical keys, exact inputs, RGB and numeric resets passed');
}

async function widget(browser,collapsed=false){
  const page=await fixture(browser,320,{language:'ru',collapsed,tooltipDelay:0,tooltipWidth:920,
    diameter:840,numberScale:1.6,colorOverrides:{ring:'#f80075',warning:'#b80a38'}},collapsed?'no-preference':'reduce');
  const requests=[];
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    const session={accessToken:'test-only',user:{id:'fake-user'},account:{id:'fake-account'}};
    if(url.origin!=='https://chatgpt.com'||route.request().method()!=='GET')return route.abort();
    if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><body></body>'});
    requests.push(url.pathname);
    if(url.pathname==='/api/auth/session')return route.fulfill({json:session});
    if(url.pathname==='/backend-api/wham/usage')return route.fulfill({json:raw});
    return route.abort();
  });
  await page.goto('https://chatgpt.com/');
  // Test-only visibility for Playwright. The shipped root remains closed.
  await page.evaluate(()=>{
    const attach=Element.prototype.attachShadow;
    Element.prototype.attachShadow=function(o){return attach.call(this,{...o,mode:'open'});};
  });
  for(const script of manifest.content_scripts.find(s=>s.world==='ISOLATED').js)
    await page.addScriptTag({path:file(script)});
  const orb=page.locator('#orb'),tip=page.locator('#orbTooltip'),pill=page.locator('#pill');
  await page.waitForFunction(()=>document.querySelector('#chatgpt-limit-live')?.shadowRoot.querySelector('#orbPercent')?.textContent.includes('73'));
  async function fits(selector){
    const box=await page.locator(selector).boundingBox();
    assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=320.5&&box.y+box.height<=600.5,selector+' '+JSON.stringify(box));
  }
  if(collapsed){
    await fits('#pillCluster');
    await grayscale(page,'pill');
    await pill.press('Enter');
    assert.ok(await orb.evaluate(e=>e.matches(':focus')));
  }
  await fits('#orbCluster');
  if(!collapsed)await orb.hover();
  await tip.waitFor({state:'visible'});
  await fits('#orbTooltip');
  const tipBox=await tip.boundingBox(),orbBox=await orb.boundingBox();
  assert.ok(tipBox.y+tipBox.height<=orbBox.y,'hover card does not hide the focused circle');
  assert.ok(await tip.evaluate(e=>e.scrollWidth<=e.clientWidth));
  assert.match(await tip.innerText(),/Полный сброс \(неделя \+ 5 ч\)/);
  await grayscale(page,'orb and tip');
  assert.match(await tip.innerText(),/GPT-6\.3 Astra/);
  await page.keyboard.press('Escape');await tip.waitFor({state:'hidden'});
  await orb.press('Enter');await tip.waitFor({state:'visible'});
  await page.locator('.tip-usage').focus();
  await page.keyboard.press('Escape');
  assert.ok(await orb.evaluate(e=>e.matches(':focus')));
  if(!collapsed){
    await page.evaluate(()=>chrome.storage.local.set({limitLiveSettings:{...fixture.local.limitLiveSettings,widgetLayout:'column'}}));
    await fits('#orbCluster');
    await grayscale(page,'stacked meters');
    await page.evaluate(()=>chrome.storage.local.set({limitLiveSettings:{...fixture.local.limitLiveSettings,diameter:50,numberScale:.34,widgetLayout:'row'}}));
    await fits('#orbCluster');
  }
  if(collapsed){
    await page.evaluate(()=>chrome.storage.local.set({limitLiveSettings:{...fixture.local.limitLiveSettings,collapsed:true,tooltip:false}}));
    await pill.click();
    assert.ok(await orb.isVisible(),'pointer click expands pill');
  }
  assert.equal(requests.filter(p=>p.endsWith('/usage')).length,1);
  assert.ok(!requests.some(p=>p.endsWith('credits')),'inline expiry requires no separate lookup');
  assert.doesNotMatch(await page.evaluate(()=>JSON.stringify(fixture.local)),/test-only|fake-user|fake-account/);
  await page.close();
  console.log((collapsed?'Pill':'Orb')+' focus, tooltip and synthetic read-only usage passed');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu','--disable-lcd-text']});
  try{
    await layouts(browser);
    await controls(browser);
    await widget(browser);
    await widget(browser,true);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
