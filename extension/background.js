/* Event-driven toolbar state. No auth tokens, cookies, or network requests here. */
'use strict';
importScripts('core.js');
const C=globalThis.LimitLiveCore,KEY='limitLiveToolbar';
const browserRu=()=>chrome.i18n?.getUILanguage?.().startsWith('ru')||false;
let ru=browserRu(),langLoaded=false,toolbarCfg=C.settings();
const numberFormats=new Map(),timeFormats=new Map();
let queue=Promise.resolve();
const painted=new Map();
function enqueue(fn){const work=queue.then(fn);queue=work.catch(()=>{});return work;}
function fire(fn){enqueue(fn).catch(()=>{});}
function resolveRu(raw){const lang=C.settings(raw).language;return lang==='ru'||lang==='system'&&browserRu();}
function applySettings(raw){toolbarCfg=C.settings(raw);ru=resolveRu(raw);}
async function syncLanguage(){
  if(!chrome.storage.local?.get)return;
  try{applySettings((await chrome.storage.local.get('limitLiveSettings')).limitLiveSettings);}catch{}
}
async function load(){
  if(!langLoaded){langLoaded=true;await syncLanguage();}
  const saved=(await chrome.storage.session.get(KEY))[KEY];
  return saved&&typeof saved==='object'?{selected:saved.selected??null,tabs:saved.tabs||{}}:{selected:null,tabs:{}};
}
async function store(data){await chrome.storage.session.set({[KEY]:data});}
async function paint(state={},tabId){
  const badge=C.badge(state,Date.now(),toolbarCfg),{primary,secondary}=C.selectWindows(state),w=C.selectBadgeWindow(state,toolbarCfg)||primary;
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
  const title=w?`Limit Live · ${metricWord} ${exact}${extra}${badge.stale?' · '+(ru?'данные устарели':'stale data'):''}\nWork / Codex${time?' · '+time:''}`:`Limit Live · ${ru?'открой ChatGPT для обновления лимитов':'open ChatGPT to update allowance'}`;
  const key=tabId??'global',signature=JSON.stringify([badge.text,badge.color,title]);
  if(painted.get(key)===signature)return;
  const target=tabId===undefined?{}:{tabId};
  await Promise.all([chrome.action.setBadgeText({...target,text:badge.text}),chrome.action.setBadgeBackgroundColor({...target,color:badge.color}),chrome.action.setBadgeTextColor({...target,color:'#ffffff'}),chrome.action.setTitle({...target,title})]);
  painted.set(key,signature);
}
async function repaint(data){
  for(const [id,record] of Object.entries(data.tabs))await paint(record.state,Number(id)).catch(()=>{});
  await paint(data.tabs[data.selected]?.state||{status:'offline'});
}
const trustedPopup=sender=>sender.id===chrome.runtime.id&&sender.url===chrome.runtime.getURL('popup.html');
const trustedContent=sender=>{
  try{return sender.id===chrome.runtime.id&&sender.frameId===0&&Number.isInteger(sender.tab?.id)&&new URL(sender.url||sender.tab.url).origin==='https://chatgpt.com'}catch{return false}
};
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if(message?.type==='limit-live-snapshot'&&trustedContent(sender)){
    enqueue(async()=>{
      const data=await load(),id=sender.tab.id;
      data.tabs[id]={state:C.snapshot(message.state),seenAt:Date.now()};
      if(message.foreground===true||data.selected===null)data.selected=id;
      const entries=Object.entries(data.tabs);
      if(entries.length>32)data.tabs=Object.fromEntries(entries.sort((a,b)=>b[1].seenAt-a[1].seenAt).slice(0,32));
      for(const key of painted.keys())if(key!=='global'&&!data.tabs[key])painted.delete(key);
      if(!data.tabs[data.selected])data.selected=id;
      await store(data);await paint(data.tabs[id].state,id);await paint(data.tabs[data.selected]?.state);
      respond({ok:true});
    }).catch(()=>respond({ok:false}));return true;
  }
  if(message?.type==='limit-live-overview'&&trustedPopup(sender)){
    enqueue(async()=>{const data=await load();const tabId=data.tabs[message.activeTabId]?message.activeTabId:data.selected;const state=data.tabs[tabId]?.state||null;await paint(data.tabs[data.selected]?.state||{status:'offline'});respond({tabId:state?Number(tabId):null,state});}).catch(()=>respond({tabId:null,state:null}));return true;
  }
  return false;
});
chrome.tabs.onActivated.addListener(info=>fire(async()=>{const data=await load();if(data.tabs[info.tabId]){data.selected=info.tabId;await store(data);await paint(data.tabs[info.tabId].state);}}));
chrome.tabs.onRemoved.addListener(id=>fire(async()=>{const data=await load();if(!Object.prototype.hasOwnProperty.call(data.tabs,id))return;delete data.tabs[id];painted.delete(id);if(Number(data.selected)===id){const next=Object.keys(data.tabs).sort((a,b)=>data.tabs[b].seenAt-data.tabs[a].seenAt)[0];data.selected=next===undefined?null:Number(next);}await store(data);await paint(data.tabs[data.selected]?.state||{status:'offline'});}));
chrome.tabs.onUpdated.addListener((id,change)=>{if(change.status!=='loading')return;fire(async()=>{const data=await load();if(!data.tabs[id])return;data.tabs[id].state=C.snapshot({status:'loading'});await store(data);await paint(data.tabs[id].state,id).catch(()=>{});if(Number(data.selected)===id)await paint(data.tabs[id].state);});});
chrome.storage.onChanged?.addListener((changes,area)=>{if(area==='local'&&changes.limitLiveSettings){applySettings(changes.limitLiveSettings.newValue);langLoaded=true;fire(async()=>repaint(await load()));}});
async function ensure(){await chrome.alarms.create('limit-live-freshness',{periodInMinutes:1});await repaint(await load());}
chrome.alarms.onAlarm.addListener(alarm=>{if(alarm.name==='limit-live-freshness')fire(async()=>repaint(await load()));});
chrome.runtime.onInstalled.addListener(()=>fire(ensure));chrome.runtime.onStartup.addListener(()=>fire(ensure));
