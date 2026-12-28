'use strict';
const C=globalThis.LimitLiveCore,UI=globalThis.LimitLiveUI,t=UI.t;
let cfg=C.settings(),savedCfg=cfg,state=null,selectedTabId=null,saving=0,revision=0,saveTimer=null,saveState='idle',colorEditor,writes=Promise.resolve();
let view='overview',prefSection='geometryGroup',mountedLanguage='',errorMessage='',errorCode='',backupState='',undoSettings=null,importBusy=false,pendingScroll=null,lastControlsCfg=null,lastControlsLang='';
let defaultPreset=null,jsonBoxOpen=false,jsonDraft='',jsonEdited=false,refreshBusy=false,lastManualRefreshAt=0,copiedAction='',copyFeedbackTimer=null;
let previewDraft=null,failedCfg=null,copyBusy='';
let settingsChanged=false,presetChanged=false;
let profiles=[],remember=true,comparisonBusy=false,clockTimer=null,overviewRevision=0,privateTab=false;
let bridge={ready:false,targets:[],slot:'auto',defaultSlot:null,activeKind:null},openBusy=false,openBusyTarget=null;
const resetGuards=new Set();
const version=chrome.runtime.getManifest?.().version||'',htmlCache=new Map(),els=new Map();
const q=id=>{let node=els.get(id);if(!node){node=document.getElementById(id);if(node)els.set(id,node);}return node;};
const groupIds=UI.settingsSections.map(row=>row[0]);
const style=document.createElement('style');style.textContent=UI.styles;document.head.appendChild(style);
let boundsTimer=null;
function syncPopupBounds(){
  const rootStyle=document.documentElement?.style;
  if(!rootStyle)return;
  const w=Number(globalThis.innerWidth)||0,h=Number(globalThis.innerHeight)||0;
  if(w>=240&&w<400)rootStyle.setProperty('--popup-w',w+'px');
  else if(w>=400)rootStyle.removeProperty('--popup-w');
  if(h>=200&&h<596)rootStyle.setProperty('--popup-h',h+'px');
  else if(h>=596)rootStyle.removeProperty('--popup-h');
}
const isExtPopup=globalThis.location?.protocol==='chrome-extension:';
if(!isExtPopup)syncPopupBounds();
else boundsTimer=setTimeout(()=>{boundsTimer=null;if(!closed)syncPopupBounds();},160);
const onWinResize=()=>{if(closed||isExtPopup&&boundsTimer!==null)return;syncPopupBounds();};
globalThis.addEventListener?.('resize',onWinResize);
function setError(message='',code=''){errorMessage=message;errorCode=code;if(mountedLanguage&&q('error'))q('error').textContent=code?t[code]:message;}
function setHTML(id,markup){
  // Live clock text is patched in place, keeping focused links and selections
  // intact across background polling when the deadlines have not changed.
  const signature=id==='profiles'||id==='resets'?markup.replace(/(data-clock="\d+"[^>]*>)[^<]*/g,'$1'):markup;
  if(htmlCache.get(id)===signature)return false;
  htmlCache.set(id,signature);q(id).innerHTML=markup;
  return true;
}
// Keep progress-bar transitions tied to percentage changes, never to a timer tick.
function renderMeters(markup){
  if(htmlCache.get('meters')===markup)return;
  const container=q('meters');
  const before=Array.from(container.querySelectorAll?.('.track')||[],el=>({
    label:el.getAttribute('aria-label'),value:el.getAttribute('aria-valuenow')
  }));
  setHTML('meters',markup);
  if(!before.length||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  container.querySelectorAll?.('.track').forEach((el,i)=>{
    const from=before[i],next=el.getAttribute('aria-valuenow');
    if(!from||from.label!==el.getAttribute('aria-label')||from.value===next)return;
    const bar=el.querySelector('.fill');
    bar?.animate?.([{width:from.value+'%'},{width:next+'%'}],{duration:240,easing:'ease-out'});
    UI.animateValue(el.closest('.quota')?.querySelector('.quota-value strong'));
  });
}
function cancelDebounce(){if(saveTimer!==null){clearTimeout(saveTimer);saveTimer=null;}}
function mount(){
  const activeId=document.activeElement?.id||'',scroller=mountedLanguage?q(view==='settings'?'prefsHolder':'overview'):null,scrollTop=scroller?.scrollTop||0;
  colorEditor?.destroy();htmlCache.clear();els.clear();lastControlsCfg=null;lastControlsLang='';mountedLanguage=UI.language;
  q('app').innerHTML=`<header class="popup-header"><div class="brand"><span class="brand-mark">${UI.svg('logo')}</span><span class="brand-copy"><h1 class="brand-title">Limit Live</h1><small>${C.POOL}</small></span></div><span id="plan" class="plan"></span></header><nav class="popup-tabs" role="tablist" aria-label="Limit Live"><button type="button" id="overviewTab" role="tab" aria-keyshortcuts="o" title="${UI.esc(t.overview)} · O" aria-controls="overview">${t.overview}</button><button type="button" id="settings" role="tab" aria-keyshortcuts="s" title="${UI.esc(t.settings)} · S" aria-controls="prefsHolder">${UI.svg('gear')}${t.settings}</button></nav><div id="error" class="popup-error" role="status"></div><section id="overview" class="popup-view" role="tabpanel" aria-labelledby="overviewTab"><div id="profiles"></div><div id="meters"></div><div id="poolInfo"></div><div id="resets"></div><div id="additional" class="additional"></div><section class="display-controls"><div class="control-heading">${t.widget}</div><div id="mode" class="segments mode" role="radiogroup" aria-label="${t.display}"><button type="button" role="radio" id="modePanel" aria-checked="false">${t.panel}</button><button type="button" role="radio" id="modeCompact" aria-checked="false">${t.compact}</button><button type="button" role="radio" id="modeIcon" aria-checked="false">${t.iconOnly}</button></div>${UI.sizeControl()}<p id="modeHint" class="note mode-hint" hidden>${t.modeHint}</p></section><p id="pin" class="note pin-note" hidden>${t.pin}</p></section><footer id="overviewFooter" class="popup-footer"><div class="footer"><span id="status" class="status" role="status"></span><span id="checked" class="version"></span><div class="footer-actions"><button type="button" id="copyStatus" class="copy-button" aria-label="${UI.esc(t.copyStatus)}" aria-keyshortcuts="c" title="${UI.esc(t.copyStatus)} · C">${UI.svg('copy')}</button><button type="button" id="refreshNow" class="refresh-button" aria-label="${UI.esc(t.refreshNow)}" aria-keyshortcuts="r" title="${UI.esc(t.refreshNow)} · R">${UI.svg('refresh')}</button><a id="open" class="open-link" href="https://chatgpt.com/" target="_blank" rel="noreferrer noopener" aria-label="${UI.esc(t.open)}" title="${UI.esc(t.open)}">ChatGPT${UI.svg('arrow')}</a></div></div></footer><section id="prefsHolder" class="popup-view" role="tabpanel" aria-labelledby="settings" hidden></section>`;
  q('prefsHolder').innerHTML=UI.controls({mode:false});
  q('pref_generalGroup').title=t.appTab+' · 4 · Limit Live v'+version;
  tabsObserver?.disconnect();
  tabsObserver?.observe(q('prefsHolder').querySelector('.settings-head'));
  bind();pendingScroll={view,top:scrollTop};
  if(activeId)pendingScroll.focus=activeId;
}
function setView(next){previewDraft=null;view=next;if(next==='overview')colorEditor?.close(false);render();if(next==='overview')UI.tickClocks(q('overview'));}
function setSection(id){
  if(!groupIds.includes(id))return;
  if(id!==prefSection){previewDraft=null;colorEditor?.close(false);prefSection=id;pendingScroll={view:'settings',top:0};}
  render();
}
function describeJsonDraft(text){
  const raw=String(text||'');if(!raw.trim())return '';
  try{
    const parsed=C.importSnapshot(raw,cfg);
    const themeName=t[parsed.settings.theme]||parsed.settings.theme;
    const metricTag=parsed.settings.metric==='used'?` · ${t.metricUsed}`:'';
    const badgeTag=parsed.kind==='settings'&&parsed.settings.badgeSource!=='weekly'?` · ${parsed.settings.badgeSource==='lowest'?t.badgeLowest:t.shortFiveHour}`:'';
    const kind=parsed.kind==='appearance'?t.jsonKindAppearance:t.jsonKindSettings;
    const extra=parsed.kind==='settings'?` · ${parsed.settings.language.toUpperCase()}`:'';
    return `${t.jsonValidPrefix}: ${kind} · ${parsed.settings.diameter} px · ${themeName}${metricTag}${badgeTag}${extra}`;
  }catch{return t.jsonInvalidShort;}
}
function syncJsonSummary(){
  const summaryEl=q('jsonSummary'),box=q('settingsJsonBox');if(!summaryEl)return;
  const text=jsonBoxOpen?describeJsonDraft(jsonDraft):'';
  summaryEl.hidden=!text;if(text)summaryEl.textContent=text;
  if(box)box.setAttribute?.('aria-invalid',String(jsonBoxOpen&&!!jsonDraft.trim()&&text===t.jsonInvalidShort));
}
function dismissJson(e){
  e.preventDefault();e.stopPropagation();jsonBoxOpen=false;render();q('toggleJsonBox').focus();
}
function renderPreview(){
  const area=q('appearancePreview');
  area.hidden=view!=='settings'||!['geometryGroup','colorsGroup','tooltipGroup'].includes(prefSection);
  if(area.hidden)return;
  // A typed value may be incomplete. Preview a valid draft locally, without
  // writing it or clamping dependent settings until the edit is committed.
  const effective=previewDraft?C.settings({...cfg,...previewDraft}):cfg;
  setHTML('appearancePreview',UI.previewHTML(state,effective,prefSection,!!previewDraft));
}
function render(){
  if(closed)return;
  UI.setLanguage(cfg.language);if(mountedLanguage!==UI.language)mount();
  document.documentElement.lang=UI.language;document.documentElement.dataset.theme=cfg.theme;
  q('overview').hidden=view!=='overview';q('overviewFooter').hidden=view!=='overview';q('prefsHolder').hidden=view!=='settings';q('prefs').hidden=view!=='settings';
  for(const [id,selected] of [['overviewTab',view==='overview'],['settings',view==='settings']]){q(id).setAttribute('aria-selected',String(selected));q(id).setAttribute('tabindex',selected?'0':'-1');}
  for(const id of groupIds){const selected=id===prefSection;q(id).hidden=!selected;q('pref_'+id).setAttribute('aria-selected',String(selected));q('pref_'+id).setAttribute('tabindex',selected?'0':'-1');}
  renderPreview();
  const info=C.badge(state||{},Date.now(),cfg);
  const plan=state?.usage?.plan||'';
  q('plan').textContent=plan==='self_serve_business_prolite'?'Business ProLite':plan.replace(/^self_serve_/,'').replace(/_/g,' ');
  q('plan').dataset.profile=C.profileKind(state?.usage);
  q('plan').hidden=!plan;
  const emptyState=!state?'empty':state.status==='loading'||state.status==='switching'?'loading':['signedOut','forbidden','limited','unsupported','identity','offline'].includes(state.status)?'error':'empty';
  q('meters').setAttribute('aria-busy',String(!state?.usage&&emptyState==='loading'));
  const focusedTarget=document.activeElement?.dataset?.openTarget;
  const replaced=setHTML('profiles',UI.profilesHTML(remember?profiles:[],cfg,!!state?.usage,Date.now(),bridge));
  syncOpenBusy();
  if(replaced&&focusedTarget&&!openBusy){
    const buttons=q('profiles').querySelectorAll('[data-open-target]');
    Array.from(buttons).find(btn=>btn.dataset.openTarget===focusedTarget)?.focus({preventScroll:true});
  }
  q('compareProfiles').checked=remember;
  q('compareProfiles').disabled=privateTab||comparisonBusy||overviewRevision===0;
  const slotWrap=q('bridgeSlotWrap');
  if(slotWrap){
    slotWrap.hidden=!bridge.ready||privateTab;
    for(const val of ['auto','personal','work']){
      const b=q('profileSlot_'+val);
      if(b){
        const checked=(bridge.slot||'auto')===val;
        b.setAttribute('aria-checked',String(checked));b.setAttribute('tabindex',checked?'0':'-1');b.disabled=comparisonBusy;
      }
    }
  }
  renderMeters(state?.usage?UI.meters(state.usage,cfg,state):`<p class="empty" data-state="${emptyState}">${UI.esc(state?t[state.status]||t.loading:t.noTab)}</p>`);
  setHTML('poolInfo',state?.usage?UI.poolHTML(state.usage,false,state,cfg):'');
  for(const [id,markup] of [['additional',state?.usage?.additional?.length?`<details><summary>${t.additional}</summary>${state.usage.additional.map(p=>`<h2>${UI.esc(p.name)}</h2>${UI.meters(p,cfg)}`).join('')}</details>`:''],['resets',state?.usage?UI.resetsHTML(state.usage.resets,info.stale,state,cfg):'']]){
    const box=q(id),open=box.querySelector('details')?.open;
    const focusables=box.querySelectorAll?.('a,summary,button');
    const activeIdx=focusables&&document.activeElement?Array.prototype.indexOf.call(focusables,document.activeElement):-1;
    const changed=setHTML(id,markup);
    if(changed){
      if(open){const details=box.querySelector('details');if(details)details.open=true;}
      if(activeIdx>=0){box.querySelectorAll?.('a,summary,button')?.[activeIdx]?.focus?.({preventScroll:true});}
    }
  }
  q('status').textContent=state?.usage?(info.stale?t.stale:t.auto):(state?t[state.status]||t.loading:t.empty);q('status').dataset.stale=info.stale?'yes':'no';
  q('checked').textContent=state?.updatedAt?UI.shortTime(state.updatedAt):'—';
  q('checked').title=state?.updatedAt?`${t.source} · ${UI.dateTime(state.updatedAt)}`:'';
  q('copyStatus').disabled=!state?.usage;
  for(const id of ['copyStatus','copyAppearance','copySettings']){
    const copied=copiedAction===id;
    q(id).dataset.copied=copied?'yes':'no';
    q(id).setAttribute('aria-busy',String(copyBusy===id));
    setHTML(id,UI.svg(copied?'check':'copy')+(id==='copyStatus'?'':UI.esc(t[id])));
  }
  const refreshBtn=q('refreshNow');
  if(refreshBtn){refreshBtn.disabled=refreshBusy||selectedTabId==null;refreshBtn.dataset.busy=refreshBusy?'yes':'no';}
  if(cfg!==lastControlsCfg||UI.language!==lastControlsLang){
    lastControlsCfg=cfg;lastControlsLang=UI.language;
    UI.setControls(document,cfg,q);
    q('diameterValue').textContent=cfg.diameter+' px';
    const colors=UI.paintColors(cfg);q('contrastHint').textContent=((cfg.backgroundOpacity===100&&C.contrast(colors.percent,colors.background)<4.5)||C.contrast(colors.pillText,colors.pill)<4.5||C.contrast(colors.tooltipText,colors.tooltip)<4.5)?t.lowContrast:'';
  }
  q('colorSaveStatus').textContent=saveState==='saving'?t.saving:saveState==='saved'?t.saved:saveState==='error'?t.notSaved:t.autosave;q('colorSaveStatus').dataset.state=saveState;colorEditor?.update();
  q('backupStatus').textContent=backupState?t[backupState]:'';
  q('backupStatus').className=backupState.startsWith('copied')?'sr-only':'note';
  q('undoImport').hidden=!undoSettings;
  q('retrySave').hidden=!failedCfg;
  q('settingsJsonBox').readOnly=importBusy;
  for(const key of ['exportSettings','importSettings','copyAppearance','copySettings','pasteClipboard','applyJsonBtn','saveDefaultPreset','clearDefaultPreset','undoImport']){
    q(key).disabled=importBusy||!!copyBusy&&copyBusy!==key;
  }
  q('jsonPanel').hidden=!jsonBoxOpen;q('toggleJsonBox').setAttribute('aria-expanded',String(jsonBoxOpen));
  if(document.activeElement!==q('settingsJsonBox')&&q('settingsJsonBox').value!==jsonDraft)q('settingsJsonBox').value=jsonDraft;
  syncJsonSummary();
  const presetTheme=defaultPreset?(t[defaultPreset.theme]||defaultPreset.theme):'';
  const presetMetric=defaultPreset?.metric==='used'?` · ${t.metricUsed}`:'';
  q('defaultPresetStatus').textContent=defaultPreset?`${t.personalDefault} · ${defaultPreset.diameter} px · ${presetTheme}${presetMetric}`:t.defaultEmpty;
  q('applyDefaultPreset').disabled=!defaultPreset||importBusy||!!copyBusy;q('clearDefaultPreset').hidden=!defaultPreset;
  q('pin').hidden=isPinned;q('error').textContent=errorCode?t[errorCode]:errorMessage;
  q('modeHint').hidden=!cfg.hidden;
  if(pendingScroll){
    const {view:target,top,focus}=pendingScroll;pendingScroll=null;
    q(target==='settings'?'prefsHolder':'overview').scrollTop=top;
    if(focus)q(focus)?.focus?.({preventScroll:true});
  }
}
function enqueue(desired,current){
  const write=async()=>{
    if(current!==revision)return false;
    saving++;
    try{await chrome.storage.local.set({limitLiveSettings:desired});savedCfg=desired;if(current===revision){failedCfg=null;setError();saveState='saved';}return current===revision;}
    catch{if(current===revision){failedCfg=desired;cfg=savedCfg;setError('','notSaved');saveState='error';}return false;}
    finally{saving--;render();}
  };
  writes=writes.then(write,write);return writes;
}
function flush(){if(saveTimer!==null){clearTimeout(saveTimer);saveTimer=null;return enqueue(cfg,revision);}return writes;}
function persist(patch,delay=0){
  previewDraft=null;failedCfg=null;
  if(undoSettings||backupState){undoSettings=null;backupState='';}
  cfg=C.settings({...cfg,...patch});const current=++revision;saveState='saving';render();cancelDebounce();
  if(delay){saveTimer=setTimeout(()=>{saveTimer=null;enqueue(cfg,current)},delay);return Promise.resolve();}
  return enqueue(cfg,current);
}
function numericChange(key,event){
  previewDraft=null;
  const [min,max]=C.numericLimits(key,cfg);
  const {integer,scale=1}=C.NUMERIC_SPECS[key];
  const raw=String(event.target.value),value=Number(raw);
  if(!raw.trim()||!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isSafeInteger(value))){
    event.target.setAttribute?.('aria-invalid','true');
    renderPreview();
    setError(t.invalidValue+' · '+(max===Number.MAX_SAFE_INTEGER?t.minValue+' '+min:min+'–'+max));
    return Promise.resolve(false);
  }
  event.target.setAttribute?.('aria-invalid','false');setError();
  const result=persist({[key]:value/scale});
  event.target.value=String(UI.displayNumber(key,cfg));
  return result;
}
function resetSliderParam(key,rangeId,numId,companion){
  resetGuards.add(rangeId);
  cancelDebounce();
  const defVal=C.effectiveDefault(key,cfg);
  const display=String(UI.displayNumber(key,{[key]:defVal}));
  const range=q(rangeId),num=q(numId);
  if(num){num.value=display;num.setAttribute?.('aria-invalid','false');}
  if(range)range.value=display;
  setError();
  return persist({...companion,[key]:defVal});
}
function bindSliderPair(key,rangeId,numId,resetId){
  const range=q(rangeId),num=q(numId),resetBtn=q(resetId);
  const spec=C.NUMERIC_SPECS[key],scale=spec.scale||1;
  const reset=()=>resetSliderParam(key,rangeId,numId);
  if(range){
    // A fresh gesture supersedes any reset immediately, independent of timing.
    range.onpointerdown=()=>resetGuards.delete(rangeId);
    range.onkeydown=e=>{
      const code=C.shortcutCode(e,{field:true});
      if(['Delete','Backspace'].includes(code)){e.preventDefault();return reset();}
      if(code)resetGuards.delete(rangeId);
    };
    const slide=(e,delay)=>{
      if(resetGuards.has(rangeId)){
        range.value=String(UI.displayNumber(key,cfg));return Promise.resolve(false);
      }
      const raw=Number(e.target.value),[min,max]=C.numericLimits(key,cfg);
      if(!Number.isFinite(raw)||raw<min||raw>max)return Promise.resolve(false);
      if(num){num.value=String(raw);num.setAttribute?.('aria-invalid','false');}
      setError();
      if(raw===UI.displayNumber(key,cfg))return delay?Promise.resolve(true):flush();
      return persist({[key]:raw/scale},delay);
    };
    range.oninput=e=>slide(e,120);
    range.onchange=e=>slide(e,0);
    // Mouse clicks on the track change its value before dblclick arrives.
    // Restore the sibling that those intermediate clicks could have clamped.
    let companion;
    range.onmousedown=e=>{
      if(e.detail!==1)return;
      companion=key==='diameter'?{ringWidth:cfg.ringWidth}:
        key==='warningAt'?{criticalAt:cfg.criticalAt}:undefined;
    };
    range.ondblclick=()=>{
      const prior=companion;companion=undefined;
      return resetSliderParam(key,rangeId,numId,prior);
    };
  }
  if(num){
    // Expand the rail while typing or pasting. Never write unfinished values
    // (especially coupled warning/critical thresholds) to the settings object.
    const preview=()=>{
      const n=Number(num.value),[min,max]=C.numericLimits(key,cfg);
      if(num.value===''||!Number.isFinite(n)||n<min||n>max||spec.integer&&!Number.isSafeInteger(n)){
        previewDraft=null;renderPreview();return;
      }
      previewDraft={[key]:n/scale};
      renderPreview();
      num.setAttribute?.('aria-invalid','false');
      UI.setRail(range,key,n,cfg);
      if(rangeId==='diameter'){
        q('diameterMin').textContent=range.min;
        q('diameterMax').textContent=range.max+' px';
      }
    };
    num.oninput=preview;
    num.onchange=e=>{
      // Autofill and assistive technology may commit without a preceding
      // input event. Sync the rail to the current field before validating.
      preview();
      return numericChange(key,e);
    };
    num.onkeydown=e=>{
      const code=C.shortcutCode(e,{field:true});
      if(code==='Enter'){e.preventDefault();return numericChange(key,e);}
      if(code==='Escape'){
        const wasInvalid=num.getAttribute?.('aria-invalid')==='true';
        const expected=String(UI.displayNumber(key,cfg));
        if(num.value===expected&&!wasInvalid&&previewDraft===null)return;
        e.preventDefault();e.stopPropagation?.();
        previewDraft=null;renderPreview();num.value=expected;
        num.setAttribute?.('aria-invalid','false');
        if(wasInvalid&&!errorCode)setError();
        UI.setControls(document,cfg,q);
      }
    };
    num.addEventListener?.('wheel',e=>{if(document.activeElement===num)e.preventDefault();},{passive:false});
  }
  if(resetBtn)resetBtn.onclick=reset;
}
function navigationKey(e,horizontal=false){
  const code=C.shortcutCode(e);
  if(['Home','End','ArrowLeft','ArrowRight'].includes(code)||
     !horizontal&&['ArrowUp','ArrowDown'].includes(code)){
    e.preventDefault();return code;
  }
}
function nextOption(values,value,code){
  if(code==='Home')return values[0];
  if(code==='End')return values.at(-1);
  const step=code==='ArrowRight'||code==='ArrowDown'?1:-1;
  return values[(values.indexOf(value)+step+values.length)%values.length];
}
function bindRadioGroup(key,values,onPick){
  for(const val of values){
    const btn=q(`${key}_${val}`);if(!btn)continue;
    btn.onclick=()=>onPick(val);
    btn.onkeydown=e=>{
      const code=navigationKey(e);if(!code)return;
      const targetVal=nextOption(values,val,code),res=onPick(targetVal);
      const focusTarget=()=>q(`${key}_${targetVal}`)?.focus({preventScroll:true});
      if(res?.then)res.then(focusTarget);else focusTarget();
    };
  }
}
function confirmCopy(id){
  clearTimeout(copyFeedbackTimer);copiedAction=id;
  if(id==='copyStatus')q('copyAnnouncement').textContent=t.statusCopied;
  copyFeedbackTimer=setTimeout(()=>{
    copiedAction='';q('copyAnnouncement').textContent='';render();
  },1800);
}
function manualCopy(text){
  const box=q('manualCopyText');
  box.value=text;q('manualCopy').showModal();box.focus();box.select();
}
async function copySnapshot(kind){
  if(copyBusy||importBusy)return false;
  const source=failedCfg||cfg,at=revision;
  copyBusy=kind==='appearance'?'copyAppearance':'copySettings';
  copiedAction='';backupState='';render();
  try{
    await flush();
    if(closed||at!==revision)return false;
    const payload=kind==='appearance'?C.exportAppearance(source,version,saveState):C.exportSettings(source,version);
    const text=JSON.stringify(payload,null,2)+'\n';
    let copied=false;
    try{await navigator.clipboard.writeText(text);copied=true;}catch{}
    if(closed||at!==revision)return false;
    if(copied){
      if(!jsonBoxOpen&&!jsonEdited)jsonDraft=text;
      backupState=kind==='appearance'?'copiedAppearance':'copiedSettings';
      confirmCopy(copyBusy);
    }else if(jsonEdited)manualCopy(text);
    else{
      jsonDraft=text;jsonBoxOpen=true;backupState='copyFallback';
    }
    if(!failedCfg)setError();
    render();
    if(!copied&&!jsonEdited){q('settingsJsonBox')?.focus?.();q('settingsJsonBox')?.select?.();}
    return copied;
  }catch{setError('','transferError');return false;}
  finally{copyBusy='';if(!closed)render();}
}
// All import sources share validation, scope and a single acknowledged undo.
// Never let a delayed file or clipboard read replace an intervening edit.
async function applySnapshot(read,source='json'){
  if(importBusy||copyBusy)return false;
  const at=revision;
  importBusy=true;backupState='';render();
  try{
    const text=await read();
    if(closed)return false;
    if(at!==revision){setError('','transferChanged');return false;}
    if(source==='clipboard'&&(!text||!text.trim())){
      jsonBoxOpen=true;backupState='clipboardFallback';setError();render();
      q('settingsJsonBox')?.focus?.();q('settingsJsonBox')?.select?.();return false;
    }
    const parsed=C.importSnapshot(text,cfg),previous=cfg;
    if(await persist(parsed.settings)){
      undoSettings=previous;backupState='imported';
      if(source==='json')jsonDraft=text;
      setError();return true;
    }
    return false;
  }catch{
    setError('','importInvalid');return false;
  }finally{importBusy=false;if(!closed)render();}
}
function applyJsonText(text){return applySnapshot(()=>text);}
function pasteFromClipboard(){
  return applySnapshot(async()=>{
    try{return await navigator.clipboard.readText();}catch{return '';}
  },'clipboard');
}
async function saveAsDefaultPreset(){
  try{
    await flush();
    const snap=C.exportSettings(cfg,version);
    await chrome.storage.local.set({limitLiveDefaultPreset:snap});
    defaultPreset=C.settings(snap.settings);backupState='defaultSaved';setError();render();return true;
  }catch{setError('','notSaved');render();return false;}
}
async function applySavedDefaultPreset(){
  if(!defaultPreset)return false;
  const previous=cfg;
  if(await persist(defaultPreset)){undoSettings=previous;backupState='defaultApplied';render();return true;}
  return false;
}
async function clearSavedDefaultPreset(){
  try{
    await chrome.storage.local.remove?.('limitLiveDefaultPreset');
    if(!chrome.storage.local.remove)await chrome.storage.local.set({limitLiveDefaultPreset:null});
    defaultPreset=null;backupState='defaultCleared';setError();render();return true;
  }catch{setError('','notSaved');render();return false;}
}
async function exportFile(){
  let url;
  try{
    await flush();const json=JSON.stringify(C.exportSettings(cfg,version),null,2)+'\n';url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download=`ChatGPT-Limit-Live-settings${version?'-v'+version:''}.json`;document.body.appendChild(link);
    try{link.click()}finally{link.remove()}
    backupState='exported';
  }catch{setError('','transferError')}
  finally{if(url)setTimeout(()=>URL.revokeObjectURL(url),1000);render()}
}
function importFile(event){
  const file=event.target.files?.[0];event.target.value='';if(!file)return;
  return applySnapshot(()=>{
    if(file.size>65536)throw new Error('File too large');
    return file.text();
  },'file');
}
async function triggerRefresh(){
  if(refreshBusy||selectedTabId==null)return false;
  if(Date.now()-lastManualRefreshAt<5000){setError('','refreshCooldown');render();return false;}
  lastManualRefreshAt=Date.now();refreshBusy=true;setError();render();
  try{await chrome.tabs.sendMessage?.(selectedTabId,{type:'limit-live-refresh'});await new Promise(r=>setTimeout(r,350));await refresh();return true;}
  catch{setError('','update');return false;}
  finally{refreshBusy=false;render();}
}
async function copyStatus(){
  if(closed||copyBusy||importBusy)return false;
  const text=UI.formatStatusSummary(state,cfg);if(!text)return false;
  copyBusy='copyStatus';copiedAction='';render();
  try{
    await navigator.clipboard.writeText(text);
    if(closed)return false;
    confirmCopy('copyStatus');setError();return true;
  }catch{
    if(!closed)manualCopy(text);
    return false;
  }finally{copyBusy='';render();}
}
function syncOpenBusy(){
  const container=q('profiles');
  if(!container?.querySelectorAll)return;
  for(const btn of container.querySelectorAll('[data-open-target]')){
    const isTarget=openBusy&&btn.getAttribute('data-open-target')===openBusyTarget;
    btn.disabled=openBusy;
    if(isTarget)btn.setAttribute('aria-busy','true');
    else btn.removeAttribute('aria-busy');
  }
}
async function openProfileWindow(target){
  if(closed||privateTab||openBusy||!['work','personal'].includes(target))return false;
  openBusy=true;openBusyTarget=target;syncOpenBusy();
  try{
    const res=await chrome.runtime.sendMessage({type:'limit-live-open-profile',target});
    if(!res||res.ok!==true)throw Error('Open failed');
    setError();
    return true;
  }catch{
    setError('','openError');if(!closed)render();return false;
  }finally{openBusy=false;openBusyTarget=null;if(!closed)syncOpenBusy();}
}
function bind(){
  q('compareProfiles').onchange=e=>refresh(e.target.checked);
  q('profiles').onclick=e=>{
    const btn=e.target?.closest?.('[data-open-target]');
    const target=btn?.getAttribute?.('data-open-target');
    if(target)openProfileWindow(target);
  };
  bindRadioGroup('profileSlot',['auto','personal','work'],val=>refresh(undefined,val));
  q('overviewTab').onclick=()=>setView('overview');q('settings').onclick=()=>setView('settings');
  for(const id of groupIds){
    const tab=q('pref_'+id);tab.onclick=()=>setSection(id);
    tab.onkeydown=e=>{
      const code=navigationKey(e,true);if(!code)return;
      const next=nextOption(groupIds,id,code);setSection(next);q('pref_'+next).focus();
    };
  }
  const tabs=['overviewTab','settings'];
  for(const id of tabs)q(id).onkeydown=e=>{
    const code=navigationKey(e,true);if(!code)return;
    const next=nextOption(tabs,id,code);setView(next==='settings'?'settings':'overview');q(next).focus();
  };
  const modes=['Panel','Compact','Icon'];
  for(const mode of modes){
    const btn=q('mode'+mode);
    btn.onclick=()=>persist({hidden:mode==='Icon',collapsed:mode==='Compact'});
    btn.onkeydown=e=>{
      const code=navigationKey(e);if(!code)return;
      const target=nextOption(modes,mode,code);
      persist({hidden:target==='Icon',collapsed:target==='Compact'});q('mode'+target).focus({preventScroll:true});
    };
  }
  bindRadioGroup('language',UI.radioGroups.language,val=>persist({language:val}));
  bindRadioGroup('theme',UI.radioGroups.theme,val=>persist({theme:val}));
  bindRadioGroup('position',UI.radioGroups.position,val=>persist({position:val,point:null}));
  bindRadioGroup('badgeSource',UI.radioGroups.badgeSource,val=>persist({badgeSource:val}));
  bindRadioGroup('widgetLayout',UI.radioGroups.widgetLayout,val=>persist({widgetLayout:val}));
  bindRadioGroup('metric',UI.radioGroups.metric,val=>persist({metric:val}));
  bindRadioGroup('fontWeight',UI.radioGroups.fontWeight,val=>persist({fontWeight:Number(val)}));
  bindRadioGroup('decimals',UI.radioGroups.decimals,val=>persist({decimals:Number(val)}));
  bindSliderPair('diameter','diameter','diameterNumber','reset_diameter');
  bindSliderPair('diameter','diameterPrefRange','diameterPrefNumber','reset_diameterPref');
  for(const key of Object.keys(UI.numericControls))bindSliderPair(key,key+'Range',key,'reset_'+key);
  for(const key of UI.toggles)q(key).onchange=e=>persist({[key]:e.target.checked});
  colorEditor=new globalThis.LimitLiveColorEditor(document,()=>cfg,persist,flush,message=>setError(message),cancelDebounce,()=>{if(!errorCode)setError();});
  q('resetColors').onclick=()=>{setError();return persist({colorOverrides:{}});};
  q('presetDark').onclick=()=>{setError();return persist({theme:'dark',colorOverrides:{}});};
  q('presetLight').onclick=()=>{setError();return persist({theme:'light',colorOverrides:{}});};
  q('restore').onclick=()=>{cancelDebounce();setError();return persist(C.resetAppearance(cfg));};
  q('dock').onclick=()=>persist({point:null});
  q('retrySave').onclick=()=>failedCfg&&persist(failedCfg);
  q('copyAppearance').onclick=()=>copySnapshot('appearance');
  q('copySettings').onclick=()=>copySnapshot('settings');
  q('pasteClipboard').onclick=pasteFromClipboard;
  q('manualCopyLabel').textContent=t.manualCopy;q('manualCopyDone').textContent=t.done;
  const manualText=q('manualCopyText');
  q('manualCopy').onclose=()=>{manualText.value='';};
  q('toggleJsonBox').onclick=()=>{jsonBoxOpen=!jsonBoxOpen;if(jsonBoxOpen&&!jsonEdited&&!jsonDraft)jsonDraft=JSON.stringify(C.exportSettings(cfg,version),null,2)+'\n';render();if(jsonBoxOpen)q('settingsJsonBox')?.focus?.();};
  q('settingsJsonBox').oninput=e=>{jsonEdited=true;jsonDraft=e.target.value;syncJsonSummary();};
  q('settingsJsonBox').onkeydown=e=>{
    if(jsonBoxOpen&&C.shortcutCode(e,{field:true})==='Escape')dismissJson(e);
  };
  q('applyJsonBtn').onclick=()=>applyJsonText(q('settingsJsonBox').value);
  q('saveDefaultPreset').onclick=saveAsDefaultPreset;
  q('applyDefaultPreset').onclick=applySavedDefaultPreset;
  q('clearDefaultPreset').onclick=clearSavedDefaultPreset;
  q('exportSettings').onclick=exportFile;q('importSettings').onclick=()=>q('importFile').click();q('importFile').onchange=importFile;
  q('undoImport').onclick=async()=>{if(!undoSettings)return;if(await persist(undoSettings)){undoSettings=null;backupState='importUndone';render();}};
  if(q('copyStatus'))q('copyStatus').onclick=copyStatus;
  if(q('refreshNow'))q('refreshNow').onclick=triggerRefresh;
}
let isPinned=true,refreshing=false,refreshTimer=null,closed=false;
const tabsObserver=typeof ResizeObserver==='function'?new ResizeObserver(([entry])=>{
  q('prefsHolder').style.setProperty('--tabs-size',Math.ceil(entry.target.offsetHeight+6)+'px');
}):null;
const onStorageChanged=(changes,area)=>{
  if(area!=='local')return;
  if(changes.limitLiveSettings&&!saving&&saveTimer===null){
    // A deletion can be identical to the initial defaults. It still supersedes get().
    settingsChanged=true;
    const incoming=C.settings(changes.limitLiveSettings.newValue);
    if(JSON.stringify(incoming)!==JSON.stringify(cfg)){
      ++revision;undoSettings=null;backupState='';failedCfg=null;
      savedCfg=cfg=incoming;saveState='idle';render();
    }
  }
  if(changes.limitLiveDefaultPreset){
    presetChanged=true;
    try{defaultPreset=changes.limitLiveDefaultPreset.newValue?C.importSettings(JSON.stringify(changes.limitLiveDefaultPreset.newValue)):null;}catch{defaultPreset=null;}
    render();
  }
};
const onGlobalKeydown=e=>{
  const code=C.shortcutCode(e);
  if(!code||closed||!mountedLanguage)return;
  if(code==='KeyS'||code==='KeyO'){
    const settings=code==='KeyS';
    e.preventDefault();setView(settings?'settings':'overview');
    q(settings?'settings':'overviewTab')?.focus?.();return;
  }
  if(view==='overview'){
    if(code==='KeyR'&&selectedTabId!=null){e.preventDefault();triggerRefresh();}
    else if(code==='KeyC'&&state?.usage){e.preventDefault();copyStatus();}
  }else if(view==='settings'){
    if(code==='Escape'&&prefSection==='backupGroup'&&jsonBoxOpen)return dismissJson(e);
    const digit=/^(?:Digit|Numpad)([1-5])$/.exec(code)?.[1];
    if(!digit)return;
    const target=groupIds[Number(digit)-1];
    e.preventDefault();setSection(target);q('pref_'+target)?.focus?.({preventScroll:true});
  }
};
const colorScheme=globalThis.matchMedia?.('(prefers-color-scheme: dark)');
const onSchemeChange=()=>{if(cfg.theme==='system'){lastControlsCfg=null;render();}};
colorScheme?.addEventListener?.('change',onSchemeChange);
globalThis.addEventListener?.('pagehide',()=>{closed=true;clearTimeout(boundsTimer);boundsTimer=null;globalThis.removeEventListener?.('resize',onWinResize);if(clockTimer!==null&&typeof clearInterval==='function')clearInterval(clockTimer);tabsObserver?.disconnect();clearTimeout(copyFeedbackTimer);if(refreshTimer!==null&&typeof clearInterval==='function'){clearInterval(refreshTimer);refreshTimer=null;}chrome.storage.onChanged?.removeListener?.(onStorageChanged);document.removeEventListener?.('keydown',onGlobalKeydown);colorScheme?.removeEventListener?.('change',onSchemeChange);colorEditor?.destroy();flush();});
document.addEventListener?.('keydown',onGlobalKeydown);
// A manual profile action supersedes a pending overview poll. Only the newest
// request may apply its result or release the busy state.
async function refresh(enabled,slot){
  const comparing=typeof enabled==='boolean',changing=comparing||['auto','personal','work'].includes(slot);
  if(closed||comparisonBusy||refreshing&&!changing)return;
  const n=++overviewRevision;
  refreshing=true;
  if(changing){comparisonBusy=true;render();}
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(closed||n!==overviewRevision)return;
    privateTab=tab?.incognito===true;
    let data;
    if(privateTab){
      const tabState=await chrome.tabs.sendMessage(tab.id,{type:'limit-live-state'},{frameId:0});
      data={tabId:tabState?tab.id:null,remember:false,profiles:[],state:tabState};
    }else{
      const action=comparing?{type:'limit-live-compare',enabled}:
        changing?{type:'limit-live-set-slot',slot}:{type:'limit-live-overview'};
      data=await chrome.runtime.sendMessage({...action,activeTabId:tab?.id,incognito:privateTab});
    }
    if(closed||n!==overviewRevision)return;
    if(!data||data.ok===false||comparing&&!privateTab&&data.remember!==enabled)throw Error('Overview unavailable');
    selectedTabId=data.tabId??null;
    state=data.state?C.publicSnapshot(data.state):null;
    profiles=Array.isArray(data.profiles)?data.profiles:[];
    remember=data.remember!==false;
    bridge=data.bridge&&typeof data.bridge==='object'?data.bridge:{ready:false,targets:[],slot:'auto',defaultSlot:null,activeKind:null};
    if(changing)setError();
    return true;
  }catch{
    if(n!==overviewRevision||closed)return;
    if(changing&&!privateTab)setError('','profileError');
    else{state=null;selectedTabId=null;profiles=[];bridge={ready:false,targets:[],slot:'auto',defaultSlot:null,activeKind:null};if(privateTab)remember=false;}
  }finally{
    if(n===overviewRevision){
      refreshing=false;comparisonBusy=false;
      if(!closed)render();
    }
  }
}
chrome.storage.onChanged.addListener(onStorageChanged);
(async()=>{
  try{
    const savedSettings=(await chrome.storage.local.get('limitLiveSettings')).limitLiveSettings;
    if(!settingsChanged&&!revision){cfg=C.settings(savedSettings);savedCfg=cfg;}
    if(closed)return;
    const savedPreset=(await chrome.storage.local.get('limitLiveDefaultPreset')).limitLiveDefaultPreset;
    if(savedPreset&&!presetChanged){try{defaultPreset=C.importSettings(JSON.stringify(savedPreset));}catch{}}
  }catch{}
  if(closed)return;
  render();refresh();
  try{isPinned=!!(await chrome.action.getUserSettings()).isOnToolbar;if(!closed)render()}catch{}
  if(!closed){
    refreshTimer=setInterval(refresh,3000);
    clockTimer=setInterval(()=>{
      if(!closed&&view==='overview'&&UI.tickClocks(q('overview')))render();
    },1000);
  }
})();
