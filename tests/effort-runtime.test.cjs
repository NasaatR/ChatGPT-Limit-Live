'use strict';
// Run the shipped isolated content script, normalizer and worker at the
// browser boundary. All fixtures are local and every web request is a stub.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {createHash}=require('node:crypto');
const run=(ctx,file)=>vm.runInContext(fs.readFileSync(__dirname+'/../extension/'+file+'.js','utf8'),ctx,{filename:file+'.js'});
const origin='https://chatgpt.com';
const settle=async()=>{for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r));};
const ignore=()=>{};
const start=1800000000000;
function control(testid,label='',attrs={}){
  return {
    attrs:{'data-testid':testid,...attrs},innerText:label,visibility:'visible',
    closest(){return this.excluded||false;},querySelector(){return this.hasEditor||null;},
    getClientRects(){return this.hidden?[]:[{}];},
    getAttribute(name){return this.attrs[name]??null;},
    matches(selector){return selector==='input[type="range"]'?!!this.range:true;}
  };
}
function page(controls=[],saved={}){
  const events={},reports=[],timers=new Map(),elements=new Map(),queries=[];
  let now=start,pendingId=0,observer;
  const clear=id=>timers.delete(id);
  const local=structuredClone(saved);
  const fixture={account:'profile-A',used:20,metadata:{},controls};
  const element=id=>{
    if(!elements.has(id))elements.set(id,{textContent:'',dataset:{},innerHTML:'',style:{setProperty:ignore},addEventListener:ignore,setAttribute:ignore});
    return elements.get(id);
  };
  const host=element('host');
  host.attachShadow=()=>({getElementById:element});
  const document={documentElement:{appendChild(){host.isConnected=true;}},createElement:()=>host,
    addEventListener:(k,fn)=>events[k]=fn,removeEventListener:k=>delete events[k],
    querySelector:()=>null,querySelectorAll:()=>fixture.controls};
  const stub=class{update(){}destroy(){}hide(){}};
  const ctx=vm.createContext({
    document,URL,Headers,TextEncoder,AbortController,AbortSignal,DOMException,Intl,
    navigator:{language:'en',onLine:true},location:{origin},
    crypto:{subtle:{digest:async(_algo,bytes)=>createHash('sha256').update(bytes).digest()}},
    Date:class extends Date{static now(){return now;}},
    MutationObserver:class{constructor(fn){observer=fn;}observe(){}disconnect(){}},
    setTimeout(fn,delay){timers.set(++pendingId,{time:now+delay,fn});return pendingId;},
    clearTimeout:clear,setInterval:ignore,clearInterval:ignore,
    getComputedStyle:node=>({visibility:node.visibility,opacity:'1'}),
    LimitLiveLayout:stub,LimitLiveTooltip:stub,LimitLivePill:stub,
    addEventListener:(k,fn)=>events[k]=fn,removeEventListener:k=>delete events[k],postMessage:ignore,
    chrome:{runtime:{id:'fixture',onMessage:{addListener:ignore},sendMessage:async msg=>{reports.push(structuredClone(msg));return {ok:true};}},
      storage:{local:{get:async k=>({[k]:local[k]}),set:async values=>Object.assign(local,structuredClone(values))},
        onChanged:{addListener:ignore}}},
    fetch:async(url,params)=>{
      assert.equal(params.method,'GET');
      const path=new URL(url).pathname;
      queries.push(path);
      assert.ok(['/api/auth/session','/backend-api/wham/usage'].includes(path));
      const body=path.includes('/auth/')?{accessToken:'private-token',user:{id:'private-user'},account:{id:fixture.account}}:{
        ...fixture.metadata,plan_type:'plus',combined_pool:{weekly:{used_percent:fixture.used,reset_at:start+86400000}}};
      return {ok:true,headers:new Headers({'content-type':'application/json'}),json:async()=>body};
    }
  });
  ctx.window=ctx;
  for(const file of ['core','ui','content'])run(ctx,file);
  async function advance(ms){
    now+=ms;
    for(const [id,t] of [...timers])if(t.time<=now){clear(id);t.fn();}
    await settle();
  }
  return Object.assign(fixture,{events,local,reports,queries,advance,element,usage:()=>reports.at(-1).state.usage,
    mutate:async()=>{observer();await advance(250);}});
}
test('visible selected controls update the public snapshot without a new GET or changed quota timestamp',async()=>{
  const model=control('model-switcher-dropdown-button','GPT-6.3 Astra · Dot-5 ⚡ 1.5x speed');
  const p=page([model]);await settle();
  assert.equal(p.usage().model,'GPT-6.3 Astra');
  assert.equal(p.usage().effort,'ultra');
  assert.equal(p.usage().speed,'fast');
  assert.equal(p.element('host').dataset.context,'yes');
  assert.match(p.element('hudContext').innerHTML,/data-effort="ultra"/);
  assert.match(p.element('hudContext').innerHTML,/data-speed="fast"/);
  const requests=p.queries.length;
  for(const [label,tier] of [['Light','low'],['Medium','medium'],['Высокий','high'],['Макс','max'],['●●●●●','ultra']]){
    model.innerText='GPT-6.2 Sol';p.controls=[model,control('composer-effort-button',label)];
    await p.mutate();
    assert.equal(p.usage().model,'GPT-6.2 Sol');
    assert.equal(p.usage().effort,tier);
    assert.equal(p.usage().speed,undefined);
    assert.equal(p.usage().windows[0].remaining,80);
    assert.equal(p.reports.at(-1).state.updatedAt,start);
  }
  assert.equal(p.queries.length,requests);
  const before=p.reports.length;await p.mutate();assert.equal(p.reports.length,before);
});
test('native range supports zero-based and one-based values, prefers accessible names and detaches on unload',async()=>{
  const range=control('reasoning-effort-slider','',{min:'0',max:'4'});
  range.range=true;range.value='4';
  const p=page([range]);await settle();
  assert.equal(p.usage().effort,'ultra');
  range.value='0';p.events.input({target:range});
  assert.equal(p.usage().effort,'low');
  range.attrs.min='1';range.attrs.max='5';range.value='3';p.events.input({target:range});
  assert.equal(p.usage().effort,'high');
  range.attrs['aria-valuetext']='Max';await p.mutate();assert.equal(p.usage().effort,'max');
  p.events.pagehide({persisted:false});assert.equal(p.events.input,undefined);
});
test('hidden, unselected, editable and message nodes are ignored before reading labels',async()=>{
  const controls=[{visibility:'hidden'},{hidden:true},{excluded:true},{hasEditor:true}].map(patch=>{
    const node=Object.assign(control('composer-effort-button',''),patch);
    Object.defineProperty(node,'innerText',{get(){throw Error('must never read this text');}});
    return node;
  });
  const p=page(controls);
  p.metadata={active_model:{slug:'gpt-6.3-astra',reasoning_effort:'high'},speed_multiplier:1.5};
  await settle();
  assert.equal(p.usage().effort,'high');assert.equal(p.usage().speed,'fast');
  p.controls.push(control('composer-effort-button','High Max Ultra'));
  await p.mutate();assert.equal(p.usage().effort,'high');
  p.controls.push(control('model-switcher-dropdown-button','Instant'));
  await p.mutate();
  assert.equal(p.usage().model,'Instant');assert.equal(p.usage().effort,undefined);assert.equal(p.usage().speed,undefined);
  assert.equal(p.element('host').dataset.context,'no');
  assert.equal(p.element('hudContext').hidden,true);
});
test('cache holds only canonical context, keeps a previous observation intact and separates native choices by workspace',async()=>{
  const native=control('composer-effort-button','Ultra private-name@example.test');
  const p=page([native]);p.metadata={effort:'low'};await settle();
  const entry=Object.values(p.local.limitLiveCache)[0];
  assert.equal(entry.observed.effort,'ultra');
  assert.equal(entry.raw.effort,'low');
  const other=page([control('composer-effort-button','Max')],p.local);await settle();
  assert.deepEqual(other.queries,['/api/auth/session','/api/auth/session']);
  assert.equal(other.usage().effort,'max');
  assert.deepEqual(other.local,p.local);
  p.account='profile-B';p.metadata={effort:'medium'};await p.advance(30000);
  assert.equal(p.usage().effort,'medium','the old control must not follow the workspace switch');
  native.innerText='High';await p.mutate();assert.equal(p.usage().effort,'high');
  assert.doesNotMatch(JSON.stringify([p.reports,p.local,other.reports]),/private-|profile-[AB]|@/);
});
test('a brief A to B to A switch invalidates an otherwise matching observation interval',async()=>{
  const node=control('composer-effort-button','High');
  const p=page([node]);await settle();
  node.innerText='Ultra';await p.mutate();node.innerText='High';await p.mutate();
  p.used=23;await p.advance(300000);
  assert.equal(p.usage().windows[0].tierRates,undefined);
  p.used=25;await p.advance(300000);
  assert.equal(p.usage().windows[0].tierRates.high,24);
  assert.equal(p.usage().windows[0].tierRates.ultra,undefined);
});
test('API-only metadata supports measured tier burn and drops a rate after switching speed',async()=>{
  const p=page();p.metadata={model:'gpt-6.2-sol',reasoning_effort:'ultra',speed_multiplier:1.5};
  await settle();p.used=21;await p.advance(300000);
  assert.equal(p.usage().windows[0].tierRates.ultra,12);
  assert.equal(p.usage().windows[0].tierContext.speed,'fast');
  p.metadata={...p.metadata,speed:'standard'};p.used=22;await p.advance(300000);
  assert.equal(p.usage().windows[0].tierRates,undefined);
});
test('the worker shares balances across verified tabs while keeping composer choice local',async()=>{
  let listener;
  const titles={},session={},event={addListener:ignore};
  const chrome={runtime:{id:'ext',getURL:name=>'chrome-extension://ext/'+name,onMessage:{addListener:fn=>listener=fn},onStartup:event,onInstalled:event},
    storage:{session:{get:async()=>structuredClone(session),set:async patch=>Object.assign(session,structuredClone(patch))}},
    tabs:{onActivated:event,onUpdated:event,onRemoved:event},alarms:{onAlarm:event},
    action:{setBadgeText:ignore,setBadgeTextColor:ignore,setBadgeBackgroundColor:ignore,setTitle:q=>titles[q.tabId]=q.title}};
  const ctx=vm.createContext({chrome,importScripts:ignore,URL,Date,Intl});
  run(ctx,'core');run(ctx,'background');
  const now=Date.now(),key='a'.repeat(64);
  const send=(msg,id)=>new Promise(resolve=>listener(msg,id?{id:'ext',frameId:0,tab:{id},url:origin}:{id:'ext',url:chrome.runtime.getURL('popup.html')},resolve));
  const read=id=>send({type:'limit-live-overview',activeTabId:id});
  function report(id,updatedAt,remaining,effort,speed){
    return send({type:'limit-live-snapshot',profileKey:key,foreground:true,state:{
      updatedAt,status:'current',usage:{plan:'work',model:'GPT-6.3 Astra',effort,speed,
        windows:[{kind:'weekly',seconds:604800,remaining,resetAt:now+3600000}]}}},id);
  }
  await report(1,now-2000,81,'high','standard');
  await report(2,now,60,'max','fast');
  await report(2,now,60,'ultra','fast');
  assert.match(titles[2],/Fast 1\.5x · Ultra/);
  const a=await read(1),b=await read(2);
  assert.equal(a.state.usage.windows[0].remaining,60);
  assert.equal(a.state.usage.effort,'high');assert.equal(a.state.usage.speed,'standard');
  assert.equal(a.profiles[0].state.usage.effort,'high');
  assert.equal(b.state.usage.effort,'ultra');assert.equal(b.state.usage.speed,'fast');
  assert.equal(session.limitLiveToolbar.profiles[0].state.usage.effort,'ultra');
  assert.equal(a.profiles.length,1);assert.equal(b.profiles.length,1);
});
