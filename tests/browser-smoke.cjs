/* Optional Chromium checks. Run with Playwright available on the Node search path.
   Serve an offline fixture for every page request. Never contact an account. */
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const launch=require('./chromium-fixture.cjs');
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
const errors=[];

async function fixture(browser,width,settings={},motion='reduce'){
  const page=await browser.newPage({viewport:{width,height:600},reducedMotion:motion,serviceWorkers:'block'});
  page.setDefaultTimeout(Number(process.env.SMOKE_TIMEOUT_MS)||4000);
  // Every page represents a fresh poll, even when the entire matrix runs
  // longer than the stale threshold on a busy CI runner.
  const state=C.snapshot({status:'current',usage:C.normalize(raw),updatedAt:Date.now()});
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
// Inspect the rendered bitmap, not just CSS declarations. Hue must be confined
// to semantic marks. Never exempt whole cards, panels or the settings preview.
const hues={
  dark:{healthy:'#49c98d',warning:'#f2b549',danger:'#ff6b78',fast:'#52d1f7',ultra:'#b794ff',work:'#79a9f5',personal:'#e394be'},
  light:{healthy:'#0c7d50',warning:'#9a5c00',danger:'#c4263b',fast:'#006c8a',ultra:'#6c38c2',work:'#2057a2',personal:'#983b6c'}
};
async function grayscale(page,label,expected={}){
  const png=(await page.screenshot({animations:'disabled',timeout:Math.max(Number(process.env.SMOKE_TIMEOUT_MS)||0,20000)})).toString('base64');
  const problems=await page.evaluate(async({data,expected})=>{
    const blob=new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'});
    const img=await createImageBitmap(blob);
    const ctx=new OffscreenCanvas(img.width,img.height).getContext('2d');
    ctx.drawImage(img,0,0);
    const {data:bytes}=ctx.getImageData(0,0,img.width,img.height);
    const root=document.querySelector('#chatgpt-limit-live')?.shadowRoot||document;
    const marks=[
      '.fill','.tip-bar-fill','.pace-line','.tip-pace','.alert-mark','.deadline',
      '.quota-value strong','.quota-chip','.tip-chip',
      '.status','.tip-status','button[data-copied=yes] svg',
      '.profile-dot','.profile-window b','.plan[data-profile]',
      '.speed-chip[data-speed=fast]','.effort-chip[data-effort=ultra]',
      '.tier-estimate b','.redeem-time','.orb-tag','.preview-orb','.orb','.pill-shell',
      '#color_ring','#color_warning','#color_critical','#colorPreview'
    ];
    const boxes=[];
    for(const node of root.querySelectorAll(marks.join(','))){
      const clip=node.closest('.popup-view,.orb-tooltip')?.getBoundingClientRect();
      const pad=node.matches('.orb:focus-visible,.pill-shell:focus-visible')?7:1;
      for(const b of node.getClientRects()){
        if(!b.width||!b.height)continue;
        boxes.push({
          node,left:Math.max(b.left-pad,clip?.left??0),right:Math.min(b.right+pad,clip?.right??innerWidth),
          top:Math.max(b.top-pad,clip?.top??0),bottom:Math.min(b.bottom+pad,clip?.bottom??innerHeight)
        });
      }
    }
    const contains=(b,x,y)=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom;
    const targets=Object.entries(expected).map(([selector,hex])=>({
      selector,hex,rgb:hex.slice(1).match(/../g).map(s=>parseInt(s,16)),count:0,
      regions:boxes.filter(b=>b.node.matches(selector))
    }));
    // Include offscreen rows and pseudo-elements in the stripe check. Pixel
    // scanning below also catches visible rails drawn via gradients or shadows.
    const rows='.quota,.profile,.profile-card,.profile-window,.tip-window,.reset-credit,.tip-credit,.check-row,.slider-row,.color-row,.settings-group';
    for(const row of root.querySelectorAll(rows)){
      for(const pseudo of [null,'::before','::after']){
        const style=getComputedStyle(row,pseudo);
        if(!parseFloat(style.borderLeftWidth))continue;
        ctx.clearRect(0,0,1,1);ctx.fillStyle=style.borderLeftColor;ctx.fillRect(0,0,1,1);
        const [r,g,b,a]=ctx.getImageData(0,0,1,1).data;
        if(a&&(r!==g||r!==b))return ['colored left border',row.className,pseudo,style.borderLeftColor];
      }
    }
    for(let i=0;i<bytes.length;i+=4){
      if(bytes[i]===bytes[i+1]&&bytes[i]===bytes[i+2])continue;
      const x=i/4%img.width+.5,y=Math.floor(i/4/img.width)+.5;
      if(!boxes.some(b=>contains(b,x,y))){
        const e=root.elementFromPoint(x,y);
        return ['colored chrome pixel',x,y,...bytes.slice(i,i+3),e?.id||e?.className];
      }
      for(const t of targets){
        if(t.rgb.every((value,j)=>Math.abs(value-bytes[i+j])<=6)&&t.regions.some(b=>contains(b,x,y)))t.count++;
      }
    }
    return targets.filter(t=>t.count<2).map(t=>[t.selector,'missing rendered hue',t.hex,t.count]);
  },{data:png,expected});
  assert.deepEqual(problems,[],label+' '+JSON.stringify(problems));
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
      if(width===320||width===400){
        const colors=hues[theme];
        await grayscale(page,label,i===0&&!spacing&&width===400?{
          '.quota.secondary .fill':colors.danger,
          '.speed-chip[data-speed=fast]':colors.fast
        }:{});
      }
      count++;
    }
    if(process.env.SMOKE_VERBOSE)console.log('Passed',width,language,theme);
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
  await page.locator('#colorPreview').scrollIntoViewIfNeeded();
  await grayscale(page,'custom RGB swatch and preview',{'#colorPreview':'#00ff6b'});
  await page.locator('#colorR').dblclick({position:{x:17,y:12}});
  assert.equal(await page.inputValue('#colorRNumber'),'51');
  await page.locator('#warningAt').fill('999');
  await page.locator('#warningAt').press('Enter');
  await page.locator('#warningAt').press('Escape');
  assert.equal(await page.inputValue('#warningAt'),'30');
  assert.equal(await page.locator('#colorEditor').isVisible(),true,'first Escape reverts numeric draft without closing color editor');
  await page.locator('#colorRNumber').fill('999');
  await page.locator('#colorRNumber').press('Enter');
  await page.locator('#colorRNumber').press('Escape');
  assert.equal(await page.inputValue('#colorRNumber'),'51');
  assert.equal(await page.locator('#colorEditor').isVisible(),true,'first Escape reverts RGB channel without closing color editor');
  await page.locator('#colorRNumber').press('Escape');
  assert.equal(await page.locator('#colorEditor').isVisible(),false,'second Escape on clean RGB channel closes color editor');
  await page.locator('#hex_ring').fill('notacolor');
  await page.locator('#hex_ring').press('Enter');
  await page.locator('#hex_ring').press('Escape');
  assert.equal(await page.inputValue('#hex_ring'),'#33ff6b');
  assert.equal(await page.locator('#error').textContent(),'');
  await page.click('#settings');
  await page.keyboard.press('Digit5');
  await page.click('#toggleJsonBox');
  await event('1','Digit1');
  assert.ok(await page.locator('#settingsJsonBox').isVisible(),'ignore shortcuts in JSON');
  await page.locator('#applyJsonBtn').focus();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#jsonPanel').isVisible(),false);
  assert.equal(await page.locator('#toggleJsonBox:focus').count(),1);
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
// Use the actual service worker with a Chrome API fixture. No live account.
async function installComparison(page){
  await page.evaluate(()=>{
    fixture.now=Date.now();
    Date.now=()=>fixture.now;
    const event={addListener(){}},noop=async()=>{};
    const session={};
    chrome.storage.session={
      get:async k=>({[k]:structuredClone(session[k])}),
      set:async patch=>Object.assign(session,structuredClone(patch))
    };
    Object.assign(chrome.runtime,{
      getURL:name=>'chrome-extension://local-fixture/'+name,
      onInstalled:event,onStartup:event,onMessage:{addListener:fn=>fixture.listener=fn}
    });
    Object.assign(chrome.action,{setBadgeText:noop,setBadgeBackgroundColor:noop,setBadgeTextColor:noop,setTitle:noop});
    chrome.alarms={onAlarm:event};
    Object.assign(chrome.tabs,{onActivated:event,onUpdated:event,onRemoved:event});
    fixture.send=(msg,sender)=>new Promise((resolve,reject)=>{
      if(!fixture.listener(msg,{id:chrome.runtime.id,...sender},reply=>resolve(structuredClone(reply))))
        reject(Error('Unexpected message '+msg.type));
    });
    chrome.runtime.sendMessage=msg=>{
      if(fixture.fail&&msg.type==='limit-live-compare')return Promise.resolve({ok:false});
      return fixture.send(msg,{url:chrome.runtime.getURL('popup.html')});
    };
  });
  const worker=require('node:fs').readFileSync(file('background.js'),'utf8');
  await page.addScriptTag({content:'(()=>{const importScripts=()=>{};\n'+worker+'\n})();'});
  await page.evaluate(async raw=>{
    const H=3600000,base=fixture.now;
    fixture.report=async(id,payload)=>{
      const state={status:'current',updatedAt:Date.now(),usage:C.normalize(payload,Date.now())};
      const msg={type:'limit-live-snapshot',state,foreground:true,profileKey:String(id).repeat(64)};
      const reply=await fixture.send(msg,{tab:{id:1},frameId:0,url:'https://chatgpt.com/'});
      if(!reply.ok)throw Error('Rejected fixture');
      await refresh();
    };
    fixture.work={workspace_type:'work',combined_pool:{weekly:{remaining_percent:42,reset_at:base+85*H},
      current_model:'gpt-6-instant',speed:'fast'},saved_resets:{available_count:1,
      items:[{type:'full',status:'available',use_by:base+48*H}]}};
    fixture.personal={...raw,plan_type:'plus',saved_resets:{available_count:1,
      items:[{type:'full',title:'Private account',id:'secret',status:'available',use_by:base+24*H}]}};
    await fixture.report(2,fixture.work);await fixture.report(1,fixture.personal);
  },raw);
  await page.waitForSelector('.profile-grid');
}
async function comparison(browser){
  let count=0;
  for(const width of [320,360,400])for(const language of ['ru','en'])for(const theme of ['light','dark']){
    const label='Profiles '+[width,language,theme].join('/');
    const page=await popup(browser,width,{language,theme},theme==='dark');
    await installComparison(page);
    const cards=page.locator('.profile');
    assert.equal(await cards.count(),2);
    const [work,personal]=await cards.evaluateAll(nodes=>nodes.map(e=>({
      x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,
      windows:e.querySelectorAll('.profile-window').length,active:e.getAttribute('aria-current')
    })));
    assert.ok(work.x<personal.x&&work.y===personal.y,'profiles stay side by side');
    assert.deepEqual([work.windows,personal.windows,personal.active],[1,2,'true']);
    assert.equal(await page.locator('.profile-reset[data-expiry=normal]').count(),1);
    assert.equal(await page.locator('.profile-reset[data-expiry=soon]').count(),1);
    assert.equal(await page.locator('.burn-rate').count(),2);
    assert.match(await page.locator('#poolInfo').innerText(),/GPT-6.3 Astra[\s\S]*1\.5x/);
    const colors=hues[theme];
    await bounds(page,label);
    assert.ok(await page.locator('.profile-checked').evaluateAll(nodes=>
      nodes.length===2&&nodes.every(el=>el.scrollWidth===el.clientWidth)),label+' shows the entire timestamp');
    await grayscale(page,label,width===400?{
      '.profile:first-child .profile-dot':colors.work,
      '.profile:nth-child(2) .profile-dot':colors.personal,
      '.profile-reset[data-expiry=soon] .deadline':colors.warning
    }:{});
    assert.doesNotMatch(await page.innerText('body'),/secret|Private account|[ab01]{64}/);
    count++;
    if(width===320&&language==='en'&&theme==='light'){
      await page.evaluate(()=>{fixture.now+=2300});
      await page.waitForFunction(()=>document.querySelector('.profile-reset[data-expiry="urgent"] [data-clock]')?.textContent==='23h 59m 58s');
      assert.equal(await page.locator('.profile-reset[data-expiry=soon]').count(),1);
      await grayscale(page,label+' countdown',{'.profile-reset[data-expiry=urgent] .deadline':colors.danger});
      await page.locator('.reset-help summary').click();
      await page.evaluate(async()=>{
        const a=document.querySelector('.reset-help summary');
        fixture.now+=1000;
        await refresh();
        if(a!==document.activeElement||!a.parentNode.open)throw Error('Clock change disrupted reset help');
      });
      await page.locator('#overviewTab').focus();
      await page.keyboard.press('KeyC');
      const status=await page.evaluate(()=>fixture.copies.at(-1));
      assert.match(status,/73\.4%/);assert.doesNotMatch(status,/42%|secret|Private account|[01]{64}/);
      await page.click('#settings');await page.keyboard.press('Digit4');
      const toggle=page.locator('#compareProfiles');
      await page.evaluate(()=>{fixture.fail=true});await toggle.click();
      assert.equal(await toggle.isChecked(),true);
      assert.match(await page.locator('#error').textContent(),/Could not update/);
      await page.evaluate(()=>{fixture.fail=false});await toggle.click();
      assert.equal(await toggle.isChecked(),false);assert.equal(await cards.count(),0);
      await toggle.click();
      assert.equal(await cards.count(),0,'cleared snapshots do not return on re-enable');
      await page.click('#settings');await page.keyboard.press('Digit5');
      await page.locator('#copySettings').click();
      const text=await page.evaluate(()=>fixture.copies.at(-1));
      assert.doesNotMatch(text,/profiles|profileKey|accessToken|updatedAt|email|workspace|plan_type|secret|[12]{64}/i);
      const backup=JSON.parse(text);
      assert.equal(backup.extensionVersion,manifest.version);
      Object.assign(backup.settings,{showPacing:false,backgroundOpacity:0,diameter:4321});
      await page.click('#toggleJsonBox');
      await page.locator('#settingsJsonBox').fill(JSON.stringify(backup));
      await page.click('#applyJsonBtn');
      await page.waitForFunction(()=>fixture.local.limitLiveSettings.diameter===4321);
      assert.equal(await page.evaluate(()=>fixture.local.limitLiveSettings.backgroundOpacity),0);
      await page.click('#overviewTab');
      assert.equal(await page.locator('.burn-rate,.reset-advice').count(),0);
      await page.evaluate(()=>fixture.report(2,fixture.work));
      assert.match(await page.locator('#poolInfo').innerText(),/Instant[\s\S]*0 shared usage/);
      assert.doesNotMatch(await page.locator('#poolInfo').innerText(),/1\.5x|Astra/);
      assert.doesNotMatch(await page.locator('#resets').innerText(),/5 hr/);
      assert.equal(await page.locator('.quota').count(),1);
      await page.setViewportSize({width:320,height:256});
      await bounds(page,label+' low viewport');
      await page.locator('.reset-credit').focus();
      const box=await page.locator('.reset-credit').boundingBox();
      assert.ok(box.y>=0&&box.y+box.height<=256.5,'focus stays visible after scrolling');
      await page.evaluate(()=>{fixture.now+=24*3600000;});
      await page.waitForFunction(()=>!!document.querySelector('.profile-reset[data-expiry="expired"]'));
      assert.equal(await page.locator('.profile-reset[data-expiry=urgent]').count(),1);
      assert.equal(await page.locator('.reset-credit:focus').count(),1);
      await grayscale(page,label+' expired');
    }else{
      await page.evaluate(()=>fixture.report(2,fixture.work));
      assert.equal(await page.locator('.quota').count(),1);
      assert.match(await page.locator('#poolInfo').innerText(),/Instant/);
      assert.doesNotMatch(await page.locator('#poolInfo').innerText(),/1\.5x|Astra/);
      await bounds(page,label+' weekly');await grayscale(page,label+' weekly');
    }
    count++;
    await page.close();
  }
  console.log(count+' paired-profile views passed, with live deadlines, selected-account copy and settings import');
}

async function lowHeight(browser){
  for(const language of ['en','ru']){
    const page=await popup(browser,320,{language,theme:'dark'},true);
    await page.setViewportSize({width:320,height:256});
    const label='320x256 '+language;
    await bounds(page,label);
    await page.click('#settings');
    for(let i=1;i<=5;i++){
      await page.keyboard.press('Digit'+i);
      await bounds(page,label+' section '+i);
      const group=page.locator('.settings-group:visible');
      const action=group.locator('a:visible,button:visible:enabled,input:visible:enabled,summary:visible').last();
      await action.focus();
      const box=await action.boundingBox();
      assert.ok(box,label+' missing focused control '+i);
      const pane=await page.locator('#prefsHolder').boundingBox();
      assert.ok(box.y>=pane.y-.5&&box.y+box.height<=256.5,label+' focus '+i+' '+JSON.stringify([box,pane]));
      await page.locator('#settings').focus();
    }
    await page.close();
  }
  console.log('Compact 320x256 viewport, text spacing and focus passed in EN and RU');
}

async function feedback(browser){
  for(const [width,language,theme] of [[320,'ru','dark'],[400,'en','light']]){
    const page=await popup(browser,width,{language,theme});
    await installComparison(page);
    await page.evaluate(()=>{
      clearInterval(refreshTimer);
      profiles.find(row=>row.kind==='work').openTarget='work';
      render();
    });
    const times=await page.locator('.profile-checked').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().top));
    assert.ok(Math.abs(times[0]-times[1])<=1,'profile timestamps align even if Open wraps');
    await page.locator('.profile-open').focus();
    await page.evaluate(()=>{profiles[0].state.updatedAt-=60000;render();});
    assert.equal(await page.locator('.profile-open:focus').count(),1);
    for(const id of ['copyStatus','copyAppearance','copySettings']){
      if(id==='copyAppearance'){await page.click('#settings');await page.keyboard.press('Digit5');}
      const button=page.locator('#'+id);
      await button.scrollIntoViewIfNeeded();
      const rects=()=>page.locator('#overviewFooter button,#copyAppearance,#copySettings,#pasteClipboard,#toggleJsonBox')
        .evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().toJSON()));
      const before=await rects();
      await button.click();
      await page.waitForSelector('#'+id+'[data-copied=yes] path[pathLength="1"]');
      assert.deepEqual(await rects(),before,id+' confirmation must not move any controls');
      await grayscale(page,id,{['#'+id+' svg']:hues[theme].healthy});
    }
    await page.click('#overviewTab');
    await page.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('denied');};});
    await page.click('#copyStatus');
    const modal=page.locator('#manualCopy[open]');
    await modal.waitFor();
    assert.ok(await page.locator('#manualCopyText').evaluate(e=>
      document.activeElement===e&&e.value.length>0&&e.selectionStart===0&&e.selectionEnd===e.value.length));
    await page.locator('#manualCopyDone').focus();
    await page.keyboard.press('KeyS');
    assert.equal(await page.locator('#overview').isVisible(),true,'shortcuts must respect the dialog');
    for(const [width,height] of [[320,256],[800,600]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(()=>document.body.clientWidth===Math.min(innerWidth,400)&&document.body.clientHeight===Math.min(innerHeight,596));
      const b=await modal.boundingBox();
      assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=Math.min(width,400)&&b.y+b.height<=Math.min(height,596));
    }
    await page.keyboard.press('Escape');
    await modal.waitFor({state:'hidden'});
    assert.equal(await page.locator('#copyStatus:focus').count(),1);
    await page.emulateMedia({reducedMotion:'no-preference'});
    for(const id of ['copyStatus','settings','refreshNow']){
      const icon=page.locator('#'+id+' > svg');
      await icon.hover();
      const [a,b,c,d,x,y]=await icon.evaluate(async el=>{
        getComputedStyle(el).transform;
        await Promise.all(el.getAnimations().map(anim=>anim.finished));
        const m=new DOMMatrix(getComputedStyle(el).transform);
        return [m.a,m.b,m.c,m.d,m.e,m.f];
      });
      assert.ok(a>=1.06&&a<=1.12&&a===d,id+' scales on hover');
      assert.deepEqual([b,c,x,y],[0,0,0,0],id+' must not rotate, skew or shift');
    }
    await page.click('#settings');
    await page.keyboard.press('Digit2');
    await page.click('#color_ring');
    for(const id of ['warningAt','colorGNumber']){
      const field=page.locator('#'+id);
      await field.fill('999');
      assert.equal(await field.evaluate(e=>e.dispatchEvent(new WheelEvent('wheel',{deltaY:10,cancelable:true}))),false);
      assert.equal(await field.evaluate(e=>document.activeElement===e&&e.value==='999'),true);
      await field.press('Escape');
    }
    await page.close();
  }
}
module.exports={fixture,popup,installComparison,bounds,grayscale,feedback,errors};
if(require.main===module)(async()=>{
  const browser=await launch();
  try{
    await lowHeight(browser);
    await layouts(browser);
    await comparison(browser);
    await feedback(browser);
    await controls(browser);
    await widget(browser);
    await widget(browser,true);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
