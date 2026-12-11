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
    console,Date:FakeDate,URL,Promise,structuredClone,importScripts:()=>{},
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
  return {session,badges,titles,events,alarmsCreated,send,settle,advance:ms=>{now+=ms;},now:()=>now,sessionWrites:()=>sessionWrites};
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
