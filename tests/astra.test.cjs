'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const C=require('../extension/core.js');
const root=path.resolve(__dirname,'../extension');
const uiScript=new vm.Script(fs.readFileSync(path.join(root,'ui.js'),'utf8'));
const NOW=Date.parse('2026-12-12T10:00:00Z'),HOUR=3600000;
const weekly={limit_window_seconds:604800,used_percent:13.6,reset_at:(NOW+72*HOUR)/1000};
const short={limit_window_seconds:18000,used_percent:95,reset_after_seconds:2800};
const legacy={rate_limit:{primary_window:weekly}};
function ui(lang='en'){
  class FrozenClock extends Date {static now(){return NOW;}}
  const ctx=vm.createContext({LimitLiveCore:C,navigator:{language:lang},Intl,Date:FrozenClock});
  uiScript.runInContext(ctx);
  ctx.LimitLiveUI.setLanguage(lang);
  return ctx.LimitLiveUI;
}
const current=raw=>({status:'current',updatedAt:NOW,usage:C.normalize(raw,NOW)});
const credit=(delta,title='Full reset')=>({title,status:'available',use_by:NOW+delta});
const saved=(...items)=>({available_count:items.length,items});
const astra={unified_pool:{windows:[short,weekly],model_slug:'gpt-6.3-astra',speed_mode:'fast'}};

test('unified allowance wins over legacy and additional counters without adding or scaling them',()=>{
  const input={...astra,rate_limit:{primary_window:{...weekly,used_percent:50}},
    additional_rate_limits:[{limit_name:'Research',rate_limit:{primary_window:short}}]};
  const before=JSON.stringify(input),s=current(input);
  assert.deepEqual(s.usage.windows.map(w=>[w.kind,w.remaining]),[['weekly',86.4],['fiveHour',5]]);
  assert.equal(s.usage.additional.length,1);
  assert.equal(C.selectBadgeWindow(s,{badgeSource:'lowest'}).remaining,5);
  assert.equal(JSON.stringify(input),before);
});
test('nested and named pools preserve a single weekly window without borrowing an old five-hour window',()=>{
  const shared={weekly:{remaining_percent:76.38}};
  for(const payload of [{shared_allowance:shared},{rate_limits:{unified:shared}},
    {rate_limit:{shared_pool:shared}},{rate_limits:[{name:'Work + Codex + Excel',rate_limit:shared}]},
    {additional_rate_limits:[{pool_id:'shared',windows:shared}]}]){
    const s=current({rate_limit:{primary_window:short},...payload});
    assert.equal(s.usage.windows.length,1);
    assert.equal(s.usage.windows[0].remaining,76.38);
    assert.equal(C.selectWindows(s).secondary,null);
    assert.equal(s.usage.additional.length,0);
  }
});
test('repeated windows deduplicate, explicit duration outranks slot and malformed candidates fall back',()=>{
  const s=current({unified_pool:{weekly:short,primary_window:short,secondary_window:weekly}});
  assert.deepEqual(s.usage.windows.map(w=>w.seconds),[604800,18000]);
  assert.deepEqual(C.normalize({...legacy,unified_pool:{weekly:{remaining_percent:101}}},NOW),C.normalize(legacy,NOW));
});
test('plain Chat and Instant never substitute their own counters for the shared allowance',()=>{
  for(const name of ['chat','Instant','ChatGPT Chat','Plain Chat / Instant']){
    assert.throws(()=>C.normalize({...legacy,scope:name}),{code:'schema'});
    assert.throws(()=>C.normalize({rate_limit:{...legacy.rate_limit,scope:name}}),{code:'schema'});
    const s=current({...astra,rate_limits:[{name,rate_limit:legacy.rate_limit}]});
    assert.deepEqual(s.usage.additional,[]);
  }
  assert.equal(current({...legacy,scope:'chatgpt'}).usage.windows[0].remaining,86.4);
});
test('only explicit periods produce a mini meter, including when a weekly window is missing',()=>{
  const u=ui();
  for(const raw of [legacy,{rate_limit:{primary_window:short}},
    {shared_pool:{windows:[weekly,{used_percent:25,limit_window_seconds:3600}]}}]){
    const s=current(raw);
    assert.equal(C.selectWindows(s).secondary,null);
    assert.equal(u.secondaryOrbModel(s,C.settings()),null);
    assert.doesNotMatch(u.previewHTML(s,C.settings()),/preview-mini|undefined|NaN/);
  }
});
test('zero usage, fractional percentages, ISO, Unix seconds, milliseconds and relative expiry survive normalization',()=>{
  const raw={shared_pool:{windows:[
    {period:'7d',remaining_percent:0,reset_at:new Date(NOW+HOUR).toISOString()},
    {window_minutes:300,used_percent:0,reset_at:NOW+2*HOUR}]}};
  assert.deepEqual(current(raw).usage.windows.map(w=>[w.remaining,w.resetAt]),[[0,NOW+HOUR],[100,NOW+2*HOUR]]);
  assert.deepEqual(current(astra).usage.windows.map(w=>w.resetAt),[NOW+72*HOUR,NOW+2800000]);
});
test('unsupported shapes and invalid percentages fail closed without invented allowances',()=>{
  for(const w of [null,false,[],{remaining_percent:-.5},{used_percent:NaN},{used_percent:'0'},
    {remaining_percent:Infinity},{used_percent:101,remaining_percent:10}]){
    assert.throws(()=>C.normalize({unified_pool:{weekly:w}}),{code:'schema'});
  }
  const w=current({rate_limit:{primary_window:{used_percent:20,reset_at:'2026-02-31T12:00:00Z'}}}).usage.windows[0];
  assert.deepEqual([w.kind,w.seconds,w.resetAt],['unknown',null,null]);
});
test('Astra identity is allowlisted and only explicit fast metadata adds 1.5x',()=>{
  const u=ui();
  for(const m of ['GPT-6.3 Astra','gpt-6.3-astra','gpt-6.3-astra-2026-12-01']){
    assert.equal(u.modelLabel({model:m}),'GPT-6.3 Astra');
    assert.equal(u.modelLabel({model:m,fast_mode:true}),'GPT-6.3 Astra · Fast 1.5x');
  }
  assert.equal(u.modelLabel({model:'gpt-6.3-astra-fast'}),'GPT-6.3 Astra · Fast 1.5x');
  assert.equal(u.modelLabel({model:'gpt-6.3-astra-fast-2026-12-01'}),'GPT-6.3 Astra · Fast 1.5x');
  assert.equal(u.modelLabel({model:'gpt-6.3-astra',speed_mode:'Fast 1.5x'}),'GPT-6.3 Astra · Fast 1.5x');
  assert.equal(u.modelLabel({model:'secret-project-name',speed:'faster'}),'');
  assert.doesNotMatch(u.poolHTML(current(legacy).usage),/Fast|Astra/);
  assert.equal(C.normalize({...legacy,additional_rate_limits:[{limit_name:'gpt-6.3-astra',rate_limit:legacy.rate_limit}]}).additional[0].name,C.ASTRA);
});
test('popup, hover, accessible orb name and copy distinguish shared quota from speed',()=>{
  const s=current(astra);
  for(const lang of ['en','ru']){
    const u=ui(lang),copy=u.formatStatusSummary(s,{});
    for(const text of [u.poolHTML(s.usage),u.tooltipHTML(s),copy]){
      assert.match(text,/GPT-6\.3 Astra/);
      assert.match(text,/Fast 1\.5x/);
      assert.match(text,/Chat \/ Instant/);
    }
    for(const text of [u.orbModel(s).title,copy,u.tooltipHTML(s)]){
      assert.match(text,/Work \/ Codex \/ Excel/);
      assert.match(text,/86[.,]4%/);
    }
  }
});
test('saved resets accept use-by aliases and prioritize the explicit use-by date over older expiry',()=>{
  const use=NOW+HOUR;
  for(const [k,v] of [['use_by',use],['use_by_at',String(use/1000)],['expires_at',new Date(use).toISOString()]]){
    const row={status:'available',type:'full',expires_at:NOW+3*HOUR,[k]:v};
    const r=C.normalize({...legacy,saved_resets:{available:1,resets:[row]}}).resets;
    assert.deepEqual(r.details,[{title:'',full:true,expiresAt:use}]);
    assert.deepEqual(C.resetCredits(C.resetWire(r)),r);
    const nested=C.normalize({unified_pool:{...astra.unified_pool,banked_resets:{available:1,items:[row]}}}).resets;
    assert.deepEqual(nested.details,[{title:'',full:true,expiresAt:use}]);
  }
});
test('urgency is strict at both thresholds and never wraps expired times to a new day',()=>{
  for(const [delta,tone] of [[48*HOUR,'normal'],[48*HOUR-1,'soon'],[24*HOUR,'soon'],
    [24*HOUR-1,'urgent'],[1,'urgent'],[0,'expired'],[-HOUR,'expired']]){
    assert.equal(C.expiryTone(NOW+delta,NOW),tone);
    const s=current({...legacy,saved_resets:saved(credit(delta))}),u=ui();
    for(const html of [u.resetsHTML(s.usage.resets),u.tooltipHTML(s)]){
      assert.ok(html.includes('data-expiry="'+tone+'"'));
      assert.ok(html.includes(new Date(NOW+delta).toISOString()));
      if(delta<=0)assert.doesNotMatch(html,/Expires in/);
    }
  }
  for(const at of [NaN,null,Infinity,-5,0])assert.equal(C.expiryTone(at,NOW),'unknown');
});
test('full resets localize in both directions, group equivalent dates and preserve other credit titles',()=>{
  const s=current({...astra,saved_resets:saved(credit(HOUR,'Full reset (Weekly + 5h)'),
    credit(HOUR,'Полный сброс (неделя + 5 ч)'),credit(28*HOUR,'Weekly pass'))});
  for(const lang of ['ru','en']){
    const u=ui(lang),title=lang==='ru'?'Полный сброс (неделя + 5 ч)':'Full reset (Weekly + 5 hr)';
    for(const text of [u.resetsHTML(s.usage.resets),u.tooltipHTML(s),u.formatStatusSummary(s)]){
      assert.ok(text.includes(title));
      assert.match(text,/×2/);
      assert.ok(text.indexOf(title)<text.indexOf('Weekly pass'));
      assert.ok(text.includes(lang==='ru'?'Использовать до':'Use by'));
    }
  }
});
test('expiry is never derived from grants or an allowance reset, including when details are missing',()=>{
  const s=current({...legacy,saved_resets:saved({title:'Weekly',status:'available',granted_at:NOW,use_by:'tomorrow'})});
  assert.equal(s.usage.resets.details[0].expiresAt,null);
  assert.doesNotMatch(ui().resetsHTML(s.usage.resets),/Use by|Full reset/);
  assert.equal(C.resetCredits({available_count:0,credits:[credit(HOUR)]}).details.length,0);
  assert.equal(C.resetCredits({available_count:3,credits:[{...credit(HOUR),status:'consumed'}]}).details.length,0);
});
test('the earliest twenty credit deadlines survive bounded normalization',()=>{
  const items=Array.from({length:31},(_,i)=>credit((31-i)*HOUR));
  const result=C.resetCredits(saved(...items));
  assert.equal(result.available,31);
  assert.equal(result.details.length,20);
  assert.equal(result.details[0].expiresAt,NOW+HOUR);
  assert.equal(result.details[19].expiresAt,NOW+20*HOUR);
});
test('snapshots retain model and reset semantics and strip private fields before rendering',()=>{
  const s=current({...astra,plan_type:'<i>abc</i>',saved_resets:saved({
    ...credit(HOUR,'<img onerror=alert(1)>'),reset_type:'full',id:'secret-credit'
  })});
  const result=C.snapshot({...s,usage:{...s.usage,email:'secret-email',account_id:'secret-workspace'},token:'secret-token'});
  assert.doesNotMatch(JSON.stringify(result),/secret-/);
  assert.equal(result.usage.model,C.ASTRA);
  assert.equal(result.usage.speed,'fast');
  assert.deepEqual(result.usage.resets,s.usage.resets);
  const html=ui().tooltipHTML(result);
  assert.doesNotMatch(html,/<img|<i>abc/);
  assert.match(html,/&lt;img/);
});
for(const version of [4,5,6]){
  test('full and appearance-only v'+version+' JSON preserve zero, false, RGB and scoped preferences',()=>{
    const cfg=C.settings({...C.DEFAULTS,language:'ru',interval:72,showFiveHour:false,warningAt:0,
      criticalAt:0,shadow:false,adaptiveColors:false,colorOverrides:{ring:'#0af'},backgroundOpacity:0});
    for(const data of [C.exportSettings(cfg,'1.9.6'),C.exportAppearance(cfg,'1.9.6')]){
      const source=data.appearance||data.settings;
      source.appearanceVersion=version;
      if(version<6){delete source.showFiveHour;delete source.widgetLayout;}
      const target=C.importSnapshot(JSON.stringify(data),{language:'en',interval:120}).settings;
      assert.equal(target.appearanceVersion,6);
      assert.deepEqual(target.colorOverrides,{ring:'#00aaff'});
      assert.deepEqual([target.adaptiveColors,target.shadow,target.warningAt,target.backgroundOpacity],[false,false,0,0]);
      assert.equal(target.showFiveHour,version<6);
      assert.deepEqual([target.language,target.interval],data.appearance?['en',120]:['ru',72]);
    }
  });
}
test('exact v2 values beyond every old size and time rail round-trip through both export scopes',()=>{
  const large={diameter:4321,ringWidth:117.25,numberScale:1.75,tooltipWidth:2100,tooltipFontSize:47,tooltipDelay:23841,interval:9420};
  const cfg=C.settings({...C.DEFAULTS,...large});
  for(const data of [C.exportAppearance(cfg,'2.0.0'),C.exportSettings(cfg,'2.0.0')]){
    const loaded=C.importSnapshot(JSON.stringify(data)).settings;
    for(const [key,value] of Object.entries(large)){
      assert.equal(loaded[key],data.appearance&&key==='interval'?30:value,key);
    }
  }
});
test('invalid ranges and keys still fail v2 import, including JS timer overflow',()=>{
  for(const patch of [{tooltipDelay:2147483648},{interval:2147484},{interval:4},{diameter:1e60},
    {backgroundOpacity:101},{ringWidth:35},{numberScale:-1},{diameter:50.1},{user_id:'private'}]){
    const data=C.exportSettings(C.DEFAULTS,'2.0.0');Object.assign(data.settings,patch);
    assert.throws(()=>C.importSettings(JSON.stringify(data)),{code:'settingsImport'});
  }
});
test('projected chrome and non-semantic CSS are neutral, with distinct non-color warnings',()=>{
  const u=ui();
  for(const theme of ['light','dark']){
    const colors=u.paintColors(C.settings({theme,colorOverrides:{pill:'#ff0033',warning:'#9acd32'}}));
    assert.equal(colors.warning,'#9acd32');
    assert.equal(colors.critical,theme==='dark'?'#ff6b78':'#c4263b');
    assert.equal(colors.ring,theme==='dark'?'#ededed':'#333333');
    for(const [key,hex] of Object.entries(colors))if(!['ring','warning','critical'].includes(key))assert.match(hex,/^#([a-f0-9]{2})\1\1$/);
    assert.ok(C.contrast(colors.percent,colors.background)>=4.5);
  }
  for(const [,r,g,b] of u.styles.replace(/--accent-(?:healthy|critical|caution|boost|ultra|work|personal):#[a-f0-9]{6}/g,'').matchAll(/#([\da-f]{2})([\da-f]{2})([\da-f]{2})/ig))assert.ok(r===g&&g===b);
  for(const [,r,g,b] of u.styles.matchAll(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/gi))assert.ok(r===g&&g===b);
  assert.doesNotMatch(u.styles,/border-(?:left|inline-start)\s*:/);
  assert.match(u.meters(current(astra).usage),/class="alert-mark"[^>]+>!!</);
});
test('all packaged icon paths exist at declared dimensions and permissions stay local-only',()=>{
  const manifest=require('../extension/manifest.json');
  assert.equal(manifest.version,require('../package.json').version);
  assert.deepEqual(manifest.permissions,['storage','alarms','nativeMessaging']);
  for(const script of manifest.content_scripts)assert.deepEqual(script.matches,['https://chatgpt.com/*']);
  for(const [px,name] of Object.entries(manifest.icons)){
    const png=fs.readFileSync(path.join(root,name));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[+px,+px]);
  }
});

test('toolbar uses neutral normal badge, semantic alert badge colors, Astra context, and next active deadline',async()=>{
  const noop={addListener(){}},paints=[],titles=[];
  const chrome={
    runtime:{onMessage:noop,onInstalled:noop,onStartup:noop},storage:{onChanged:noop},
    alarms:{onAlarm:noop},tabs:{onRemoved:noop,onActivated:noop,onUpdated:noop},
    action:{
      setBadgeText:()=>{},setBadgeBackgroundColor:({color})=>paints.push(color),
      setBadgeTextColor:({color})=>paints.push(color),setTitle:({title})=>titles.push(title)
    }
  };
  class Clock extends Date{static now(){return NOW;}}
  const ctx=vm.createContext({LimitLiveCore:C,importScripts(){},chrome,Date:Clock,Intl});
  vm.runInContext(fs.readFileSync(path.join(root,'background.js'),'utf8'),ctx);
  const s=current({...astra,saved_resets:saved(credit(-HOUR),credit(HOUR*8))});
  for(const language of ['ru','en']){
    ctx.applySettings({language,badgeSource:'lowest'});
    await ctx.paint(s);
    const title=titles.at(-1);
    assert.match(title,/Work \/ Codex \/ Excel/);
    assert.match(title,/5%/);
    assert.match(title,/GPT-6\.3 Astra · Fast 1\.5x/);
    assert.match(title,language==='ru'?/Использовать до .*осталось 8 ч/:/Use by .*8 hr left/);
  }
  await ctx.paint({...s,updatedAt:0});
  assert.match(titles.at(-1),/Work \/ Codex \/ Excel/);
  assert.doesNotMatch(titles.at(-1),/Excel \/ Work \/ Codex/);
  assert.deepEqual(paints,['#ad2944','#ffffff','#ad2944','#ffffff','#8a6117','#ffffff']);
  ctx.applySettings({language:'en',badgeSource:'weekly'});
  await ctx.paint(s);
  assert.deepEqual(paints.slice(-2),['#333333','#ffffff']);
});

test('Work, Codex and Excel can prompt a refresh without sending usage, request or response data',async()=>{
  for(const scope of ['work','codex','excel']){
    const sent=[];
    const result=Promise.resolve({ok:true,get body(){throw Error('response read');}});
    const ctx=vm.createContext({URL,Request,Headers,Date,
      location:{origin:'https://chatgpt.com',href:'https://chatgpt.com/'},
      addEventListener(){},postMessage:m=>sent.push(m),fetch:()=>result});
    ctx.window=ctx;
    vm.runInContext(fs.readFileSync(path.join(root,'bridge.js'),'utf8'),ctx);
    await ctx.fetch('https://example.org/backend-api/'+scope+'/task',{method:'POST'});
    await ctx.fetch('/backend-api/'+scope+'spaces/task',{method:'POST'});
    await ctx.fetch('/backend-api/'+scope+'/task',{method:'GET'});
    assert.deepEqual(sent,[]);
    const init={method:'POST',headers:{authorization:'Bearer test'},get body(){throw Error('body read');}};
    for(let i=0;i<4;i++)assert.equal(ctx.fetch('/backend-api/'+scope+'/task',init),result);
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(JSON.parse(JSON.stringify(sent)),[{source:'limit-live-v1',type:'activity'}]);
  }
});
