'use strict';
const C=globalThis.LimitLiveCore,UI=globalThis.LimitLiveUI,t=UI.t;
let cfg=C.settings(),savedCfg=cfg,state=null,selectedTabId=null,saving=0,revision=0,saveTimer=null,saveState='idle',colorEditor,writes=Promise.resolve();
let view='overview',prefSection='geometryGroup',mountedLanguage='',errorMessage='',errorCode='',backupState='',undoSettings=null,importBusy=false,pendingScroll=null,lastControlsCfg=null,lastControlsLang='';
let defaultPreset=null,jsonBoxOpen=false,jsonDraft='',refreshBusy=false,lastManualRefreshAt=0,statusCopied=false,copyFeedbackTimer=null;
const resetGuards={};
const version=chrome.runtime.getManifest?.().version||'',htmlCache=new Map(),els=new Map();
const q=id=>{let node=els.get(id);if(!node){node=document.getElementById(id);if(node)els.set(id,node);}return node;};
const groupIds=UI.settingsSections.map(row=>row[0]);
const style=document.createElement('style');style.textContent=UI.styles;document.head.appendChild(style);
function setError(message='',code=''){errorMessage=message;errorCode=code;if(mountedLanguage&&q('error'))q('error').textContent=code?t[code]:message;}
function setHTML(id,markup){if(htmlCache.get(id)===markup)return false;htmlCache.set(id,markup);q(id).innerHTML=markup;return true;}
function cancelDebounce(){if(saveTimer!==null){clearTimeout(saveTimer);saveTimer=null;}}
function mount(){
  const activeId=document.activeElement?.id||'',scroller=mountedLanguage?q(view==='settings'?'prefsHolder':'overview'):null,scrollTop=scroller?.scrollTop||0;
  colorEditor?.destroy();htmlCache.clear();els.clear();lastControlsCfg=null;lastControlsLang='';mountedLanguage=UI.language;
  q('app').innerHTML=`<header class="popup-header"><div class="brand"><span class="brand-mark">${UI.svg('logo')}</span><span class="brand-copy"><h1 class="brand-title">Limit Live</h1><small>Work / Codex${version?' · v'+UI.esc(version):''}</small></span></div><span id="plan" class="plan"></span></header><nav class="popup-tabs" role="tablist" aria-label="Limit Live"><button type="button" id="overviewTab" role="tab" aria-controls="overview">${t.overview}</button><button type="button" id="settings" role="tab" aria-controls="prefsHolder">${UI.svg('gear')}${t.settings}</button></nav><div id="error" class="popup-error" role="status"></div><section id="overview" class="popup-view" role="tabpanel" aria-labelledby="overviewTab"><div id="meters"></div><div id="resets"></div><div id="additional" class="additional"></div><section class="display-controls"><div class="control-heading">${t.widget}</div><div id="mode" class="segments mode" role="radiogroup" aria-label="${t.display}"><button type="button" role="radio" id="modePanel" aria-checked="false">${t.panel}</button><button type="button" role="radio" id="modeCompact" aria-checked="false">${t.compact}</button><button type="button" role="radio" id="modeIcon" aria-checked="false">${t.iconOnly}</button></div>${UI.sizeControl()}<p id="modeHint" class="note mode-hint" hidden>${t.modeHint}</p></section><footer class="footer"><span id="status" class="status" role="status"></span><span id="checked" class="version"></span><button type="button" id="copyStatus" class="copy-button" aria-label="${UI.esc(t.copyStatus)}" aria-keyshortcuts="c" title="${UI.esc(t.copyStatus)} · C">${UI.svg('copy')}</button><button type="button" id="refreshNow" class="refresh-button" aria-label="${UI.esc(t.refreshNow)}" aria-keyshortcuts="r" title="${UI.esc(t.refreshNow)} · R">${UI.svg('refresh')}</button><a id="open" class="open-link" href="https://chatgpt.com/" target="_blank" rel="noreferrer noopener">${t.open}${UI.svg('arrow')}</a></footer><p id="pin" class="note pin-note" hidden>${t.pin}</p></section><section id="prefsHolder" class="popup-view" role="tabpanel" aria-labelledby="settings" hidden></section>`;
  q('prefsHolder').innerHTML=UI.controls({mode:false});
  bind();pendingScroll={view,top:scrollTop};
  if(activeId&&q(activeId))q(activeId).focus?.({preventScroll:true});
}
function setView(next){view=next;if(next==='overview')colorEditor?.close(false);render();}
function setSection(id){
  if(!groupIds.includes(id))return;
  if(id!==prefSection){colorEditor?.close(false);prefSection=id;pendingScroll={view:'settings',top:0};}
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
function render(){
  UI.setLanguage(cfg.language);if(mountedLanguage!==UI.language)mount();
  document.documentElement.lang=UI.language;document.documentElement.dataset.theme=cfg.theme;
  q('overview').hidden=view!=='overview';q('prefsHolder').hidden=view!=='settings';q('prefs').hidden=view!=='settings';
  for(const [id,selected] of [['overviewTab',view==='overview'],['settings',view==='settings']]){q(id).setAttribute('aria-selected',String(selected));q(id).setAttribute('tabindex',selected?'0':'-1');}
  for(const id of groupIds){const selected=id===prefSection;q(id).hidden=!selected;q('pref_'+id).setAttribute('aria-selected',String(selected));q('pref_'+id).setAttribute('tabindex',selected?'0':'-1');}
  q('appearancePreview').hidden=view!=='settings'||!['geometryGroup','colorsGroup'].includes(prefSection);
  if(!q('appearancePreview').hidden)setHTML('appearancePreview',UI.previewHTML(state,cfg));
  const info=C.badge(state||{},Date.now(),cfg);q('plan').textContent=state?.usage?.plan||'';q('plan').hidden=!state?.usage?.plan;
  const emptyState=!state?'empty':state.status==='loading'||state.status==='switching'?'loading':['signedOut','forbidden','limited','unsupported','identity','offline'].includes(state.status)?'error':'empty';
  q('meters').setAttribute('aria-busy',String(!state?.usage&&emptyState==='loading'));
  setHTML('meters',state?.usage?UI.meters(state.usage,cfg):`<p class="empty" data-state="${emptyState}">${UI.esc(state?t[state.status]||t.loading:t.noTab)}</p>`);
  for(const [id,markup] of [['additional',state?.usage?.additional?.length?`<details><summary>${t.additional}</summary>${state.usage.additional.map(p=>`<h2>${UI.esc(p.name)}</h2>${UI.meters(p,cfg)}`).join('')}</details>`:''],['resets',state?.usage?UI.resetsHTML(state.usage.resets,info.stale):'']]){
    const box=q(id),open=box.querySelector('details')?.open;
    const focusables=box.querySelectorAll?.('a,summary,button');
    const activeIdx=focusables&&document.activeElement?Array.prototype.indexOf.call(focusables,document.activeElement):-1;
    const changed=setHTML(id,markup);
    if(changed){
      if(open){const details=box.querySelector('details');if(details)details.open=true;}
      if(activeIdx>=0){box.querySelectorAll?.('a,summary,button')?.[activeIdx]?.focus?.({preventScroll:true});}
    }
  }
  q('status').textContent=statusCopied?t.statusCopied:state?.usage?(info.stale?t.stale:t.auto):(state?t[state.status]||t.loading:t.empty);q('status').dataset.stale=statusCopied?'no':info.stale?'yes':'no';
  q('checked').textContent=state?.updatedAt?UI.shortTime(state.updatedAt):'—';
  q('checked').title=state?.updatedAt?`${t.source} · ${UI.dateTime(state.updatedAt)}`:'';
  const copyBtn=q('copyStatus');
  if(copyBtn){copyBtn.disabled=!state?.usage;copyBtn.dataset.copied=statusCopied?'yes':'no';setHTML('copyStatus',UI.svg(statusCopied?'check':'copy'));}
  const refreshBtn=q('refreshNow');
  if(refreshBtn){refreshBtn.disabled=refreshBusy||!selectedTabId;refreshBtn.dataset.busy=refreshBusy?'yes':'no';}
  if(cfg!==lastControlsCfg||UI.language!==lastControlsLang){
    lastControlsCfg=cfg;lastControlsLang=UI.language;
    UI.setControls(document,cfg,q);
    q('diameterValue').textContent=cfg.diameter+' px';
    const colors=UI.effectiveColors(cfg);q('contrastHint').textContent=((cfg.backgroundOpacity===100&&C.contrast(colors.percent,colors.background)<4.5)||C.contrast(colors.pillText,colors.pill)<4.5||C.contrast(colors.tooltipText,colors.tooltip)<4.5)?t.lowContrast:'';
  }
  q('colorSaveStatus').textContent=saveState==='saving'?t.saving:saveState==='saved'?t.saved:saveState==='error'?t.notSaved:t.autosave;q('colorSaveStatus').dataset.state=saveState;colorEditor?.update();
  q('backupStatus').textContent=backupState?t[backupState]:'';q('undoImport').hidden=!undoSettings;
  q('exportSettings').disabled=importBusy;q('importSettings').disabled=importBusy;
  q('jsonPanel').hidden=!jsonBoxOpen;q('toggleJsonBox').setAttribute('aria-expanded',String(jsonBoxOpen));
  if(document.activeElement!==q('settingsJsonBox')&&q('settingsJsonBox').value!==jsonDraft)q('settingsJsonBox').value=jsonDraft;
  syncJsonSummary();
  const presetTheme=defaultPreset?(t[defaultPreset.theme]||defaultPreset.theme):'';
  const presetMetric=defaultPreset?.metric==='used'?` · ${t.metricUsed}`:'';
  q('defaultPresetStatus').textContent=defaultPreset?`${t.personalDefault} · ${defaultPreset.diameter} px · ${presetTheme}${presetMetric}`:t.defaultEmpty;
  q('applyDefaultPreset').disabled=!defaultPreset||importBusy;q('clearDefaultPreset').hidden=!defaultPreset;
  q('pin').hidden=isPinned;q('error').textContent=errorCode?t[errorCode]:errorMessage;
  q('modeHint').hidden=!cfg.hidden;
  if(pendingScroll){q(pendingScroll.view==='settings'?'prefsHolder':'overview').scrollTop=pendingScroll.top;pendingScroll=null;}
}
function enqueue(desired,current){
  const write=async()=>{
    if(current!==revision)return false;
    saving++;
    try{await chrome.storage.local.set({limitLiveSettings:desired});savedCfg=desired;if(current===revision){setError();saveState='saved';}return true;}
    catch{if(current===revision){cfg=savedCfg;setError('','notSaved');saveState='error';}return false;}
    finally{saving--;render();}
  };
  writes=writes.then(write,write);return writes;
}
function flush(){if(saveTimer!==null){clearTimeout(saveTimer);saveTimer=null;return enqueue(cfg,revision);}return writes;}
function persist(patch,delay=0){
  if(undoSettings||backupState){undoSettings=null;backupState='';}
  cfg=C.settings({...cfg,...patch});const current=++revision;saveState='saving';render();cancelDebounce();
  if(delay){saveTimer=setTimeout(()=>{saveTimer=null;enqueue(cfg,current)},delay);return Promise.resolve();}
  return enqueue(cfg,current);
}
function keyLimits(key){
  if(key==='diameter')return C.NUMERIC_SPECS.diameter.limits;
  const spec=UI.numericControls[key];
  if(key==='ringWidth')return [spec.limitMin,Math.min(spec.limitMax,Math.floor(cfg.diameter/4)/2)];
  if(key==='criticalAt')return [spec.limitMin,Math.min(spec.limitMax,cfg.warningAt)];
  return [spec.limitMin,spec.limitMax];
}
function numericChange(key,event){
  const [min,max]=keyLimits(key),integer=key==='diameter'?true:C.NUMERIC_SPECS[key].integer;
  const raw=String(event.target.value),value=Number(raw);
  if(!raw.trim()||!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isInteger(value))){
    event.target.setAttribute?.('aria-invalid','true');setError(`${t.invalidValue}: ${min}–${max}`);return Promise.resolve(false);
  }
  event.target.setAttribute?.('aria-invalid','false');setError();
  const result=persist({[key]:key==='numberScale'?value/100:value});
  event.target.value=String(key==='numberScale'?Math.round(cfg.numberScale*1000)/10:cfg[key]);
  return result;
}
function resetSliderParam(key,rangeId,numId){
  resetGuards[key]=Date.now()+100;
  cancelDebounce();
  const defVal=C.effectiveDefault(key,cfg),defDisplay=key==='numberScale'?Math.round(defVal*100):defVal;
  const range=q(rangeId),num=q(numId);
  if(num){num.value=String(defDisplay);num.setAttribute?.('aria-invalid','false');}
  if(range){
    const spec=key==='diameter'?C.NUMERIC_SPECS.diameter:UI.numericControls[key];
    const railMin=key==='diameter'?spec.rail[0]:spec.min;
    const railMax=key==='diameter'?spec.rail[1]:key==='ringWidth'?Math.min(spec.max,Math.floor(cfg.diameter/4)/2):key==='criticalAt'?Math.min(spec.max,cfg.warningAt):spec.max;
    range.min=String(railMin);range.max=String(railMax);range.value=String(defDisplay);
  }
  setError();
  return persist({[key]:defVal});
}
function bindSliderPair(key,rangeId,numId,resetId){
  const range=q(rangeId),num=q(numId),resetBtn=q(resetId);
  if(range){
    range.oninput=e=>{
      if(Date.now()<(resetGuards[key]||0))return;
      const raw=Number(e.target.value);if(!Number.isFinite(raw))return;
      if(num){num.value=String(raw);num.setAttribute?.('aria-invalid','false');}
      setError();
      persist({[key]:key==='numberScale'?raw/100:raw},120);
    };
    range.onchange=e=>{
      if(Date.now()<(resetGuards[key]||0))return Promise.resolve(false);
      const raw=Number(e.target.value);if(!Number.isFinite(raw))return Promise.resolve(false);
      return persist({[key]:key==='numberScale'?raw/100:raw});
    };
    range.ondblclick=()=>resetSliderParam(key,rangeId,numId);
  }
  if(num){
    num.onchange=e=>numericChange(key,e);
    num.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();numericChange(key,e);}};
    num.addEventListener?.('wheel',()=>{if(document.activeElement===num)num.blur?.();},{passive:true});
  }
  if(resetBtn)resetBtn.onclick=()=>resetSliderParam(key,rangeId,numId);
}
function bindRadioGroup(key,values,onPick){
  for(const val of values){
    const btn=q(`${key}_${val}`);if(!btn)continue;
    btn.onclick=()=>onPick(val);
    btn.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
      e.preventDefault();
      const index=values.indexOf(val);
      const nextIndex=e.key==='Home'?0:e.key==='End'?values.length-1:(index+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+values.length)%values.length;
      const targetVal=values[nextIndex],res=onPick(targetVal);
      const focusTarget=()=>q(`${key}_${targetVal}`)?.focus({preventScroll:true});
      if(res?.then)res.then(focusTarget);else focusTarget();
    };
  }
}
async function copySnapshot(kind){
  try{
    await flush();
    const payload=kind==='appearance'?C.exportAppearance(cfg,version,saveState):C.exportSettings(cfg,version);
    const text=JSON.stringify(payload,null,2)+'\n';
    jsonDraft=text;
    if(typeof navigator.clipboard?.writeText==='function'){
      try{await navigator.clipboard.writeText(text);backupState=kind==='appearance'?'copiedAppearance':'copiedSettings';setError();render();return true;}catch{}
    }
    jsonBoxOpen=true;backupState='copyFallback';setError();render();
    q('settingsJsonBox')?.focus?.();q('settingsJsonBox')?.select?.();
    return false;
  }catch{setError('','transferError');render();return false;}
}
async function applyJsonText(text){
  if(importBusy)return false;
  importBusy=true;backupState='';render();
  try{
    const parsed=C.importSnapshot(String(text||''),cfg),previous=cfg;
    if(await persist(parsed.settings)){undoSettings=previous;backupState='imported';jsonDraft=JSON.stringify(C.exportSettings(cfg,version),null,2)+'\n';setError();return true;}
    return false;
  }catch{setError('','importInvalid');q('settingsJsonBox')?.setAttribute?.('aria-invalid','true');return false;}
  finally{importBusy=false;render();}
}
async function pasteFromClipboard(){
  try{
    if(typeof navigator.clipboard?.readText==='function'){
      const text=await navigator.clipboard.readText();
      if(text&&text.trim())return applyJsonText(text);
    }
  }catch{}
  jsonBoxOpen=true;render();q('settingsJsonBox')?.focus?.();return false;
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
async function importFile(event){
  const file=event.target.files?.[0];event.target.value='';if(!file||importBusy)return;
  importBusy=true;backupState='';render();
  try{
    if(file.size>65536)throw new Error('File too large');
    const parsed=C.importSnapshot(await file.text(),cfg),previous=cfg;
    if(await persist(parsed.settings)){undoSettings=previous;backupState='imported';setError();}
  }catch{setError('','importInvalid')}
  finally{importBusy=false;render()}
}
async function triggerRefresh(){
  if(refreshBusy||!selectedTabId)return false;
  if(Date.now()-lastManualRefreshAt<5000){setError('','refreshCooldown');render();return false;}
  lastManualRefreshAt=Date.now();refreshBusy=true;setError();render();
  try{await chrome.tabs.sendMessage?.(selectedTabId,{type:'limit-live-refresh'});await new Promise(r=>setTimeout(r,350));await refresh();return true;}
  catch{return false;}
  finally{refreshBusy=false;render();}
}
async function copyStatus(){
  const text=UI.formatStatusSummary(state,cfg);if(!text)return false;
  try{
    if(typeof navigator.clipboard?.writeText!=='function')throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(text);
    statusCopied=true;clearTimeout(copyFeedbackTimer);
    copyFeedbackTimer=setTimeout(()=>{statusCopied=false;render();},1800);
    setError();render();return true;
  }catch{setError('','transferError');render();return false;}
}
function bind(){
  q('overviewTab').onclick=()=>setView('overview');q('settings').onclick=()=>setView('settings');
  for(const id of groupIds){
    const tab=q('pref_'+id);tab.onclick=()=>setSection(id);
    tab.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const index=groupIds.indexOf(id),next=e.key==='Home'?0:e.key==='End'?groupIds.length-1:(index+(e.key==='ArrowRight'?1:-1)+groupIds.length)%groupIds.length;setSection(groupIds[next]);q('pref_'+groupIds[next]).focus();};
  }
  for(const id of ['overviewTab','settings'])q(id).onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const overview=['ArrowLeft','Home'].includes(e.key);setView(overview?'overview':'settings');q(overview?'overviewTab':'settings').focus();}};
  const modes=['Panel','Compact','Icon'];
  for(const mode of modes){
    const btn=q('mode'+mode);
    btn.onclick=()=>persist({hidden:mode==='Icon',collapsed:mode==='Compact'});
    btn.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const index=modes.indexOf(mode),next=e.key==='Home'?0:e.key==='End'?modes.length-1:(index+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+modes.length)%modes.length;const target=modes[next];persist({hidden:target==='Icon',collapsed:target==='Compact'});q('mode'+target).focus({preventScroll:true});};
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
  colorEditor=new globalThis.LimitLiveColorEditor(document,()=>cfg,persist,flush,message=>setError(message),cancelDebounce);
  q('resetColors').onclick=()=>{setError();return persist({colorOverrides:{}});};
  q('presetDark').onclick=()=>{setError();return persist({theme:'dark',colorOverrides:{}});};
  q('presetLight').onclick=()=>{setError();return persist({theme:'light',colorOverrides:{}});};
  q('restore').onclick=()=>{cancelDebounce();setError();return persist(C.resetAppearance(cfg));};
  q('dock').onclick=()=>persist({point:null});
  q('copyAppearance').onclick=()=>copySnapshot('appearance');
  q('copySettings').onclick=()=>copySnapshot('settings');
  q('pasteClipboard').onclick=pasteFromClipboard;
  q('toggleJsonBox').onclick=()=>{jsonBoxOpen=!jsonBoxOpen;if(jsonBoxOpen&&!jsonDraft)jsonDraft=JSON.stringify(C.exportSettings(cfg,version),null,2)+'\n';render();if(jsonBoxOpen)q('settingsJsonBox')?.focus?.();};
  q('settingsJsonBox').oninput=e=>{jsonDraft=e.target.value;syncJsonSummary();};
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
const onStorageChanged=(changes,area)=>{
  if(area!=='local')return;
  if(changes.limitLiveSettings&&!saving&&saveTimer===null){cfg=C.settings(changes.limitLiveSettings.newValue);savedCfg=cfg;render();}
  if(changes.limitLiveDefaultPreset){
    try{defaultPreset=changes.limitLiveDefaultPreset.newValue?C.importSettings(JSON.stringify(changes.limitLiveDefaultPreset.newValue)):null;}catch{defaultPreset=null;}
    render();
  }
};
const onGlobalKeydown=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const tag=e.target?.tagName?.toLowerCase?.();
  if(['input','textarea','select'].includes(tag)||e.target?.isContentEditable)return;
  const code=e.code||'';
  if(view==='overview'){
    if(code==='KeyR'||e.key==='r'||e.key==='R'){e.preventDefault();triggerRefresh();}
    else if(code==='KeyC'||e.key==='c'||e.key==='C'){e.preventDefault();copyStatus();}
  }else if(view==='settings'){
    const digit=/^Digit([1-5])$/.exec(code)?.[1]||(/^[1-5]$/.test(e.key)?e.key:'');
    if(digit){
      const target=groupIds[Number(digit)-1];
      if(target){e.preventDefault();setSection(target);q('pref_'+target)?.focus?.({preventScroll:true});}
    }
  }
};
const colorScheme=globalThis.matchMedia?.('(prefers-color-scheme: dark)');
const onSchemeChange=()=>{if(cfg.theme==='system')render();};
colorScheme?.addEventListener?.('change',onSchemeChange);
globalThis.addEventListener?.('pagehide',()=>{closed=true;clearTimeout(copyFeedbackTimer);if(refreshTimer!==null&&typeof clearInterval==='function'){clearInterval(refreshTimer);refreshTimer=null;}chrome.storage.onChanged?.removeListener?.(onStorageChanged);document.removeEventListener?.('keydown',onGlobalKeydown);colorScheme?.removeEventListener?.('change',onSchemeChange);colorEditor?.destroy();flush();});
document.addEventListener?.('keydown',onGlobalKeydown);
async function refresh(){if(closed||refreshing)return;refreshing=true;try{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});const data=await chrome.runtime.sendMessage({type:'limit-live-overview',activeTabId:tab?.id});selectedTabId=data?.tabId??null;state=data?.state||null;if(!closed)render();}catch{state=null;if(!closed)render();}finally{refreshing=false;}}
chrome.storage.onChanged.addListener(onStorageChanged);
(async()=>{
  try{
    const savedSettings=(await chrome.storage.local.get('limitLiveSettings')).limitLiveSettings;
    cfg=C.settings(savedSettings);savedCfg=cfg;
    const savedPreset=(await chrome.storage.local.get('limitLiveDefaultPreset')).limitLiveDefaultPreset;
    if(savedPreset){try{defaultPreset=C.importSettings(JSON.stringify(savedPreset));}catch{}}
  }catch{}
  if(closed)return;
  render();refresh();
  try{isPinned=!!(await chrome.action.getUserSettings()).isOnToolbar;if(!closed)render()}catch{}
  if(!closed)refreshTimer=setInterval(refresh,3000);
})();
