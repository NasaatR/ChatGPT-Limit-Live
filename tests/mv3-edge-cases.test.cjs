const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');
const C=require('../extension/core.js');

const snap=(remaining=73,now=Date.now())=>({status:'current',updatedAt:now,usage:{plan:'business',windows:[{kind:'weekly',seconds:604800,remaining,resetAt:now+86400000}],additional:[]}});

function makeWorker({saved={},missingTabIds=new Set(),hasExistingAlarm=true,localFailOnce=false,uiLang='ru'}={}){
  let now=1800000000000,localFails=localFailOnce?1:0;
  const session=structuredClone(saved),local={limitLiveSettings:{language:'en'}},badges={},titles={},events={},alarmsCreated=[];
  let message,sessionWrites=0;
  const event=name=>({addListener:fn=>events[name]=fn});
  class FakeDate extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
  const ctx=vm.createContext({
    console,Date:FakeDate,URL,Promise,structuredClone,setTimeout,clearTimeout,importScripts:()=>{},
    chrome:{
      runtime:{id:'ext',getURL:p=>'chrome-extension://ext/'+p,onMessage:{addListener:f=>message=f},onInstalled:event('installed'),onStartup:event('startup')},
      i18n:{getUILanguage:()=>uiLang},
      storage:{
        session:{get:async key=>({[key]:session[key]}),set:async values=>{sessionWrites++;Object.assign(session,structuredClone(values));}},
        local:{get:async key=>{if(localFails>0){localFails--;throw new Error('transient');}return {[key]:local[key]};}},
        onChanged:event('storageChanged')
      },
      action:{
        setBadgeText:async p=>{if(p.tabId!==undefined&&missingTabIds.has(p.tabId))throw new Error('No tab with id: '+p.tabId);badges[p.tabId??'global']=p.text;},
        setBadgeBackgroundColor:async()=>{},
        setBadgeTextColor:async()=>{},
        setTitle:async p=>{titles[p.tabId??'global']=p.title;}
      },
      alarms:{
        get:async name=>hasExistingAlarm?{name}:undefined,
        create:async(name,opts)=>{alarmsCreated.push({name,opts});hasExistingAlarm=true;},
        onAlarm:event('alarm')
      },
      tabs:{
        get:async id=>{if(missingTabIds.has(id))throw new Error('No tab with id: '+id);return {id};},
        onActivated:event('activated'),onRemoved:event('removed'),onUpdated:event('updated')
      }
    }
  });
  vm.runInContext(fs.readFileSync(__dirname+'/../extension/core.js','utf8'),ctx);
  vm.runInContext(fs.readFileSync(__dirname+'/../extension/background.js','utf8'),ctx);
  const send=(msg,senderOverride)=>new Promise(resolve=>{
    const sender=senderOverride===null
      ?{id:'ext',url:'chrome-extension://ext/popup.html'}
      :senderOverride||{id:'ext',frameId:0,tab:{id:1,active:true,url:'https://chatgpt.com/'},url:'https://chatgpt.com/'};
    const async=message(msg,sender,resolve);
    if(!async)resolve(null);
  });
  const settle=async()=>{for(let i=0;i<10;i++)await new Promise(r=>setImmediate(r));};
  return {session,local,chrome:ctx.chrome,badges,titles,events,alarmsCreated,send,settle,advance:ms=>{now+=ms;},now:()=>now,sessionWrites:()=>sessionWrites};
}

test('MV3 worker evicts ghost loading tab after navigating away from chatgpt.com and falls back to live tab',async()=>{
  const w=makeWorker();
  await w.send({type:'limit-live-snapshot',state:snap(80,w.now()),foreground:true},{id:'ext',frameId:0,tab:{id:1,url:'https://chatgpt.com/'},url:'https://chatgpt.com/'});
  await w.send({type:'limit-live-snapshot',state:snap(55,w.now()),foreground:false},{id:'ext',frameId:0,tab:{id:2,url:'https://chatgpt.com/'},url:'https://chatgpt.com/'});
  assert.equal(w.badges.global,'80%');

  // Tab 1 navigates away (e.g. to google.com): enters loading state
  w.events.updated(1,{status:'loading'});
  await w.settle();
  assert.equal(w.badges.global,'…');

  // After 91s without a ChatGPT snapshot, alarm prunes ghost tab 1 and restores tab 2 on the global badge
  w.advance(91000);
  w.events.alarm({name:'limit-live-freshness'});
  await w.settle();
  assert.equal(w.session.limitLiveToolbar.tabs[1],undefined);
  assert.equal(w.session.limitLiveToolbar.selected,2);
  assert.equal(w.badges.global,'?');
});

test('MV3 worker prunes closed tabs discovered during alarm repaint after worker crash/sleep',async()=>{
  const missing=new Set();
  const w=makeWorker({missingTabIds:missing});
  await w.send({type:'limit-live-snapshot',state:snap(90,w.now()),foreground:true},{id:'ext',frameId:0,tab:{id:10,url:'https://chatgpt.com/'},url:'https://chatgpt.com/'});
  await w.send({type:'limit-live-snapshot',state:snap(42,w.now()),foreground:false},{id:'ext',frameId:0,tab:{id:20,url:'https://chatgpt.com/'},url:'https://chatgpt.com/'});

  // Tab 10 closed while worker was dead (onRemoved missed)
  missing.add(10);
  w.events.alarm({name:'limit-live-freshness'});
  await w.settle();
  assert.equal(w.session.limitLiveToolbar.tabs[10],undefined);
  assert.equal(w.session.limitLiveToolbar.selected,20);
  assert.equal(w.badges.global,'42%');
});

test('MV3 worker self-heals missing freshness alarm, rejects negative tab IDs and prototype keys, and retries failed language load',async()=>{
  const w=makeWorker({hasExistingAlarm:false,localFailOnce:true,uiLang:'RU-ru'});
  // Negative TAB_ID_NONE must be rejected
  const bad=await w.send({type:'limit-live-snapshot',state:snap(50,w.now()),foreground:true},{id:'ext',frameId:0,tab:{id:-1,url:'https://chatgpt.com/'},url:'https://chatgpt.com/'});
  assert.equal(bad,null);

  // First valid call fails local storage read transiently -> alarm still recreated, langLoaded stays false and retries next call
  await w.send({type:'limit-live-snapshot',state:snap(70,w.now()),foreground:true});
  assert.equal(w.alarmsCreated.length,1);
  assert.equal(w.alarmsCreated[0].name,'limit-live-freshness');
  assert.match(w.titles.global,/осталось/);

  // Second call retries syncLanguage() and picks up saved English language
  await w.send({type:'limit-live-snapshot',state:snap(65,w.now()),foreground:true});
  assert.match(w.titles.global,/remaining/);

  // Prototype property lookup like 'toString' cannot match data.tabs
  const ov=await w.send({type:'limit-live-overview',activeTabId:'toString'},null);
  assert.equal(ov.tabId,1);
});

test('UTF-8 Cyrillic JWT payload decodes cleanly in core.identity',()=>{
  const header=Buffer.from(JSON.stringify({alg:'RS256'})).toString('base64url');
  const payload=Buffer.from(JSON.stringify({
    name:'Насаат Рысбеков · Мозаика',
    'https://api.openai.com/auth':{chatgpt_account_id:'acct-utf8-001'}
  }),'utf8').toString('base64url');
  const token=`${header}.${payload}.sig`;
  const id=C.identity({accessToken:token,user:{id:'usr-1'}},null);
  assert.equal(id.account,'acct-utf8-001');
});

test('content script early pagehide before async storage init never leaks observer or interval',async()=>{
  let observerObserved=0,intervalsStarted=0,listeners={};
  const doc={hidden:false,documentElement:{appendChild(){}},createElement:()=>({id:'',style:{cssText:'',setProperty(){}},dataset:{},attachShadow:()=>({innerHTML:'',getElementById:()=>({})})}),querySelector:()=>null,addEventListener:(k,f)=>listeners[k]=f,removeEventListener:(k,f)=>{if(listeners[k]===f)delete listeners[k];}};
  let releaseStorage;
  const ctx=vm.createContext({
    console,innerWidth:800,innerHeight:600,Date,URL,Request,Headers,AbortController,AbortSignal,DOMException,TextEncoder,TextDecoder,Intl,atob,
    crypto:{subtle:{digest:async()=>new Uint8Array(32)}},
    location:{origin:'https://chatgpt.com',href:'https://chatgpt.com/'},
    navigator:{language:'ru',onLine:true},
    document:doc,
    MutationObserver:class{observe(){observerObserved++;}disconnect(){}},
    setTimeout:()=>1,clearTimeout:()=>{},
    setInterval:()=>{intervalsStarted++;return 1;},clearInterval:()=>{},
    chrome:{
      i18n:{getUILanguage:()=>'ru'},
      runtime:{id:'ext',sendMessage:async()=>({ok:true}),onMessage:{addListener:()=>{},removeListener:()=>{}}},
      storage:{local:{get:()=>new Promise(r=>{releaseStorage=()=>r({});})},onChanged:{addListener:()=>{},removeListener:()=>{}}}
    },
    fetch:async()=>{throw new Error('should not fetch after stop');}
  });
  ctx.window=ctx;ctx.addEventListener=(k,f)=>listeners[k]=f;ctx.removeEventListener=(k,f)=>{if(listeners[k]===f)delete listeners[k];};ctx.postMessage=()=>{};
  for(const f of ['core.js','ui.js','layout.js','pill.js','tooltip.js','content.js']){
    vm.runInContext(fs.readFileSync(__dirname+'/../extension/'+f,'utf8'),ctx,{filename:f});
  }
  listeners.pagehide({persisted:false});
  releaseStorage();
  for(let i=0;i<6;i++)await new Promise(r=>setImmediate(r));
  assert.equal(observerObserved,0);
  assert.equal(intervalsStarted,0);
});

test('popup disables Refresh when no ChatGPT tab is tracked and never starts refreshTimer after early pagehide',async()=>{
  const elements=new Map(),events={};let intervalsStarted=0,releaseGet;
  const el=id=>{if(!elements.has(id))elements.set(id,{id,innerHTML:'',textContent:'',dataset:{},style:{setProperty(){}},attrs:{},value:'',hidden:id==='prefs',disabled:false,setAttribute(k,v){this.attrs[k]=v;},querySelector:()=>null});return elements.get(id);};
  const doc={activeElement:null,documentElement:{dataset:{},lang:''},head:{appendChild(){}},body:{appendChild(){}},createElement:()=>el('tmp'),getElementById:el,addEventListener(){},removeEventListener(){}};
  const makeCtx=(earlyClose)=>{
    intervalsStarted=0;elements.clear();
    const ctx=vm.createContext({
      Date,Intl,Blob,URL:{createObjectURL:()=>'blob:1',revokeObjectURL(){}},
      navigator:{language:'en'},document:doc,setTimeout,clearTimeout,
      setInterval:()=>{intervalsStarted++;return 1;},clearInterval:()=>{},
      addEventListener:(k,f)=>{events[k]=f;},
      chrome:{
        i18n:{getUILanguage:()=>'en'},
        runtime:{getManifest:()=>({version:'1.9.6'}),sendMessage:async()=>({tabId:null,state:null})},
        tabs:{query:async()=>[{id:99}],sendMessage:async()=>{throw new Error('must not message non-chatgpt tab');}},
        action:{getUserSettings:async()=>({isOnToolbar:true})},
        storage:{local:{get:earlyClose?()=>new Promise(r=>{releaseGet=()=>r({});}):async()=>({})},onChanged:{addListener(){},removeListener(){}}}
      }
    });
    for(const f of ['core.js','ui.js','color-editor.js','popup.js']){
      vm.runInContext(fs.readFileSync(__dirname+'/../extension/'+f,'utf8'),ctx);
    }
    return ctx;
  };

  makeCtx(false);
  for(let i=0;i<8;i++)await new Promise(r=>setImmediate(r));
  assert.equal(elements.get('refreshNow').disabled,true);

  makeCtx(true);
  events.pagehide();
  releaseGet();
  for(let i=0;i<8;i++)await new Promise(r=>setImmediate(r));
  assert.equal(intervalsStarted,0);
});

const overview=(w,activeTabId)=>w.send({type:'limit-live-overview',activeTabId},null);
const digest=i=>i.toString(16).padStart(64,'0');
const report=(w,id,key,state,incognito=false)=>w.send({
  type:'limit-live-snapshot',state,foreground:true,profileKey:key
},{id:'ext',frameId:0,tab:{id,incognito,url:'https://chatgpt.com/'},url:'https://chatgpt.com/'});
const comparison=(w,enabled)=>w.send({type:'limit-live-compare',enabled},null);
function personal(w,p=82){
  const s=snap(p,w.now());
  s.usage.plan='plus';
  s.usage.windows.push({kind:'fiveHour',seconds:18000,remaining:13,resetAt:w.now()+7200000});
  s.usage.resets={available:1,detailsKnown:true,details:[{title:'Full reset',expiresAt:w.now()+3600000}]};
  return s;
}
test('verified Personal and Work slots survive a same-tab switch and worker suspend with separate reset details',async()=>{
  const w=makeWorker();
  await report(w,1,digest(1),personal(w));
  await report(w,1,null,{status:'switching'});
  assert.equal((await overview(w)).profiles.length,0);
  await report(w,1,digest(2),snap(46,w.now()));
  const live=await overview(w);
  assert.equal(live.profiles.length,2);
  const [a,b]=live.profiles;
  assert.deepEqual([a.kind,a.connected,a.active,a.state.usage.windows.length,a.state.usage.resets.available],
      ['personal',false,false,2,1]);
  assert.deepEqual([b.kind,b.connected,b.active,b.state.usage.windows.length,b.state.usage.resets],
      ['work',true,true,1,null]);
  assert.equal(live.state.usage.windows[0].remaining,46);
  w.events.removed(1);await w.settle();
  const restored=makeWorker({saved:w.session});
  const cached=await overview(restored);
  assert.equal(cached.state,null);
  assert.equal(cached.profiles.length,2);
  assert.ok(cached.profiles.every(p=>!p.connected&&!p.active));
  restored.advance(48*3600000-1);
  assert.equal((await overview(restored)).profiles.length,2);
  restored.advance(1);
  restored.events.alarm({name:'limit-live-freshness'});await restored.settle();
  assert.equal(restored.session.limitLiveToolbar.profiles.length,0);
  assert.equal((await overview(restored)).profiles.length,0);
});
test('parallel tabs select by ID and coalesce the same verified account, ignoring older responses',async()=>{
  const w=makeWorker(),first=snap(55,w.now());
  await report(w,1,digest(1),first);
  w.advance(1000);
  await Promise.all([report(w,2,digest(1),snap(22,w.now())),report(w,3,digest(2),personal(w))]);
  await report(w,2,digest(1),first);
  for(const id of [1,2]){
    const data=await overview(w,id);
    assert.equal(data.profiles.length,2);
    assert.equal(data.state.usage.windows[0].remaining,22);
    assert.equal(data.profiles.find(p=>p.active).kind,'work');
  }
  assert.equal((await overview(w,3)).state.usage.windows.length,2);
});
test('comparison slots drop arbitrary plan names, credentials and grant identifiers on write and never return hashes',async()=>{
  const w=makeWorker(),s=personal(w);
  Object.assign(s.usage,{plan:'hidden@example.invalid',email:'secret',accessToken:'secret',displayName:'secret',
    additional:[{name:'PRIVATE PLAN',windows:s.usage.windows}]});
  Object.assign(s.usage.resets.details[0],{id:'secret-credit',title:'Private Office'});
  await report(w,1,digest(8),s);
  const data=await overview(w);
  assert.equal(data.profiles[0].kind,'profile');
  assert.doesNotMatch(JSON.stringify([data,w.session,w.titles]),/private|@|secret|accessToken|displayName|email/i);
  assert.doesNotMatch(JSON.stringify(data),/[a-f0-9]{64}|profileKey/);
  assert.equal(w.session.limitLiveToolbar.profiles[0].state.usage.additional.length,0);
  await report(w,2,'hidden@example.invalid',s);
  assert.equal((await overview(w,2)).profiles.length,0);
  assert.doesNotMatch(JSON.stringify(w.session),/hidden@/);
});
test('comparison clear is popup-only, validates booleans, survives suspend and does not freeze normal tab updates',async()=>{
  const w=makeWorker();
  await report(w,1,digest(1),personal(w));
  await report(w,1,digest(2),snap(46,w.now()));
  assert.equal(await w.send({type:'limit-live-compare',enabled:false}),null);
  assert.equal((await comparison(w,'false')).ok,false);
  assert.equal((await overview(w)).profiles.length,2);
  assert.equal((await comparison(w,false)).profiles.length,0);
  const resumed=makeWorker({saved:w.session});
  resumed.advance(1000);
  await report(resumed,1,digest(2),snap(45,resumed.now()));
  const data=await overview(resumed);
  assert.equal(data.remember,false);assert.equal(data.profiles.length,0);
  assert.equal(data.state.usage.windows[0].remaining,45);
  assert.equal((await comparison(resumed,true)).profiles.length,1);
});
test('incognito reports never enter regular storage and cannot retrieve normal profiles',async()=>{
  const w=makeWorker();
  await report(w,1,digest(1),personal(w));
  const before=JSON.stringify(w.session);
  await report(w,7,digest(7),snap(11,w.now()),true);
  assert.equal(JSON.stringify(w.session),before);
  const data=await w.send({type:'limit-live-overview',incognito:true,activeTabId:7},null);
  assert.equal(data.state,null);assert.equal(data.remember,false);
  assert.equal(data.profiles.length,0);
  assert.equal((await overview(w)).profiles.length,1);
});
test('a settings wake loads the saved profile slot, failed slot writes roll back, and bridge loss removes dead actions',async()=>{
  const w=makeWorker(),calls=[];
  w.local.limitLiveProfileSlot='personal';
  w.chrome.runtime.sendNativeMessage=(_,msg,cb)=>{
    calls.push(msg);cb({ok:true,profiles:[],defaultSlot:'work',targets:['work']});
  };
  w.events.storageChanged({limitLiveSettings:{newValue:{language:'ru'}}},'local');
  await report(w,1,digest(1),snap(61,w.now()));
  assert.equal(calls[0].profile.slot,'personal');
  assert.equal(calls[0].autoSlot,false);
  w.chrome.storage.local.set=async()=>{throw Error('offline');};
  const failed=await w.send({type:'limit-live-set-slot',slot:'work'},null);
  assert.equal(failed.ok,false);
  assert.equal((await overview(w)).bridge.slot,'personal');
  w.chrome.runtime.sendNativeMessage=(_,msg,cb)=>cb(null);
  const disconnected=await overview(w);
  assert.equal(disconnected.bridge.ready,false);
  assert.equal(disconnected.bridge.targets.length,0);
  assert.equal(disconnected.profiles[0].kind,'personal');
});
test('a cold auto push passes mapping intent and a signed-out comparison cannot be restored by a stale peer',async()=>{
  const w=makeWorker();
  const row={key:digest(1),state:snap(61,w.now()),slot:'work'};
  const calls=[];
  const connect=worker=>worker.chrome.runtime.sendNativeMessage=(_,msg,cb)=>{
    calls.push(msg);cb({ok:true,profiles:[row],defaultSlot:'personal',targets:['work']});
  };
  connect(w);
  await report(w,1,row.key,row.state);
  assert.equal(calls[0].autoSlot,true);
  assert.equal((await overview(w)).profiles[0].kind,'personal');
  await report(w,1,null,{status:'signedOut'});
  w.events.removed(1);await w.settle();
  const resumed=makeWorker({saved:w.session});
  connect(resumed);
  assert.equal((await overview(resumed)).profiles.length,0);
  resumed.advance(1000);
  row.state=snap(55,resumed.now());
  assert.equal((await overview(resumed)).profiles[0].state.usage.windows[0].remaining,55);
});
test('private reports are never cached as painted regular tabs and private opens never reach the bridge',async()=>{
  const w=makeWorker();
  let paints=0,calls=0;
  w.chrome.action.setBadgeText=async()=>{paints++;};
  w.chrome.runtime.sendNativeMessage=(_,msg,cb)=>{calls++;cb({ok:true});};
  await report(w,7,digest(7),snap(11,w.now()),true);
  w.events.removed(7);await w.settle();
  await report(w,7,digest(7),snap(11,w.now()),true);
  assert.equal(paints,2);
  await w.send({type:'limit-live-open-profile',target:'work',incognito:true},null);
  assert.equal(calls,0);
  assert.equal(w.sessionWrites(),0);
});
test('six-profile cap evicts the oldest reading, labels same-plan slots and expires signed-out comparisons',async()=>{
  const w=makeWorker();
  for(let i=1;i<=8;i++){
    w.advance(1000);await report(w,1,digest(i),snap(i,w.now()));
  }
  const {profiles}=await overview(w);
  assert.equal(profiles.length,6);
  assert.deepEqual(Array.from(profiles,p=>p.number),[1,2,3,4,5,6]);
  assert.deepEqual(Array.from(profiles,p=>p.state.usage.windows[0].remaining),[3,4,5,6,7,8]);
  await report(w,1,null,{status:'signedOut'});
  assert.equal(w.session.limitLiveToolbar.profiles.length,0);
  w.events.removed(1);await w.settle();
  assert.equal((await overview(w)).profiles.length,0);
});
test('offline active reading is marked disconnected and never replaces an accepted current reading',async()=>{
  const w=makeWorker();
  await report(w,1,digest(1),personal(w));
  await report(w,1,digest(2),snap(30,w.now()));
  await report(w,1,digest(2),{...snap(30,w.now()),status:'offline'});
  const data=await overview(w);
  const active=data.profiles.find(p=>p.active);
  assert.equal(active.connected,false);
  assert.equal(active.state.status,'offline');
  assert.equal(w.session.limitLiveToolbar.profiles[1].state.status,'current');
});
