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
