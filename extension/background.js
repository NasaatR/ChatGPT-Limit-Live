/* Event-driven toolbar state. No auth tokens, cookies, or network requests here. */
'use strict';
importScripts('core.js');
const C=globalThis.LimitLiveCore,KEY='limitLiveToolbar';
const browserRu=()=>chrome.i18n?.getUILanguage?.().toLowerCase().startsWith('ru')||false;
let ru=browserRu(),langLoaded=false,alarmChecked=false,toolbarCfg=C.settings();
const numberFormats=new Map(),timeFormats=new Map();
let queue=Promise.resolve();
const painted=new Map();
const LOADING_EVICT_MS=90000;
const hasTab=(tabs,id)=>id!=null&&Object.prototype.hasOwnProperty.call(tabs,id);
const pickNewest=tabs=>{const next=Object.keys(tabs).sort((a,b)=>(tabs[b].seenAt||0)-(tabs[a].seenAt||0))[0];return next===undefined?null:Number(next);};
function enqueue(fn){const work=queue.then(fn);queue=work.catch(()=>{});return work;}
function fire(fn){enqueue(fn).catch(()=>{});}
function resolveRu(raw){const lang=C.settings(raw).language;return lang==='ru'||lang==='system'&&browserRu();}
function applySettings(raw){toolbarCfg=C.settings(raw);ru=resolveRu(raw);}
async function syncLanguage(){
  if(!chrome.storage.local?.get)return true;
  try{applySettings((await chrome.storage.local.get('limitLiveSettings')).limitLiveSettings);return true;}catch{return false;}
}
async function ensureAlarmOnce(){
  if(alarmChecked)return;
  if(typeof chrome.alarms?.get!=='function'){alarmChecked=true;return;}
  try{
    const existing=await chrome.alarms.get('limit-live-freshness');
    if(!existing)await chrome.alarms.create('limit-live-freshness',{periodInMinutes:1});
    alarmChecked=true;
  }catch{}
}
// Compare only verified, top-level snapshots. The browser session owns
// the digest -> slot association. Neither digest nor tab ID is a UI label.
const PROFILE_TTL=48*3600000,MAX_PROFILES=6;
const validKey=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
function unpackProfiles(rows,now){
  const profiles=[];
  if(Array.isArray(rows)){
    for(const entry of rows.slice(0,MAX_PROFILES)){
      if(!validKey(entry?.key)||profiles.some(p=>p.key===entry.key))continue;
      const state=C.publicSnapshot(entry.state);
      if(!state.usage||state.status!=='current'||!state.updatedAt||state.updatedAt>now+2000||now-state.updatedAt>=PROFILE_TTL)continue;
      profiles.push({key:entry.key,state});
    }
  }
  return profiles;
}
function tabContext(usage,source){
  const {model,speed,effort,...quota}=usage;
  return {...quota,...C.modelInfo(source)};
}
function remember(data,key,state,foreground=false){
  const now=Date.now();
  if(!data.remember||!validKey(key)||state.status!=='current'||!state.usage||
      !state.updatedAt||state.updatedAt>now+2000||now-state.updatedAt>=PROFILE_TTL)return;
  // Retain just the shared windows and reset data, never other quota names.
  const row={...state,usage:{...state.usage,additional:[]}};
  const found=data.profiles.find(p=>p.key===key);
  if(found){
    // A selector change updates the active context without inventing a
    // newer quota reading. Hidden tabs cannot replace the focused choice.
    if(row.updatedAt>found.state.updatedAt)found.state=row;
    else if(foreground&&row.updatedAt===found.state.updatedAt){
      found.state.usage=tabContext(found.state.usage,row.usage);
    }
    return;
  }
  if(data.profiles.length>=MAX_PROFILES){
    const oldest=data.profiles.reduce((a,b)=>a.state.updatedAt<=b.state.updatedAt?a:b);
    if(oldest.state.updatedAt>row.updatedAt)return;
    data.profiles.splice(data.profiles.indexOf(oldest),1);
  }
  data.profiles.push({key,state:row});
}
function overview(data,activeTabId){
  const tabId=hasTab(data.tabs,activeTabId)?activeTabId:data.selected;
  const tab=hasTab(data.tabs,tabId)?data.tabs[tabId]:null;
  let state=tab?.state??null;
  const profiles=[];
  // Avoid briefly rendering the previous account on logout or navigation.
  if(data.remember&&(!tab||tab.profileKey&&state?.usage)){
    const rows=data.profiles.slice();
    if(tab){
      const index=rows.findIndex(p=>p.key===tab.profileKey);
      if(index<0){
        if(!state.updatedAt||Date.now()-state.updatedAt>=PROFILE_TTL)rows.length=0;
        else rows.unshift({key:tab.profileKey,state});
      }else if(state.status==='current'&&rows[index].state.updatedAt>state.updatedAt){
        // Quota is shared across tabs. The selected model, effort and speed
        // belong to this particular composer, even on an older reading.
        const latest=tabContext(rows[index].state.usage,state.usage);
        state={...rows[index].state,usage:{...latest,additional:state.usage.additional}};
      }
    }
    const counts=new Map();
    for(const row of rows.slice(0,MAX_PROFILES)){
      const kind=C.profileKind(row.state.usage);
      const number=(counts.get(kind)||0)+1;
      counts.set(kind,number);
      const active=tab?.profileKey===row.key;
      const connected=Object.values(data.tabs).some(t=>t.profileKey===row.key&&t.state?.status==='current'&&t.state.updatedAt===row.state.updatedAt);
      profiles.push({kind,number,active,connected,state:active?state:row.state});
    }
  }
  return {tabId:state?Number(tabId):null,state,profiles,remember:data.remember};
}


async function load(){
  if(!langLoaded)langLoaded=await syncLanguage();
  await ensureAlarmOnce();
  const saved=(await chrome.storage.session.get(KEY))[KEY];
  const tabs={};
  for(const [id,t] of Object.entries(saved?.tabs??{})){
    if(!/^\d+$/.test(id)||!t)continue;
    tabs[id]={state:C.publicSnapshot(t.state),seenAt:t.seenAt,loadingSince:t.loadingSince,
      profileKey:validKey(t.profileKey)?t.profileKey:null};
  }
  const remember=saved?.remember!==false;
  const profiles=remember?unpackProfiles(saved?.profiles,Date.now()):[];
  const data={selected:saved?.selected??null,tabs,remember,profiles};
  if(saved?.profiles?.length>profiles.length)await store(data);
  return data;
}
async function store(data){await chrome.storage.session.set({[KEY]:data});}
const deadlineFormats=new Map();
function resetLine(resets,locale,now){
  if(!resets?.available)return '';
  const count=(ru?'Сохранённые сбросы':'Saved resets')+' · '+resets.available;
  const dates=resets.details.filter(c=>Number.isFinite(c.expiresAt)).map(c=>c.expiresAt);
  if(!dates.length)return count;
  // A stale credit must not obscure the next upcoming deadline.
  const upcoming=dates.filter(at=>at>now);
  if(!upcoming.length)return count+' · '+(ru?'Проверь сроки в ChatGPT':'Check dates in ChatGPT');
  const at=Math.min(...upcoming);
  let formatter=deadlineFormats.get(locale);
  if(!formatter){
    formatter=new Intl.DateTimeFormat(locale,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'});
    deadlineFormats.set(locale,formatter);
  }
  const tone=C.expiryTone(at,now);
  const minutes=Math.ceil((at-now)/60000);
  const days=Math.floor(minutes/1440),hours=Math.floor(minutes%1440/60);
  const remaining=minutes<=60?minutes+(ru?' мин':' min'):days>=1?(hours?`${days}${ru?'д':'d'} ${hours}${ru?'ч':'h'}`:`${days}${ru?'д':'d'}`):Math.ceil(minutes/60)+(ru?' ч':' hr');
  return count+' · '+(ru?'Использовать до ':'Use by ')+formatter.format(at)+
    (tone==='soon'||tone==='urgent'?' · '+(ru?'осталось ':'')+remaining+(ru?'':' left'):'');
}
async function paint(state={},tabId){
  const now=Date.now(),badge=C.badge(state,now,toolbarCfg),{primary,secondary}=C.selectWindows(state),w=C.selectBadgeWindow(state,toolbarCfg)||primary;
  const other=w===primary?secondary:w===secondary?primary:null;
  const locale=ru?'ru':'en';
  let nf=numberFormats.get(locale);if(!nf){nf=new Intl.NumberFormat(locale,{maximumFractionDigits:1});numberFormats.set(locale,nf);}
  let tf=timeFormats.get(locale);if(!tf){tf=new Intl.DateTimeFormat(locale,{hour:'2-digit',minute:'2-digit'});timeFormats.set(locale,tf);}
  const usedMode=toolbarCfg.metric==='used';
  const metricVal=row=>usedMode?(typeof row.used==='number'&&Number.isFinite(row.used)?row.used:Math.round((100-row.remaining)*1e6)/1e6):row.remaining;
  const shortLabel=row=>row.kind==='fiveHour'?(ru?'5ч':'5h'):row.kind==='weekly'?(ru?'7д':'7d'):row.seconds?`${Math.round(row.seconds/3600)}${ru?'ч':'h'}`:'';
  const activeTag=w&&(w!==primary||toolbarCfg.badgeSource==='lowest'&&!!other)?shortLabel(w)+' ':'';
  const exact=w?activeTag+nf.format(metricVal(w))+'%':'';
  const extra=other?` · ${shortLabel(other)} ${nf.format(metricVal(other))}%`:'';
  const time=state.updatedAt?tf.format(state.updatedAt):'';
  const metricWord=usedMode?(ru?'использовано':'used'):(ru?'осталось':'remaining');
  const context=C.modelInfo(state.usage);
  const speeds={fast:'Fast 1.5x',standard:ru?'Стандартная':'Standard',ultrafast:'Ultrafast'};
  const effort=context.effort&&context.effort[0].toUpperCase()+context.effort.slice(1);
  const model=[context.model,speeds[context.speed],effort].filter(Boolean).join(' · ');
  const pool=ru?'Общий лимит':'Shared allowance';
  const excluded=ru?'Chat / Instant · расход общего лимита 0':'Chat / Instant · 0 shared usage';
  const title=w?[
    `Limit Live · ${metricWord} ${exact}${extra}${badge.stale?' · '+(ru?'данные устарели':'stale data'):''}`,
    model,excluded,resetLine(state.usage?.resets,locale,now),
    time?`${pool} · ${C.POOL} · ${time}`:`${pool} · ${C.POOL}`
  ].filter(Boolean).join('\n'):`Limit Live · ${ru?'открой ChatGPT для обновления лимитов':'open ChatGPT to update allowance'}\n${C.POOL}`;
  const key=tabId??'global',signature=JSON.stringify([badge.text,badge.color,title]);
  if(painted.get(key)===signature)return;
  const target=tabId===undefined?{}:{tabId};
  await Promise.all([chrome.action.setBadgeText({...target,text:badge.text}),chrome.action.setBadgeBackgroundColor({...target,color:badge.color}),chrome.action.setBadgeTextColor({...target,color:'#ffffff'}),chrome.action.setTitle({...target,title})]);
  painted.set(key,signature);
}
async function repaint(data){
  let dirty=false;
  const now=Date.now();
  for(const [id,record] of Object.entries(data.tabs)){
    const numId=Number(id);
    if(typeof record?.loadingSince==='number'&&now-record.loadingSince>LOADING_EVICT_MS){
      delete data.tabs[id];painted.delete(numId);dirty=true;continue;
    }
    if(typeof chrome.tabs?.get==='function'){
      try{await chrome.tabs.get(numId);}
      catch(err){
        if(/no tab with id|tab .* not found/i.test(String(err?.message||err))){
          delete data.tabs[id];painted.delete(numId);dirty=true;continue;
        }
      }
    }
    try{await paint(record.state,numId);}
    catch(err){
      if(/no tab with id|tab .* not found/i.test(String(err?.message||err))){
        delete data.tabs[id];painted.delete(numId);dirty=true;
      }
    }
  }
  if(dirty){
    if(!hasTab(data.tabs,data.selected))data.selected=pickNewest(data.tabs);
    await store(data);
  }
  await paint((hasTab(data.tabs,data.selected)?data.tabs[data.selected].state:null)||{status:'offline'});
}
const trustedPopup=sender=>sender.id===chrome.runtime.id&&sender.url===chrome.runtime.getURL('popup.html');
const trustedContent=sender=>{
  try{return sender.id===chrome.runtime.id&&sender.frameId===0&&Number.isInteger(sender.tab?.id)&&sender.tab.id>=0&&new URL(sender.url||sender.tab.url).origin==='https://chatgpt.com'}catch{return false}
};
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if(message?.type==='limit-live-snapshot'&&trustedContent(sender)){
    enqueue(async()=>{
      const data=await load(),id=sender.tab.id;
      const state=C.publicSnapshot(message.state);
      if(sender.tab.incognito){
        await paint(state,id);
        respond({ok:true});
        return;
      }
      const old=data.tabs[id];
      const profileKey=state.usage&&validKey(message.profileKey)?message.profileKey:null;
      if(state.status==='signedOut'){
        // Do not resurrect closed profiles after a sign-out and tab close.
        data.profiles=[];
      }
      const delayed=profileKey&&old?.profileKey===profileKey&&state.status==='current'&&
        old.state.status==='current'&&old.state.updatedAt>state.updatedAt;
      if(!delayed)data.tabs[id]={state,profileKey,seenAt:Date.now()};
      if(!delayed)remember(data,profileKey,state,message.foreground===true);
      if(message.foreground===true||data.selected===null)data.selected=id;
      const entries=Object.entries(data.tabs);
      if(entries.length>32)data.tabs=Object.fromEntries(entries.sort((a,b)=>
        (Number(b[0])===id)-(Number(a[0])===id)||b[1].seenAt-a[1].seenAt).slice(0,32));
      for(const key of painted.keys())if(key!=='global'&&!hasTab(data.tabs,key))painted.delete(key);
      if(!hasTab(data.tabs,data.selected))data.selected=id;
      await store(data);await paint(data.tabs[id].state,id);await paint(data.tabs[data.selected]?.state);
      respond({ok:true});
    }).catch(()=>respond({ok:false}));return true;
  }
  if((message?.type==='limit-live-overview'||message?.type==='limit-live-compare')&&trustedPopup(sender)){
    enqueue(async()=>{
      if(message.incognito===true){respond({tabId:null,state:null,profiles:[],remember:false});return;}
      const data=await load();
      if(message.type==='limit-live-compare'){
        if(typeof message.enabled!=='boolean'){respond({ok:false});return;}
        data.remember=message.enabled;
        data.profiles=[];
        if(data.remember)for(const t of Object.values(data.tabs))remember(data,t.profileKey,t.state);
        await store(data);
      }
      await paint((hasTab(data.tabs,data.selected)?data.tabs[data.selected].state:null)||{status:'offline'});
      respond({ok:true,...overview(data,message.activeTabId)});
    }).catch(()=>respond({ok:false,tabId:null,state:null,profiles:[]}));
    return true;
  }
  return false;
});
chrome.tabs.onActivated.addListener(info=>fire(async()=>{const data=await load();if(hasTab(data.tabs,info.tabId)){data.selected=info.tabId;await store(data);await paint(data.tabs[info.tabId].state);}}));
chrome.tabs.onRemoved.addListener(id=>fire(async()=>{const data=await load();if(!hasTab(data.tabs,id))return;delete data.tabs[id];painted.delete(id);if(Number(data.selected)===id)data.selected=pickNewest(data.tabs);await store(data);await paint((hasTab(data.tabs,data.selected)?data.tabs[data.selected].state:null)||{status:'offline'});}));
chrome.tabs.onUpdated.addListener((id,change)=>{if(change.status!=='loading')return;fire(async()=>{const data=await load();if(!hasTab(data.tabs,id))return;painted.delete(id);data.tabs[id].state=C.snapshot({status:'loading'});data.tabs[id].profileKey=null;data.tabs[id].loadingSince=Date.now();await store(data);await paint(data.tabs[id].state,id).catch(()=>{});if(Number(data.selected)===id)await paint(data.tabs[id].state);});});
chrome.storage.onChanged?.addListener((changes,area)=>{if(area==='local'&&changes.limitLiveSettings){applySettings(changes.limitLiveSettings.newValue);langLoaded=true;fire(async()=>repaint(await load()));}});
async function ensure(){await chrome.alarms.create('limit-live-freshness',{periodInMinutes:1});alarmChecked=true;await repaint(await load());}
chrome.alarms.onAlarm.addListener(alarm=>{if(alarm.name==='limit-live-freshness')fire(async()=>repaint(await load()));});
chrome.runtime.onInstalled.addListener(()=>fire(ensure));chrome.runtime.onStartup.addListener(()=>fire(ensure));
