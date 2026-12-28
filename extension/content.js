(()=>{
'use strict';
const C=globalThis.LimitLiveCore;
const UI=globalThis.LimitLiveUI;
const t=UI.t;
let cfg=C.settings(),stopped=false,pollTimer,eventTimer,tickTimer,generationTimer,observer,wasGenerating=false,storageError=false,lastAttempt=0;
let suspended=false,settingsChanged=false;
let root,host,layout,hoverDetails,pillRing,pillMiniRing,refs={};
const styleCache={},attrCache=new WeakMap();
function css(key,value){if(styleCache[key]===value)return;styleCache[key]=value;host.style.setProperty(key,value);}
let lastPublished=null,cachedPublicState,cachedUsage,cachedStatus,cachedAt,cachedInterval,lastLayoutKey='',lastAuthKey=null,lastAuthHash='';
let nativeResetRevision=0,checkedResetRevision=0;
// The usage endpoint does not always describe the open composer. Read only
// selected, visible native controls. No editor, message, menu or response
// text is a source. Only canonical values leave these functions.
const controlSelector=[
  ...['model-switcher-dropdown-button','model-selector-button','model-selector',
    'composer-model-selector','composer-model-button','reasoning-effort-button',
    'reasoning-effort-selector','effort-selector','composer-effort-button','effort-slider',
    'reasoning-effort-slider','composer-effort-slider','thinking-effort-slider',
    'composer-effort-selector','thinking-effort-button','composer-speed-button',
    'composer-speed-badge','model-speed-button','speed-selector','speed-badge']
    .map(id=>'[data-testid="'+id+'"]'),
  ':is(#composer-background,[data-testid="composer"],form:has(#prompt-textarea)) '+
    ':is(button,input[type="range"],[role="button"],[role="slider"],[aria-checked="true"],[aria-selected="true"])'+
    ':is([data-model-slug],[data-effort],[data-effort-level],[data-reasoning-effort],[data-effort-dots],'+
    '[data-speed-multiplier],[aria-label*="effort" i],[aria-label*="усил"],[aria-label*="speed" i],'+
    '[aria-label*="reasoning" i],[aria-label*="thinking" i],[aria-label*="мышления"],'+
    '[aria-label*="скорост"],[data-testid^="effort-dot-"][aria-checked="true"])'
].join(',');
const excludedArea='[hidden],[inert],[aria-hidden="true"],[contenteditable]:not([contenteditable="false"]),'+
  '[data-message-author-role],[data-testid^="conversation-turn"],[role="menu"],[role="listbox"],'+
  '[aria-pressed="false"],[aria-checked="false"],[aria-selected="false"]';
const seenControls=new WeakMap();
let nativeContext={},nativeOwner='',selectionChangedAt=0,lastHudHTML;
function controlContext(node){
  if(node.closest(excludedArea)||node.querySelector('input,textarea,[contenteditable],[role="menu"],[role="listbox"],[data-message-author-role]')||
     !node.getClientRects().length)return {};
  const style=getComputedStyle(node);
  if(style.visibility!=='visible'||style.opacity==='0')return {};
  const attr=name=>node.getAttribute(name);
  const fields={model:attr('data-model-slug')??attr('data-model'),
    effort:attr('data-reasoning-effort')??attr('data-effort-level')??attr('data-effort')??attr('data-effort-dots'),
    speed:attr('data-speed-multiplier')??attr('data-speed')};
  if(/effort|reasoning|thinking|усил|мышления/i.test([attr('data-testid'),attr('aria-label')].join(' '))){
    const rank=attr('aria-valuenow')??(node.matches('input[type="range"]')?node.value:null);
    const min=attr('aria-valuemin')??attr('min'),max=attr('aria-valuemax')??attr('max');
    const offset=min==='0'?1:0;
    fields.effort??=C.effortLevel(attr('aria-valuetext'))||attr('data-testid')?.match(/^effort-(dot-[1-5])$/)?.[1];
    if(rank!=null&&/^\d$/.test(rank)&&(!max||Number(max)+offset===5))fields.effort??=Number(rank)+offset;
  }
  for(const label of [attr('aria-valuetext'),node.innerText,attr('aria-label'),attr('title')]){
    if(!label||label.length>160)continue;
    const text=label.trim().replace(/\s+/g,' ');
    const model=text.match(/(?:^|[^\p{L}\d])(GPT[-_ ]?6(?:[._]\d+)?[-_ ](?:Astra|Sol)|Instant)(?![\p{L}\d])/iu);
    if(model)fields.model??=model[1];
    if(/(?:^|[^\d.,])1[.,]5\s*[x×х](?![\p{L}\d])/iu.test(text))fields.speed??='fast';
    else if(/^(?:Standard(?: speed)?|Обычная(?: скорость)?|Стандартная(?: скорость)?)$/i.test(text))fields.speed??='standard';
    if(fields.effort!=null||/(?:extra|very)[\s_-]+high/i.test(text))continue;
    const dots=text.match(/^(●+)(○*)$/u);
    const rank=text.match(/(?:^|\s)([1-5])\s*(?:\/|of|из)\s*5$/i);
    const exact=C.effortLevel(rank?.[1]??text);
    if(exact)fields.effort=exact;
    else if(dots&&text.length===5)fields.effort=dots[1].length;
    else {
      const tags=text.match(/dot[-_ ]?[1-5](?!\d)|[\p{L}]+/giu)||[];
      const levels=new Set(tags.map(C.effortLevel).filter(Boolean));
      if(levels.size===1)fields.effort=levels.values().next().value;
    }
  }
  return C.modelInfo(fields);
}
function readControls(hash){
  if(!hash||!document.querySelectorAll)return false;
  const found={};
  let count=0;
  for(const node of document.querySelectorAll(controlSelector)){
    if(++count>24)break;
    const context=controlContext(node),key=JSON.stringify(context);
    const previous=seenControls.get(node);
    // A previous workspace's still-mounted control can outlive a session
    // change. Wait for replacement or a new selection on that element.
    if(previous&&previous.hash!==hash&&previous.key===key)continue;
    seenControls.set(node,{hash,key});
    for(const [field,value] of Object.entries(context)){
      if(!(field in found))found[field]=value;
      else if(found[field]!==value)found[field]=''; // conflicting visible controls
    }
  }
  const next=C.modelInfo(found);
  if(nativeOwner===hash&&['model','effort','speed'].every(k=>next[k]===nativeContext[k]))return false;
  selectionChangedAt=nativeOwner===hash?Date.now():0;
  nativeContext=next;nativeOwner=hash;cachedPublicState=null;
  return true;
}
function withSelection(usage,hash){
  if(!usage||hash!==nativeOwner)return usage;
  const {model,speed,effort,...quota}=usage;
  return {...quota,...C.selectedContext(usage,nativeContext)};
}
function publicState(){
  const state=monitor.state;
  if(!cachedPublicState||cachedUsage!==state.usage||cachedStatus!==state.status||cachedAt!==state.updatedAt||cachedInterval!==cfg.interval){
    cachedUsage=state.usage;cachedStatus=state.status;cachedAt=state.updatedAt;cachedInterval=cfg.interval;cachedPublicState=C.publicSnapshot({...state,usage:withSelection(state.usage,state.profileKey),interval:cfg.interval});
  }
  return cachedPublicState;
}
function publish(force=false){
  if(stopped||suspended||!alive())return;
  const state=publicState(),foreground=!document.hidden&&(document.hasFocus?.()??true),badge=C.badge(state,Date.now(),cfg).text;
  if(!force&&lastPublished?.state===state&&lastPublished.foreground===foreground&&lastPublished.badge===badge)return;
  const publication={state,foreground,badge};lastPublished=publication;
  // This digest is for the worker only. It never enters the public snapshot.
  const profileKey=state.usage&&!chrome.extension?.inIncognitoContext?monitor.state.profileKey:undefined;
  try{const pending=chrome.runtime.sendMessage({type:'limit-live-snapshot',state,foreground,profileKey});pending?.then?.(reply=>{if(reply?.ok===false&&lastPublished===publication)lastPublished=null;},()=>{if(lastPublished===publication)lastPublished=null;});}catch{if(lastPublished===publication)lastPublished=null;}
}
const alive=()=>{try{return !!chrome.runtime.id}catch{return false}};
function stop(){
  if(stopped)return;
  stopped=true;clearTimeout(pollTimer);clearTimeout(eventTimer);clearInterval(tickTimer);clearTimeout(generationTimer);
  eventTimer=null;generationTimer=null;observer?.disconnect();layout?.destroy();hoverDetails?.destroy();pillRing?.destroy();pillMiniRing?.destroy();monitor.invalidate();
  window.removeEventListener?.('message',onMessage);document.removeEventListener?.('visibilitychange',onVisibility);
  document.removeEventListener?.('input',onNativeInput,true);
  window.removeEventListener?.('focus',onFocus);window.removeEventListener?.('online',onOnline);window.removeEventListener?.('offline',onOffline);
  window.removeEventListener?.('pageshow',onPageShow);window.removeEventListener?.('pagehide',onPageHide);
  if(alive()){
    chrome.runtime.onMessage?.removeListener?.(onRuntimeMessage);chrome.storage.onChanged?.removeListener?.(onStorageChanged);
  }
  document.removeEventListener?.('DOMContentLoaded',start);
  colorScheme?.removeEventListener?.('change',onSchemeChange);
  for(const pill of [refs.pill,refs.pillMini])if(pill)pill.onclick=pill.onkeydown=null;
  host?.remove?.();
}
async function get(key){try{return(await chrome.storage.local.get(key))[key]}catch{return undefined}}
async function save(){try{await chrome.storage.local.set({limitLiveSettings:cfg});storageError=false;}catch{storageError=true;if(cfg.hidden)cfg.hidden=false;}render();publish();}
async function json(path,headers={},signal,timeoutMs=12000){
  if(!['/api/auth/session','/backend-api/wham/usage','/backend-api/wham/rate-limit-reset-credits'].includes(path))throw new Error('Blocked endpoint');
  const timeout=AbortSignal.timeout(timeoutMs);
  const joined=new AbortController();const abort=()=>joined.abort();signal?.addEventListener('abort',abort,{once:true});timeout.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
  try {
    const response=await fetch('https://chatgpt.com'+path,{method:'GET',credentials:'include',cache:'no-store',redirect:'error',headers:{accept:'application/json',...headers},signal:joined.signal});
    if(!response.ok){const value=response.headers.get('retry-after');const seconds=Number(value);const parsed=value?(Number.isFinite(seconds)?seconds*1000:Date.parse(value)-Date.now()):0;const retryAfter=Number.isFinite(parsed)&&parsed>0?parsed:0;throw Object.assign(new Error('Usage HTTP error'),{status:response.status,retryAfter});}
    if(!response.headers.get('content-type')?.includes('application/json'))throw Object.assign(new Error('Unexpected format'),{code:'schema'});
    return await response.json();
  } finally {signal?.removeEventListener('abort',abort);timeout.removeEventListener('abort',abort);}
}
// Persist only an allowlisted usage schema. Never persist session, token, email or raw response.
function wire(usage){
  const n=C.publicSnapshot({usage}).usage;
  const pool=rows=>Object.fromEntries(rows.map((w,i)=>[i?'secondary_window':'primary_window',{limit_window_seconds:w.seconds,used_percent:w.used,reset_at:w.resetAt===null?null:w.resetAt/1000}]));
  return {plan_type:n.plan,...C.modelInfo(n),rate_limit:pool(n.windows),additional_rate_limits:n.additional.map(p=>({limit_name:p.name,rate_limit:pool(p.windows)})),rate_limit_reset_credits:C.resetWire(n.resets)};
}
async function usage(auth,signal){
  let hash=lastAuthHash;
  if(lastAuthKey!==auth.key){
    const bytes=new TextEncoder().encode(auth.key);hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
    lastAuthKey=auth.key;lastAuthHash=hash;
  }
  const run=async()=>{
    if(signal.aborted)throw new DOMException('Aborted','AbortError');
    const privateTab=chrome.extension?.inIncognitoContext;
    const entries=privateTab?{}:await get('limitLiveCache')||{};
    const cached=entries[hash]?.version===2?entries[hash]:null;
    const resetRevision=nativeResetRevision,resetPending=resetRevision!==checkedResetRevision;
    if(!resetPending&&cached&&cached.at<=Date.now()&&Date.now()-cached.at<20000){
      try{
        const normalized=C.normalize(cached.raw);
        const crossed=at=>at!=null&&at>cached.at&&at<=Date.now();
        if(!normalized.windows.some(w=>crossed(w.resetAt))&&!normalized.resets?.details.some(c=>crossed(c.expiresAt))){
          // Replay using the original context. This tab may have a different selector.
          C.observe(normalized.windows,cached.at,cached.history,C.modelInfo(cached.observed??normalized));
          return {normalized,updatedAt:cached.at,profileKey:hash};
        }
      }catch{/* A corrupt or older cache entry is a miss. */}
    }
    const headers={'authorization':'Bearer '+auth.token,'chatgpt-account-id':auth.account};
    const raw=await json('/backend-api/wham/usage',headers,signal);
    if(signal.aborted)throw new DOMException('Aborted','AbortError');
    const normalized=C.normalize(raw);
    readControls(hash);
    const observed=C.modelInfo(withSelection(normalized,hash));
    const at=Date.now(),discontinuity=selectionChangedAt>(cached?.at??at);
    let resetsCheckedAt=0;
    if(normalized.resets?.available>0&&normalized.resets.detailsKnown&&
       normalized.resets.details.length>=normalized.resets.available&&normalized.resets.details.every(c=>c.expiresAt!==null)){
      resetsCheckedAt=at; // The usage response already contains complete deadlines.
    }else if(normalized.resets?.available>0){
      let previous=null;try{previous=C.normalize(cached?.raw).resets}catch{}
      // Recheck once when a cached credit reaches its expiry, even if the count lags.
      const checkedAt=typeof cached?.resetsCheckedAt==='number'?cached.resetsCheckedAt:0;
      const crossedExpiry=previous?.details.some(c=>c.expiresAt!==null&&c.expiresAt>checkedAt&&c.expiresAt<=at);
      if(!resetPending&&checkedAt>0&&checkedAt<=at&&at-checkedAt<300000&&!crossedExpiry&&previous?.available===normalized.resets.available){
        resetsCheckedAt=cached.resetsCheckedAt;
        if(previous.detailsKnown&&!normalized.resets.details.length)normalized.resets=previous;
      }else{
        resetsCheckedAt=at;
        try{const details=C.resetCredits(await json('/backend-api/wham/rate-limit-reset-credits',headers,signal,3000),Date.now());if(details&&details.available===normalized.resets.available&&details.detailsKnown&&details.details.length>=normalized.resets.details.length)normalized.resets=details;}
        catch{/* Counts and ordinary usage remain available if the optional details endpoint fails. */}
      }
    }
    if(signal.aborted)throw new DOMException('Aborted','AbortError');
    const history=C.observe(normalized.windows,at,cached?.history,observed,discontinuity);
    const commit=async()=>{
      if(signal.aborted)return;
      checkedResetRevision=resetRevision;
      if(privateTab)return;
      // Re-read under the same lock after session verification. A faster
      // second tab may have committed a more recent response in the interim.
      const write=async()=>{
        const latest=await get('limitLiveCache')||{};
        if(signal.aborted||latest[hash]?.version===2&&latest[hash].at>at)return;
        const next=Object.fromEntries(Object.entries(latest).filter(([key,v])=>
          key!==hash&&/^[a-f0-9]{64}$/.test(key)&&v?.version===2&&Number.isFinite(v.at)&&
          v.at<=Date.now()&&Date.now()-v.at<3600000).sort((a,b)=>b[1].at-a[1].at).slice(0,7));
        next[hash]={version:2,raw:wire(normalized),at,resetsCheckedAt,history,observed};
        await chrome.storage.local.set({limitLiveCache:next});
      };
      return navigator.locks?navigator.locks.request('chatgpt-limit-live-usage-v1',{signal},write):write();
    };
    return {normalized,updatedAt:at,profileKey:hash,commit};
  };
  return navigator.locks?navigator.locks.request('chatgpt-limit-live-usage-v1',{signal},run):run();
}
const monitor=new C.Monitor({session:signal=>json('/api/auth/session',{},signal),usage,changed:state=>{if(state.status==='current')readControls(state.profileKey);render();publish()}});
function request(delay=1000){
  if(stopped||suspended)return;
  // Coalesce page activity; a busy page cannot produce an unbounded request loop.
  if(eventTimer)return;
  eventTimer=setTimeout(()=>{eventTimer=null;refresh()},Math.max(delay,5000-(Date.now()-lastAttempt)));
}
async function refresh(){
  if(stopped||suspended)return;if(!alive()){stop();return;}
  clearTimeout(pollTimer);
  if(!navigator.onLine){monitor.emit({status:'offline'});schedule();return;}
  const revision=nativeResetRevision;
  lastAttempt=Date.now();await monitor.refresh();schedule();
  // A hint arriving during a slow in-flight GET must not be lost.
  if(!stopped&&revision!==nativeResetRevision&&nativeResetRevision!==checkedResetRevision)request(0);
}
function schedule(){clearTimeout(pollTimer);if(!stopped&&!suspended)pollTimer=setTimeout(refresh,Math.max((document.hidden?Math.max(120,cfg.interval):cfg.interval)*1000,monitor.state.retryAt-Date.now()));}
function setText(node,value){
  if(node.textContent===value)return;
  const previous=node.textContent;
  node.textContent=value;
  if(previous?.includes('%')&&value.includes('%'))UI.animateValue(node);
}
function setData(node,key,value){if(node.dataset[key]!==value)node.dataset[key]=value;}
function setAttr(node,key,value){
  let map=attrCache.get(node);if(!map){map=new Map();attrCache.set(node,map);}
  const next=String(value);if(map.get(key)===next)return;map.set(key,next);node.setAttribute(key,next);
}
function paintOrb(orbEl,percentEl,tagEl,svgEl,trackEl,progressEl,model,diameter,ringWidth,showTag,tone){
  setText(percentEl,model.percent);setAttr(svgEl,'viewBox',`0 0 ${diameter} ${diameter}`);
  for(const circle of [progressEl,trackEl]){setAttr(circle,'cx',diameter/2);setAttr(circle,'cy',diameter/2);setAttr(circle,'r',(diameter-ringWidth)/2);setAttr(circle,'stroke-width',ringWidth);}
  setAttr(progressEl,'transform',`rotate(-90 ${diameter/2} ${diameter/2})`);setAttr(progressEl,'stroke-linecap',cfg.roundCaps&&model.progress<100?'round':'butt');
  setAttr(progressEl,'stroke-dashoffset',model.offset);setAttr(progressEl,'visibility',model.progress>0?'visible':'hidden');setAttr(trackEl,'visibility',cfg.track?'visible':'hidden');
  setData(orbEl,'stale',model.stale?'yes':'no');setData(orbEl,'shadow',cfg.shadow?'yes':'no');setData(orbEl,'glow',cfg.glow?'yes':'no');setData(orbEl,'tone',tone);setData(orbEl,'zero',model.remaining===0&&!model.stale?'yes':'no');
  if(tagEl){tagEl.hidden=!showTag||!model.tag;if(!tagEl.hidden)setText(tagEl,model.tag);}
}
function render(){
  if(!root||stopped||suspended)return;
  UI.setLanguage(cfg.language);if(host.lang!==UI.language)host.lang=UI.language;
  if(host.dataset.collapsed!==(cfg.collapsed?'yes':'no')||!cfg.tooltip)hoverDetails?.hide();
  setData(host,'theme',cfg.theme);setData(host,'collapsed',cfg.collapsed?'yes':'no');setData(host,'hidden',cfg.hidden?'yes':'no');setData(host,'layout',cfg.widgetLayout);
  css('--diameter',cfg.diameter+'px');
  if(cfg.hidden){lastLayoutKey='';hoverDetails?.hide();return;}
  const state=publicState(),{primary,secondary}=C.selectWindows(state),model=UI.orbModel(state,cfg),mini=UI.secondaryOrbModel(state,cfg),dual=!!mini,colors=UI.paintColors(cfg);
  const miniSize=UI.miniMetrics(cfg);
  const contextHTML=state.usage&&!model.stale?UI.effortBadges(state.usage,true):'';
  setData(host,'context',contextHTML?'yes':'no');
  if(lastHudHTML!==contextHTML){
    refs.hudContext.innerHTML=contextHTML;
    refs.hudContext.hidden=!contextHTML;
    lastHudHTML=contextHTML;
  }
  const primaryTone=cfg.adaptiveColors&&primary?model.tone:'normal';
  const miniTone=cfg.adaptiveColors&&mini?mini.tone:'normal';
  setData(host,'dual',dual?'yes':'no');
  setData(host,'tags',dual&&cfg.showPeriodTags?'yes':'no');
  setAttr(refs.orbTooltip,'aria-label',t.pool+' · '+C.POOL);
  for(const el of [refs.orb,refs.orbMini]){
    setAttr(el,'role',cfg.tooltip?'button':'group');
    setAttr(el,'aria-haspopup',cfg.tooltip?'dialog':'false');
    setAttr(el,'aria-description',t.drag);
  }
  css('--orb-text',colors.percent);css('--orb-bg',colors.background+Math.round(cfg.backgroundOpacity*2.55).toString(16).padStart(2,'0'));
  css('--orb-ring',primary?UI.ringToneColor(primary.remaining,cfg,colors):colors.ring);
  css('--tip-ring',colors.ring);
  css('--mini-ring',mini&&secondary?UI.ringToneColor(secondary.remaining,cfg,colors):colors.ring);
  css('--orb-warning',colors.warning);css('--orb-critical',colors.critical);
  css('--orb-track',colors.track);css('--pill-bg',colors.pill);css('--pill-text',colors.pillText);css('--tip-bg',colors.tooltip);css('--tip-text',colors.tooltipText);css('--tip-border',colors.tooltipBorder);
  css('--tip-font',cfg.tooltipFontSize+'px');css('--tip-width',cfg.tooltipWidth+'px');
  css('--text-space',1-2*cfg.ringWidth/cfg.diameter);
  css('--mini-text-space',1-2*miniSize.ringWidth/miniSize.diameter);
  css('--number-scale',cfg.numberScale);css('--number-weight',cfg.fontWeight);css('--ring-px',cfg.ringWidth+'px');css('--text-factor',Math.max(2.15,model.percent.length*.64+.22));
  css('--mini-diameter',miniSize.diameter+'px');css('--mini-ring-px',miniSize.ringWidth+'px');css('--mini-text-factor',Math.max(2.15,(mini?.percent||'…').length*.64+.22));
  const showTags=dual&&cfg.showPeriodTags;
  paintOrb(refs.orb,refs.orbPercent,refs.orbTag,refs.ringSvg,refs.ringTrack,refs.ringProgress,model,cfg.diameter,cfg.ringWidth,showTags,primaryTone);
  setData(refs.orbSlot,'tone',primaryTone);
  setAttr(refs.orb,'aria-label',`${model.title.replace(/\n/g,'. ')}${storageError?'. '+t.notSaved:''}`);
  refs.orbMiniSlot.hidden=!dual;refs.orbMini.hidden=!dual;
  if(dual){
    paintOrb(refs.orbMini,refs.orbMiniPercent,refs.orbMiniTag,refs.miniRingSvg,refs.miniRingTrack,refs.miniRingProgress,mini,miniSize.diameter,miniSize.ringWidth,showTags,miniTone);
    setData(refs.orbMiniSlot,'tone',miniTone);
    setAttr(refs.orbMini,'aria-label',mini.title.replace(/\n/g,'. '));
  }
  setAttr(refs.pillShell,'aria-label',t.drag);setAttr(refs.pill,'aria-label',model.title.replace(/\n/g,'. ')+'. '+t.expand);
  setData(refs.pillShell,'tone',primaryTone);
  setData(refs.pillShell,'zero',primary&&primary.remaining===0&&!model.stale?'yes':'no');
  const status=state.usage&&model.stale?t.stale:UI.t[state.status]||t.loading;
  setText(refs.pill,primary?`${model.label} · ${model.percent}${model.stale?' · ?':''}`:status);
  pillRing?.update(model,cfg);
  refs.pillMiniShell.hidden=!dual;
  if(dual){
    setAttr(refs.pillMiniShell,'aria-label',t.drag);setAttr(refs.pillMini,'aria-label',mini.title.replace(/\n/g,'. ')+'. '+t.expand);
    setData(refs.pillMiniShell,'tone',miniTone);
    setData(refs.pillMiniShell,'zero',mini.remaining===0&&!mini.stale?'yes':'no');
    setText(refs.pillMini,`${mini.tag||mini.label} · ${mini.percent}${mini.stale?' · ?':''}`);
    pillMiniRing?.update(mini,{...cfg,ringWidth:miniSize.ringWidth});
  }
  const layoutKey=`${contextHTML}:${cfg.diameter}:${cfg.collapsed}:${cfg.position}:${cfg.widgetLayout}:${cfg.metric}:${dual}:${cfg.showPeriodTags}:${cfg.point?.x??''}:${cfg.point?.y??''}`;
  if(layoutKey!==lastLayoutKey){lastLayoutKey=layoutKey;layout?.update();}
  hoverDetails?.update();
}
function setMode(mode){cfg=C.settings({...cfg,hidden:mode==='icon',collapsed:mode==='compact'});render();save();}
function mount(){
  if(stopped||host?.isConnected)return;
  if(!host){
    host=document.createElement('div');host.id='chatgpt-limit-live';host.style.cssText='position:fixed;z-index:2147483000;display:block';root=host.attachShadow({mode:'closed'});
    root.innerHTML=`<style>${UI.styles}</style><div class="pill-cluster" id="pillCluster"><div class="pill-shell" id="pillShell" tabindex="0" role="group" aria-label="${UI.t.drag}"><svg class="pill-ring" id="pillRingSvg" aria-hidden="true"><path class="pill-ring-track" id="pillRingTrack"/><path class="pill-ring-progress" id="pillRingProgress" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg><div class="pill" id="pill" role="button" tabindex="0" aria-label="${UI.t.expand}"></div></div><div class="pill-shell pill-mini" id="pillMiniShell" tabindex="0" role="group" aria-label="${UI.t.drag}" hidden><svg class="pill-ring" id="pillMiniRingSvg" aria-hidden="true"><path class="pill-ring-track" id="pillMiniRingTrack"/><path class="pill-ring-progress" id="pillMiniRingProgress" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg><div class="pill" id="pillMini" role="button" tabindex="0" aria-label="${UI.t.expand}"></div></div></div><div class="orb-cluster" id="orbCluster"><div class="orb-slot" id="orbSlot"><article class="orb orb-primary" id="orb" tabindex="0" role="button" aria-haspopup="dialog" aria-controls="orbTooltip"><svg class="orb-ring" id="ringSvg" viewBox="0 0 50 50" aria-hidden="true"><circle class="ring-track" id="ringTrack"/><circle class="ring-progress" id="ringProgress" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg><div class="orb-center"><strong class="orb-number" id="orbPercent">…</strong></div></article><span class="orb-tag" id="orbTag" aria-hidden="true" hidden></span></div><div class="orb-slot slot-mini" id="orbMiniSlot" hidden><article class="orb orb-mini" id="orbMini" tabindex="0" role="button" aria-haspopup="dialog" aria-controls="orbTooltip"><svg class="orb-ring" id="miniRingSvg" viewBox="0 0 38 38" aria-hidden="true"><circle class="ring-track" id="miniRingTrack"/><circle class="ring-progress" id="miniRingProgress" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg><div class="orb-center"><strong class="orb-number" id="orbMiniPercent">…</strong></div></article><span class="orb-tag" id="orbMiniTag" aria-hidden="true"></span></div></div><div class="hud-context" id="hudContext" hidden></div><div class="orb-tooltip" id="orbTooltip" role="dialog" aria-label="${C.POOL}" hidden></div>`;
    for(const id of ['orbCluster','orbSlot','orb','orbPercent','orbTag','ringSvg','ringProgress','ringTrack','orbMiniSlot','orbMini','orbMiniPercent','orbMiniTag','miniRingSvg','miniRingProgress','miniRingTrack','pillCluster','pill','pillShell','pillRingSvg','pillRingTrack','pillRingProgress','pillMini','pillMiniShell','pillMiniRingSvg','pillMiniRingTrack','pillMiniRingProgress','hudContext','orbTooltip'])refs[id]=root.getElementById(id);
    pillRing=new globalThis.LimitLivePill(refs.pillShell,refs.pillRingSvg,refs.pillRingTrack,refs.pillRingProgress);
    pillMiniRing=new globalThis.LimitLivePill(refs.pillMiniShell,refs.pillMiniRingSvg,refs.pillMiniRingTrack,refs.pillMiniRingProgress);
    for(const pill of [refs.pill,refs.pillMini]){
      const expand=()=>{
        hoverDetails?.hide();
        setMode('panel');
        const target=pill===refs.pillMini&&!refs.orbMini.hidden?refs.orbMini:refs.orb;
        target.focus?.({preventScroll:true});
      };
      pill.onclick=expand;
      pill.onkeydown=e=>{if(['Enter','Space'].includes(C.shortcutCode(e))){e.preventDefault();expand()}};
    }
    layout=new globalThis.LimitLiveLayout(host,[refs.orb,refs.orbMini,refs.pillShell,refs.pillMiniShell],()=>cfg,(patch,persist)=>{
      cfg=C.settings({...cfg,...patch});
      if(persist){save();hoverDetails?.schedulePosition?.();}
    });
    hoverDetails=new globalThis.LimitLiveTooltip(host,[refs.orbCluster,refs.pillCluster],refs.orbTooltip,()=>({...publicState(),error:storageError?t.notSaved:''}),()=>cfg,[refs.orbCluster]);
  }
  lastLayoutKey='';document.documentElement.appendChild(host);render();
}
function onMessage(event){
  if(stopped||event.source!==window||event.origin!=='https://chatgpt.com'||event.data?.source!=='limit-live-v1')return;
  const {type,value}=event.data;
  if(type==='context'&&typeof value==='string'&&/^[\w-]{1,128}$/.test(value)&&monitor.hint!==value){monitor.invalidate(value);request(0)}
  else if(type==='session'){monitor.invalidate(monitor.hint);request(0)}
  else if(type==='activity')request(3000);
  // A native reset completion is only a refresh hint. Percentages still come from our GET.
  else if(type==='reset'){nativeResetRevision++;request(0);}
}
const onVisibility=()=>{if(stopped)return;if(!document.hidden)request(0);publish(true);schedule()};
function onNativeInput(event){
  if(stopped||monitor.state.status!=='current'||!event.target?.matches?.('input[type="range"]')||
     !event.target.matches(controlSelector))return;
  if(readControls(monitor.state.profileKey)){render();publish();}
}
const onFocus=()=>{if(stopped)return;request(0);publish(true)};
const onOnline=()=>{if(!stopped)request(0)};
const onOffline=()=>{if(stopped)return;monitor.emit({status:'offline'});schedule()};
function startTicks(){
  if(!suspended&&tickTimer==null)tickTimer=setInterval(()=>{
    if(!alive()){stop();return;}
    if(!document.hidden)render();
    publish();
  },15000);
}
const onPageShow=()=>{
  if(stopped)return;
  if(suspended){
    suspended=false;
    if(root){startTicks();render();publish(true);}
  }
  request(0);
};
const onPageHide=e=>{
  if(!e?.persisted){stop();return;}
  suspended=true;
  clearTimeout(pollTimer);clearTimeout(eventTimer);clearTimeout(generationTimer);clearInterval(tickTimer);
  eventTimer=generationTimer=tickTimer=null;
  hoverDetails?.hide();
  // No late request may publish, write the cache or rearm a poll in the BFCache.
  monitor.invalidate(monitor.hint);
};
const onSchemeChange=()=>{if(!stopped)render()};
const onRuntimeMessage=(message,_sender,respond)=>{
  if(stopped||(_sender&&_sender.id&&_sender.id!==chrome.runtime.id))return;
  if(message?.type==='limit-live-state'){respond(publicState());}
  if(message?.type==='limit-live-settings'){setMode('panel');respond({ok:true})}
  if(message?.type==='limit-live-refresh'){nativeResetRevision++;request(0);respond({ok:true,retryAt:monitor.state.retryAt})}
};
const onStorageChanged=(changes,area)=>{
  if(stopped||area!=='local'||!changes.limitLiveSettings)return;
  settingsChanged=true;cfg=C.settings(changes.limitLiveSettings.newValue);
  if(root){render();publish();schedule();}
};
window.addEventListener('message',onMessage);
document.addEventListener('visibilitychange',onVisibility);
document.addEventListener('input',onNativeInput,true);
window.addEventListener('focus',onFocus);window.addEventListener('online',onOnline);window.addEventListener('offline',onOffline);
window.addEventListener('pageshow',onPageShow);window.addEventListener('pagehide',onPageHide);
chrome.runtime.onMessage.addListener(onRuntimeMessage);
chrome.storage.onChanged.addListener(onStorageChanged);
const colorScheme=globalThis.matchMedia?.('(prefers-color-scheme: dark)');
colorScheme?.addEventListener?.('change',onSchemeChange);
(async()=>{
  const saved=await get('limitLiveSettings');
  if(!settingsChanged)cfg=C.settings(saved);
  if(stopped)return;
  if(!document.documentElement)document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
function start(){
  if(stopped||!alive()){stop();return;}
  UI.setLanguage(cfg.language);mount();
  observer=new MutationObserver(()=>{
    if(stopped||suspended)return;
    if(!host?.isConnected)mount();
    if(generationTimer)return;
    generationTimer=setTimeout(()=>{generationTimer=null;if(stopped)return;
      if(monitor.state.status==='current'&&readControls(monitor.state.profileKey)){render();publish();}
      const generating=!!document.querySelector('[data-testid="stop-button"],button[aria-label="Stop generating"]');
      if(wasGenerating&&!generating)request(1500);wasGenerating=generating;
    },250);
  });observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,
    attributeFilter:['data-testid','data-model','data-model-slug','data-effort','data-effort-level','data-effort-dots',
      'data-reasoning-effort','data-speed','data-speed-multiplier','aria-valuenow','aria-valuemin','aria-valuemax','aria-valuetext','aria-label',
      'aria-checked','aria-pressed','aria-selected','aria-hidden','hidden','title']});
  startTicks();
  window.postMessage({source:'limit-live-query-v1'},location.origin);refresh();
}
})();
