'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {popup,MANIFEST_VERSION}=require('./popup-fixture.cjs');

async function settings(initial,options){
  const r=popup(false,initial,undefined,options);
  await r.settle();
  const el=id=>r.elements.get(id);
  el('settings').onclick();
  return {...r,el,C:r.ctx.LimitLiveCore};
}
function pending(){
  let resolve;
  const promise=new Promise(done=>{resolve=done;});
  return {promise,resolve};
}
test('popup startup keeps the newer storage change if the initial read resolves last',async()=>{
  const r=popup(false,{language:'en',theme:'light'});
  await r.ctx.chrome.storage.local.set({limitLiveSettings:{language:'ru',theme:'dark'}});
  await r.settle();
  assert.equal(r.document.documentElement.lang,'ru');
  assert.equal(r.document.documentElement.dataset.theme,'dark');
  r.events.pagehide();
});
test('a reset to defaults or preset deletion during popup startup also wins over the stale read',async()=>{
  const r=popup(false,{language:'ru',theme:'light'}),{local}=r.ctx.chrome.storage;
  const oldPreset=r.ctx.LimitLiveCore.exportSettings({diameter:96});
  const pendingPreset=pending(),reading=pending();
  local.get=async()=>{reading.resolve();return pendingPreset.promise;};
  await local.remove('limitLiveSettings');
  await reading.promise;
  await local.remove('limitLiveDefaultPreset');
  pendingPreset.resolve({limitLiveDefaultPreset:oldPreset});
  await r.settle();
  assert.equal(r.document.documentElement.lang,'en');
  assert.equal(r.elements.get('applyDefaultPreset').disabled,true);
  r.events.pagehide();
});
test('all three copy actions confirm only after success, preserve labels and clear feedback on teardown',async()=>{
  const {el,events,ctx,getClipboard}=await settings({appearanceVersion:6,backgroundOpacity:0,roundCaps:false});
  const footer=el('status').textContent;
  for(const id of ['copyStatus','copyAppearance','copySettings']){
    const btn=el(id);
    assert.equal(await btn.onclick(),true);
    assert.equal(btn.dataset.copied,'yes');
    assert.match(btn.innerHTML,/pathLength="1"/);
    if(id!=='copyStatus'){
      assert.ok(btn.innerHTML.includes(ctx.LimitLiveUI.t[id]));
      const snap=JSON.parse(getClipboard());
      assert.equal((snap.settings||snap.appearance).backgroundOpacity,0);
      assert.equal((snap.settings||snap.appearance).roundCaps,false);
      assert.doesNotMatch(getClipboard(),/profileKey|usage|account|workspace|business|limitLiveCache/);
    }
    assert.equal(el('status').textContent,footer);
  }
  assert.equal(el('copyAppearance').dataset.copied,'no');
  events.pagehide();
});
test('denied clipboard selects status or backup manually without erasing a draft, including an empty one',async()=>{
  const {el,ctx,document}=await settings(undefined,{clipboardFails:true});
  const modal=el('manualCopy'),text=el('manualCopyText');
  modal.showModal=()=>{modal.open=true;};
  modal.close=()=>{modal.open=false;modal.onclose();};
  assert.equal(await el('copyStatus').onclick(),false);
  assert.equal(modal.open,true);
  assert.equal(document.activeElement,text);
  assert.match(text.value,/73\.4% remaining/);
  assert.equal(text.selected,true);
  assert.equal(el('copyStatus').dataset.copied,'no');
  modal.close();
  assert.equal(text.value,'');
  el('pref_backupGroup').onclick();
  for(const draft of ['unfinished','']){
    el('toggleJsonBox').onclick();
    const box=el('settingsJsonBox');
    box.value=draft;box.oninput({target:box});
    box.onkeydown({key:'Escape',code:'Escape',preventDefault(){},stopPropagation(){}});
    assert.equal(el('jsonPanel').hidden,true);
    assert.equal(await el('copySettings').onclick(),false);
    assert.equal(modal.open,true);
    assert.ok(ctx.LimitLiveCore.importSettings(text.value));
    modal.close();el('toggleJsonBox').onclick();
    assert.equal(box.value,draft);
    el('toggleJsonBox').onclick();
  }
});
test('late status copy is ignored after popup close and rapid copy clicks share the in-flight write',async()=>{
  const {el,ctx,events}=await settings();
  const wait=pending();let count=0;
  ctx.navigator.clipboard.writeText=()=>{count++;return wait.promise;};
  const first=el('copyStatus').onclick(),second=el('copyStatus').onclick();
  events.pagehide();wait.resolve();
  assert.deepEqual(await Promise.all([first,second]),[false,false]);
  assert.equal(count,1);
  assert.equal(el('copyStatus').dataset.copied,'no');
});
test('slot updates supersede stale polls and do not stop subsequent refreshes',async()=>{
  const {el,ctx,settle}=await settings();
  const wait=pending();
  const result=slot=>({ok:true,tabId:1,bridge:{ready:true,slot,targets:['work']},profiles:[],remember:true});
  ctx.chrome.runtime.sendMessage=msg=>msg.type==='limit-live-overview'?wait.promise:result(msg.slot);
  const stale=ctx.refresh();await settle();
  await el('profileSlot_personal').onclick();
  wait.resolve(result('work'));await stale;
  assert.equal(el('profileSlot_personal').attrs['aria-checked'],'true');
  assert.equal(el('profileSlot_auto').attrs.tabindex,'-1');
  await ctx.refresh();
  assert.equal(el('profileSlot_work').attrs['aria-checked'],'true');
});
test('aborted eyedropper cannot disable a new picker, post an obsolete error or write into a different color',async()=>{
  const {el,ctx,writes}=await settings();
  const first=pending(),second=pending();let calls=0;
  ctx.AbortController=AbortController;
  ctx.EyeDropper=class {open(){return [first,second][calls++].promise;}};
  el('color_ring').onclick();
  const pick=el('colorEyeDropper'),one=pick.onclick();
  el('color_percent').onclick();
  const two=pick.onclick();
  assert.equal(calls,2);
  first.resolve({sRGBHex:'#123456'});await one;
  assert.equal(pick.disabled,true);
  assert.equal(writes.length,0);
  second.resolve({sRGBHex:'#112233'});await two;
  assert.equal(pick.disabled,false);
  assert.equal(writes[0].limitLiveSettings.colorOverrides.percent,'#112233');
});
test('late slider events after RGB reset restore the focused rail as well as the saved color',async()=>{
  const {el,saved}=await settings({colorOverrides:{ring:'#000102'}});
  el('color_ring').onclick();
  const range=el('colorR');range.focus();
  await range.onkeydown({code:'Delete',preventDefault(){}});
  range.value='5';range.oninput({target:range});
  assert.equal(range.value,'237');
  assert.equal(saved.limitLiveSettings.colorOverrides.ring,'#ed0102');
});
test('physical popup shortcuts ignore 229, shadow editors and modal dialogs, including local keys',async()=>{
  const {el,document,writes,ctx,settle,tabMessages}=await settings({appearanceVersion:6,diameter:80});
  const preventDefault=()=>assert.fail('protected key was captured');
  const guarded=[{isComposing:true},{keyCode:229},{repeat:true},{altKey:true},{defaultPrevented:true}];
  for(const extra of [...guarded,{composedPath:()=>[{tagName:'TEXTAREA'}]}]){
    document.keydown({code:'KeyO',key:'щ',preventDefault,...extra});
  }
  document.querySelector=()=>({open:true});
  document.keydown({code:'Digit3',key:'3',preventDefault});
  document.querySelector=()=>null;
  el('color_ring').onclick();
  for(const extra of guarded){
    document.keydown({code:'Escape',key:'Escape',preventDefault,stopPropagation(){},...extra});
    for(const id of ['diameterPrefRange','colorG']){
      el(id).onkeydown({code:'Delete',key:'Delete',preventDefault,...extra});
    }
    for(const id of ['diameterPrefNumber','hex_ring','colorRNumber']){
      el(id).onkeydown({code:'Enter',key:'Enter',target:el(id),preventDefault,...extra});
    }
    for(const id of ['settings','pref_colorsGroup','modeCompact','theme_dark']){
      el(id).onkeydown({code:'ArrowRight',key:'ArrowRight',preventDefault,...extra});
    }
  }
  assert.equal(el('colorEditor').hidden,false);
  assert.equal(writes.length,0);
  document.keydown({code:'Escape',key:'э',preventDefault(){},stopPropagation(){}});
  assert.equal(el('colorEditor').hidden,true);
  await el('diameterPrefRange').onkeydown({code:'Delete',key:'ю',preventDefault(){}});
  assert.equal(el('diameterPrefNumber').value,'50');
  for(let n=1;n<=5;n++){
    document.keydown({code:'Digit'+n,key:'ъ',preventDefault(){}});
    assert.equal(el(ctx.LimitLiveUI.settingsSections[n-1][0]).hidden,false);
  }
  document.keydown({code:'KeyO',key:'щ',preventDefault(){}});
  document.keydown({code:'KeyR',key:'к',preventDefault(){}});
  await settle();
  assert.equal(tabMessages[0].msg.type,'limit-live-refresh');
});

test('Escape closes the visible JSON panel from a button without discarding the draft or skipping a layer',async()=>{
  const {el,document}=await settings();
  el('pref_backupGroup').onclick();el('toggleJsonBox').onclick();
  const box=el('settingsJsonBox');
  box.value='unfinished';box.oninput({target:box});
  el('applyJsonBtn').focus();
  const key={code:'Escape',target:document.activeElement,preventDefault(){},stopPropagation(){}};
  document.keydown({...key,repeat:true});
  assert.equal(el('jsonPanel').hidden,false);
  document.keydown(key);
  assert.equal(el('jsonPanel').hidden,true);
  assert.equal(document.activeElement,el('toggleJsonBox'));
  el('toggleJsonBox').onclick();
  assert.equal(box.value,'unfinished');
  el('pref_colorsGroup').onclick();el('color_ring').onclick();
  document.keydown(key);
  assert.equal(el('colorEditor').hidden,true);
  el('pref_backupGroup').onclick();
  assert.equal(el('jsonPanel').hidden,false);
});
test('exact edits preview locally and Escape restores the original rail and preview',async()=>{
  const {el,saved}=await settings({diameter:76,ringWidth:8});
  const field=el('diameterPrefNumber'),preview=el('appearancePreview');
  field.value='29';field.oninput();
  assert.match(preview.innerHTML,/29 px/);
  assert.match(preview.innerHTML,/unsaved/);
  assert.equal(saved.limitLiveSettings.diameter,76);
  field.value='';field.oninput();
  assert.match(preview.innerHTML,/76 px/);
  field.value='425';field.oninput();
  assert.equal(el('diameterPrefRange').max,'425');
  field.onkeydown({key:'Escape',preventDefault(){}});
  assert.equal(field.value,'76');
  assert.equal(el('diameterPrefRange').max,'150');
  assert.equal(saved.limitLiveSettings.ringWidth,8);
  assert.doesNotMatch(preview.innerHTML,/unsaved/);
});
test('tooltip preview honors RU, exact values, extreme widths, zero delay and disabled state',async()=>{
  const {el,saved}=await settings({language:'ru',appearanceVersion:6,tooltipDelay:0});
  el('pref_tooltipGroup').onclick();
  const preview=el('appearancePreview'),input=el('tooltipWidth');
  assert.equal(preview.hidden,false);
  assert.match(preview.innerHTML,/0 мс/);
  input.value='1920';input.oninput();
  assert.match(preview.innerHTML,/1920 px/);
  assert.match(preview.innerHTML,/width:420px/);
  await input.onchange({target:input});
  assert.equal(saved.limitLiveSettings.tooltipWidth,1920);
  await el('tooltip').onchange({target:{checked:false}});
  assert.match(preview.innerHTML,/выключены/);
  assert.doesNotMatch(preview.innerHTML,/preview-tooltip/);
});
test('physical view keys work on RU and EN layouts, and never capture editable or modified events',async()=>{
  const {el,document}=await settings();
  const event=(code,key,extra={})=>{
    let prevented=false;
    document.keydown({key,code,target:{tagName:'BODY'},preventDefault(){prevented=true;},...extra});
    return prevented;
  };
  assert.equal(event('KeyO','щ'),true);
  assert.equal(el('overview').hidden,false);
  for(const extra of [{altKey:true},{isComposing:true},{repeat:true},{target:{tagName:'textarea'}},{target:{isContentEditable:true}}])
    assert.equal(event('KeyS','ы',extra),false);
  assert.equal(event('KeyQ','s'),false);
  assert.equal(el('overview').hidden,false);
  assert.equal(event('KeyS','ы'),true);
  assert.equal(el('prefsHolder').hidden,false);
  assert.equal(document.activeElement,el('settings'));
  assert.equal(event('Numpad5','х'),true);
  assert.equal(el('backupGroup').hidden,false);
  assert.equal(event('Unidentified','щ'),true);
  assert.equal(event('KeyS','s'),true);
  assert.equal(el('backupGroup').hidden,false);
});
test('appearance copy flushes the latest slider edit, preserves 0/false and excludes account data',async()=>{
  const {el,getClipboard,saved}=await settings({language:'ru',interval:120,appearanceVersion:6,tooltip:false,token:'sensitive'});
  el('backgroundOpacityRange').oninput({target:{value:'0'}});
  await el('copyAppearance').onclick();
  const payload=JSON.parse(getClipboard());
  assert.equal(payload.appearance.tooltip,false);
  assert.equal(payload.appearance.backgroundOpacity,0);
  assert.equal(payload.units.backgroundOpacity,'%');
  assert.equal(payload.extensionVersion,MANIFEST_VERSION);
  assert.equal(payload.saveState,'saved');
  assert.equal(saved.limitLiveSettings.backgroundOpacity,0);
  assert.doesNotMatch(getClipboard(),/interval|language|token|sensitive|business|account|usage|point|profiles/);
});
test('clipboard appearance import preserves local monitoring, keeps undo and rejects invalid data',async()=>{
  const {el,saved,C,setClipboard}=await settings({language:'ru',interval:90,badgeSource:'lowest',point:{x:0,y:1}});
  setClipboard(JSON.stringify(C.exportAppearance(C.settings({language:'en',diameter:62,warningAt:0,criticalAt:0}))));
  assert.equal(await el('pasteClipboard').onclick(),true);
  assert.equal(saved.limitLiveSettings.language,'ru');
  assert.equal(saved.limitLiveSettings.interval,90);
  assert.equal(saved.limitLiveSettings.badgeSource,'lowest');
  assert.equal(saved.limitLiveSettings.point.x,0);
  assert.equal(saved.limitLiveSettings.warningAt,0);
  assert.equal(saved.limitLiveSettings.diameter,62);
  setClipboard('{bad');
  assert.equal(await el('pasteClipboard').onclick(),false);
  assert.equal(saved.limitLiveSettings.diameter,62);
  await el('undoImport').onclick();
  assert.equal(saved.limitLiveSettings.diameter,50);
});
test('unavailable clipboard opens a focused manual paste field with guidance and retains drafts',async()=>{
  const {el,document,writes}=await settings(undefined,{clipboardFails:true});
  el('pref_backupGroup').onclick();
  const field=el('settingsJsonBox');
  field.value='unfinished';field.oninput({target:field});
  assert.equal(await el('pasteClipboard').onclick(),false);
  assert.equal(document.activeElement,field);
  assert.equal(field.value,'unfinished');
  assert.match(el('backupStatus').textContent,/Paste JSON/);
  assert.equal(el('jsonPanel').hidden,false);
  assert.equal(field.readOnly,false);
  assert.equal(writes.length,0);
});
for(const source of ['file','clipboard']){
  test('late '+source+' cannot replace an intervening edit or report a stale success',async()=>{
    const {el,ctx,saved,C}=await settings();
    const read=pending();
    ctx.navigator.clipboard.readText=()=>read.promise;
    const importing=source==='file'
      ?el('importFile').onchange({target:{files:[{size:1024,text:()=>read.promise}]}})
      :el('pasteClipboard').onclick();
    assert.equal(el('pasteClipboard').disabled,true);
    await el('theme_light').onclick();
    read.resolve(JSON.stringify(C.exportSettings({diameter:99})));
    assert.equal(await importing,false);
    assert.equal(saved.limitLiveSettings.theme,'light');
    assert.equal(saved.limitLiveSettings.diameter,50);
    assert.equal(el('undoImport').hidden,true);
    assert.equal(el('pasteClipboard').disabled,false);
    assert.match(el('error').textContent,/changed/);
  });
}
test('a failed save can be retried without losing the previous acknowledged settings',async()=>{
  const {el,ctx,saved}=await settings({appearanceVersion:6,diameter:64,interval:75});
  const store=ctx.chrome.storage.local,write=store.set;
  store.set=async()=>{throw Error('offline');};
  await el('diameterPrefRange').onchange({target:{value:'112'}});
  assert.equal(saved.limitLiveSettings.diameter,64);
  assert.equal(el('retrySave').hidden,false);
  assert.match(el('colorSaveStatus').textContent,/Could not save/);
  store.set=write;
  await el('retrySave').onclick();
  assert.equal(saved.limitLiveSettings.diameter,112);
  assert.equal(saved.limitLiveSettings.interval,75);
  assert.equal(el('retrySave').hidden,true);
  assert.match(el('colorSaveStatus').textContent,/Saved/);
});
test('a late import acknowledgement never re-enables undo after a newer manual change',async()=>{
  const {el,C,ctx,saved}=await settings();
  const wait=pending(),store=ctx.chrome.storage.local,write=store.set;
  store.set=async obj=>{await wait.promise;return write(obj);};
  const applying=ctx.applyJsonText(JSON.stringify(C.exportSettings({diameter:109})));
  await new Promise(resolve=>setImmediate(resolve));
  const later=el('diameterPrefNumber').onchange({target:{value:'119'}});
  wait.resolve();
  await Promise.all([applying,later]);
  assert.equal(saved.limitLiveSettings.diameter,119);
  assert.equal(el('undoImport').hidden,true);
  assert.equal(el('backupStatus').textContent,'');
});
