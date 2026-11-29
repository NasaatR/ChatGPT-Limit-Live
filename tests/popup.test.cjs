const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');
function popup(fail=false,initial,overviewState,{clipboardFails=false}={}){
 const elements=new Map(),saved=initial?{limitLiveSettings:initial}:{},writes=[],downloads=[],blobs=new Map(),events={},tabMessages=[];let changed,clipboardText='';
 const el=id=>{if(!elements.has(id))elements.set(id,{id,innerHTML:'',textContent:'',dataset:{},style:{setProperty(k,v){this[k]=v}},after(node){this.next=node},focus(){document.activeElement=this},select(){this.selected=true},scrollIntoView(){},click(){downloads.push({href:this.href,download:this.download})},remove(){},attrs:{},value:'',hidden:id==='prefs',disabled:false,min:'',max:'',setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},querySelector:()=>null});return elements.get(id)};
 const docListeners={};
 const document={activeElement:null,documentElement:{dataset:{},lang:''},head:{appendChild(){}},body:{appendChild(){}},createElement:tag=>el(tag==='a'?'download-link':'style'),getElementById:el,addEventListener(k,f){(docListeners[k]??=new Set()).add(f);this[k]=e=>{for(const fn of [...docListeners[k]])fn(e);};},removeEventListener(k,f){docListeners[k]?.delete(f);}};
 const defaultState={status:'current',updatedAt:Date.now(),usage:{plan:'business',windows:[{kind:'weekly',remaining:73.4,used:26.6,seconds:604800,resetAt:Date.now()+3.5*86400000}],additional:[]}};
 const clipboard={writeText:async text=>{if(clipboardFails)throw Error('blocked');clipboardText=text;},readText:async()=>{if(clipboardFails)throw Error('blocked');return clipboardText;}};
 const ctx=vm.createContext({Date,Intl,Blob,URL:{createObjectURL:blob=>{const url='blob:test-'+blobs.size;blobs.set(url,blob);return url},revokeObjectURL(){}},navigator:{language:'ru',clipboard},document,setTimeout,clearTimeout,setInterval(){},addEventListener:(k,f)=>events[k]=f,chrome:{i18n:{getUILanguage:()=> 'ru'},runtime:{getManifest:()=>({version:'1.9.3'}),sendMessage:async()=>({tabId:1,state:overviewState===undefined?defaultState:overviewState})},tabs:{query:async()=>[{id:1}],sendMessage:async(tabId,msg)=>{tabMessages.push({tabId,msg});return {ok:true}}},action:{getUserSettings:async()=>({isOnToolbar:true})},storage:{local:{get:async key=>({[key]:saved[key]}),set:async values=>{writes.push(values);if(fail)throw Error('denied');for(const k of Object.keys(values)){const oldValue=saved[k];saved[k]=values[k];changed?.({[k]:{oldValue,newValue:values[k]}},'local')}},remove:async key=>{const oldValue=saved[key];delete saved[key];changed?.({[key]:{oldValue,newValue:undefined}},'local')}},onChanged:{addListener:f=>changed=f}}}});
 for(const file of ['core.js','ui.js','color-editor.js','popup.js'])vm.runInContext(fs.readFileSync(__dirname+'/../extension/'+file,'utf8'),ctx);
 const settle=async()=>{for(let i=0;i<8;i++)await new Promise(r=>setImmediate(r))};return {elements,saved,settle,writes,document,ctx,downloads,blobs,events,tabMessages,getClipboard:()=>clipboardText,setClipboard:v=>{clipboardText=v}};
}
test('popup displays real snapshot and exposes one set of mode controls',async()=>{const r=popup();await r.settle();assert.match(r.elements.get('meters').innerHTML,/73\.4%/);assert.doesNotMatch(r.elements.get('prefsHolder').innerHTML,/id="modePanel"/);assert.equal(r.elements.get('pin').hidden,true)});
test('popup switches from icon-only back to the full panel',async()=>{const r=popup();await r.settle();await r.elements.get('modeIcon').onclick();assert.equal(r.saved.limitLiveSettings.hidden,true);assert.equal(r.elements.get('modeIcon').attrs['aria-checked'],'true');await r.elements.get('modePanel').onclick();assert.equal(r.saved.limitLiveSettings.hidden,false);assert.equal(r.saved.limitLiveSettings.collapsed,false)});
test('popup settings disclose inline and preserve interval on style reset',async()=>{const r=popup();await r.settle();r.elements.get('settings').onclick();assert.equal(r.elements.get('prefs').hidden,false);await r.elements.get('interval').onchange({target:{value:'60'}});await r.elements.get('restore').onclick();assert.equal(r.saved.limitLiveSettings.interval,60)});
test('popup reports rejected settings writes without claiming hidden mode was saved',async()=>{const r=popup(true);await r.settle();await r.elements.get('modeIcon').onclick();assert.match(r.elements.get('error').textContent,/Could not save/);assert.equal(r.elements.get('modeIcon').attrs['aria-checked'],'false')});
test('circle size control is available outside collapsed preferences',async()=>{const r=popup();await r.settle();assert.match(r.elements.get('app').innerHTML,/id="diameter"/);assert.match(r.elements.get('prefsHolder').innerHTML,/id="prefs" hidden/);await r.elements.get('diameter').onchange({target:{value:'140'}});assert.equal(r.saved.limitLiveSettings.diameter,140)});
test('rapid preference changes retain both edits',async()=>{const r=popup();await r.settle();const one=r.elements.get('theme_dark').onclick();const two=r.elements.get('modeIcon').onclick();await Promise.all([one,two]);assert.equal(r.saved.limitLiveSettings.theme,'dark');assert.equal(r.saved.limitLiveSettings.hidden,true)});

test('manual pixel input accepts values below the previous slider minimum and beyond slider rail',async()=>{
  const r=popup();await r.settle();
  await r.elements.get('diameterNumber').onchange({target:{value:'28'}});
  assert.equal(r.saved.limitLiveSettings.diameter,28);assert.equal(r.elements.get('diameter').min,'28');assert.equal(r.elements.get('diameter_ext').hidden,false);
  await r.elements.get('diameterNumber').onchange({target:{value:'210'}});
  assert.equal(r.saved.limitLiveSettings.diameter,210);assert.equal(r.elements.get('diameter').max,'210');assert.equal(r.elements.get('diameterMax').textContent,'210 px');
  await r.elements.get('reset_diameter').onclick();
  assert.equal(r.saved.limitLiveSettings.diameter,50);assert.equal(r.elements.get('diameter').max,'150');assert.equal(r.elements.get('diameter_ext').hidden,true);
});
test('manual geometry and colors save separately and presets can restore readability',async()=>{const r=popup();await r.settle();await r.elements.get('ringWidth').onchange({target:{value:'5'}});await r.elements.get('hex_percent').onchange({target:{value:'#abc'}});assert.equal(r.saved.limitLiveSettings.colors.percent,'#aabbcc');assert.equal(r.saved.limitLiveSettings.ringWidth,5);assert.equal(r.elements.get('colorCustomBadge').hidden,false);await r.elements.get('resetColors').onclick();assert.equal(r.saved.limitLiveSettings.ringWidth,5);assert.equal(r.saved.limitLiveSettings.colors.percent,'#f4f4f4');assert.equal(r.elements.get('colorCustomBadge').hidden,true)});
test('invalid manual HEX cannot be persisted as CSS',async()=>{const r=popup();await r.settle();await r.elements.get('hex_ring').onchange({target:{value:'red;display:none'}});assert.match(r.elements.get('error').textContent,/#RRGGBB/);assert.equal(r.saved.limitLiveSettings,undefined)});
test('appearance reset returns fifty-pixel geometry without resetting polling',async()=>{const r=popup();await r.settle();await r.elements.get('interval').onchange({target:{value:'95'}});await r.elements.get('diameterNumber').onchange({target:{value:'140'}});await r.elements.get('restore').onclick();assert.equal(r.saved.limitLiveSettings.diameter,50);assert.equal(r.saved.limitLiveSettings.interval,95);assert.equal(r.saved.limitLiveSettings.theme,'dark')});

test('color editor replaces the native chooser and has a clear close action',async()=>{const r=popup();await r.settle();assert.doesNotMatch(r.elements.get('prefsHolder').innerHTML,/type="color"/);r.elements.get('color_percent').onclick();assert.equal(r.elements.get('colorEditor').hidden,false);assert.equal(r.elements.get('color_percent').attrs['aria-expanded'],'true');await r.elements.get('colorDone').onclick();assert.equal(r.elements.get('colorEditor').hidden,true)});
test('HEX input autosaves a complete color before blur',async()=>{const r=popup();await r.settle();r.elements.get('hex_ring').oninput({target:{value:'#456789'}});await new Promise(resolve=>setTimeout(resolve,180));await r.settle();assert.equal(r.saved.limitLiveSettings.colorOverrides.ring,'#456789');assert.match(r.elements.get('colorSaveStatus').textContent,/Saved/)});
test('Done flushes the latest RGB slider edit without waiting for a debounce',async()=>{const r=popup();await r.settle();r.elements.get('color_percent').onclick();r.elements.get('colorR').oninput({target:{value:'11'}});await r.elements.get('colorDone').onclick();assert.equal(r.saved.limitLiveSettings.colorOverrides.percent,'#0bf4f4');assert.equal(r.elements.get('colorEditor').hidden,true)});
test('changing the color being edited preserves edits to the previous color',async()=>{const r=popup();await r.settle();r.elements.get('color_percent').onclick();r.elements.get('colorR').oninput({target:{value:'11'}});r.elements.get('color_ring').onclick();r.elements.get('colorG').oninput({target:{value:'22'}});await r.elements.get('colorDone').onclick();assert.equal(r.saved.limitLiveSettings.colorOverrides.percent,'#0bf4f4');assert.equal(r.saved.limitLiveSettings.colorOverrides.ring,'#ed16ed')});

test('rapid slider changes are coalesced into one persisted preference snapshot',async()=>{const r=popup();await r.settle();r.elements.get('color_ring').onclick();for(let n=1;n<=25;n++)r.elements.get('colorR').oninput({target:{value:String(n)}});await r.elements.get('colorDone').onclick();assert.equal(r.writes.length,1);assert.equal(r.saved.limitLiveSettings.colors.ring,'#19eded')});
test('Escape closes the inline editor and flushes pending color changes',async()=>{const r=popup();await r.settle();r.elements.get('color_ring').onclick();r.elements.get('colorB').oninput({target:{value:'12'}});r.document.keydown({key:'Escape',preventDefault(){},stopPropagation(){}});await r.settle();assert.equal(r.elements.get('colorEditor').hidden,true);assert.equal(r.saved.limitLiveSettings.colors.ring,'#eded0c');assert.equal(r.document.activeElement,r.elements.get('color_ring'))});
test('per-color reset preserves other overrides and manual geometry',async()=>{const r=popup();await r.settle();await r.elements.get('hex_ring').onchange({target:{value:'#123456'}});await r.elements.get('hex_percent').onchange({target:{value:'#abcdef'}});r.elements.get('color_ring').onclick();await r.elements.get('colorDefault').onclick();assert.equal(r.saved.limitLiveSettings.colors.ring,'#ededed');assert.equal(r.saved.limitLiveSettings.colors.percent,'#abcdef');await r.elements.get('resetColor_percent').onclick();assert.equal(r.saved.limitLiveSettings.colors.percent,'#f4f4f4')});
test('a rejected autosave is visible and restores the last saved color',async()=>{const r=popup(true);await r.settle();r.elements.get('color_ring').onclick();r.elements.get('colorR').oninput({target:{value:'11'}});await r.elements.get('colorDone').onclick();assert.match(r.elements.get('colorSaveStatus').textContent,/Could not save/);assert.equal(r.elements.get('hex_ring').value,'#ededed')});
test('manual sizing enforces genuine physical domain bounds while extending beyond slider rail',async()=>{
  const r=popup();await r.settle();
  await r.elements.get('diameterNumber').onchange({target:{value:'20'}});assert.equal(r.saved.limitLiveSettings.diameter,20);
  await r.elements.get('diameterNumber').onchange({target:{value:'401'}});assert.equal(r.saved.limitLiveSettings.diameter,20);assert.match(r.elements.get('error').textContent,/20–400/);
});

test('English is the initial UI even in Russian Chrome and language changes apply without reopening',async()=>{const r=popup();await r.settle();assert.equal(r.document.documentElement.lang,'en');assert.match(r.elements.get('app').innerHTML,/Overview/);r.elements.get('settings').onclick();r.elements.get('pref_colorsGroup').onclick();await r.elements.get('language_ru').onclick();assert.equal(r.saved.limitLiveSettings.language,'ru');assert.equal(r.document.documentElement.lang,'ru');assert.match(r.elements.get('app').innerHTML,/Обзор/);assert.match(r.elements.get('meters').innerHTML,/73,4%/);assert.equal(r.elements.get('prefs').hidden,false);assert.equal(r.elements.get('colorsGroup').hidden,false);assert.equal(r.elements.get('geometryGroup').hidden,true);const reopened=popup(false,r.saved.limitLiveSettings);await reopened.settle();assert.equal(reopened.document.documentElement.lang,'ru')});
test('overview and settings are separate keyboard-accessible views',async()=>{const r=popup();await r.settle();assert.equal(r.elements.get('overview').hidden,false);r.elements.get('overviewTab').onkeydown({key:'ArrowRight',preventDefault(){}});assert.equal(r.elements.get('overview').hidden,true);assert.equal(r.elements.get('prefsHolder').hidden,false);assert.equal(r.elements.get('settings').attrs['aria-selected'],'true');r.elements.get('settings').onkeydown({key:'Home',preventDefault(){}});assert.equal(r.elements.get('overview').hidden,false)});
test('export downloads a versioned JSON with the latest pending edit and no account data',async()=>{const r=popup();await r.settle();r.elements.get('hex_ring').oninput({target:{value:'#123456'}});await r.elements.get('exportSettings').onclick();assert.equal(r.downloads.length,1);assert.equal(r.downloads[0].download,'ChatGPT-Limit-Live-settings-v1.9.3.json');const json=await r.blobs.get(r.downloads[0].href).text(),data=JSON.parse(json);assert.equal(data.settings.colorOverrides.ring,'#123456');assert.equal(data.settings.language,'en');assert.doesNotMatch(json,/accessToken|accountId|updatedAt|business/);assert.match(r.elements.get('backupStatus').textContent,/Export started/)});
const importEvent=text=>({target:{files:[{size:Buffer.byteLength(text),text:async()=>text}],value:'settings.json'}});
test('valid settings import applies all preferences and can be undone',async()=>{const r=popup();await r.settle();r.elements.get('settings').onclick();await r.elements.get('diameterNumber').onchange({target:{value:'80'}});const backup=r.ctx.LimitLiveCore.exportSettings({language:'ru',diameter:110,colorOverrides:{percent:'#abcdef'},hidden:true,point:{x:.2,y:.8}},'1.5.0');await r.elements.get('importFile').onchange(importEvent(JSON.stringify(backup)));assert.equal(r.saved.limitLiveSettings.diameter,110);assert.equal(r.saved.limitLiveSettings.hidden,true);assert.equal(r.saved.limitLiveSettings.colors.percent,'#abcdef');assert.equal(r.document.documentElement.lang,'ru');assert.match(r.elements.get('backupStatus').textContent,/импортированы/);assert.equal(r.elements.get('undoImport').hidden,false);await r.elements.get('undoImport').onclick();assert.equal(r.saved.limitLiveSettings.diameter,80);assert.equal(r.saved.limitLiveSettings.hidden,false);assert.equal(r.document.documentElement.lang,'en');assert.equal(r.elements.get('undoImport').hidden,true)});
test('invalid or oversized import leaves preferences and current colors unchanged',async()=>{const r=popup();await r.settle();await r.elements.get('hex_ring').onchange({target:{value:'#123456'}});const before=JSON.stringify(r.saved.limitLiveSettings);await r.elements.get('importFile').onchange(importEvent('{bad'));assert.equal(JSON.stringify(r.saved.limitLiveSettings),before);assert.match(r.elements.get('error').textContent,/Could not import/);let read=false;await r.elements.get('importFile').onchange({target:{files:[{size:65537,text:async()=>{read=true;return '{}'}}]}});assert.equal(read,false);assert.equal(JSON.stringify(r.saved.limitLiveSettings),before)});
test('import storage failure rolls back language and never claims success',async()=>{const r=popup(true);await r.settle();const backup=r.ctx.LimitLiveCore.exportSettings({language:'ru',diameter:110},'1.5.0');await r.elements.get('importFile').onchange(importEvent(JSON.stringify(backup)));assert.equal(r.document.documentElement.lang,'en');assert.equal(r.elements.get('diameterNumber').value,'50');assert.equal(r.elements.get('backupStatus').textContent,'');assert.match(r.elements.get('error').textContent,/Could not save/)});
test('later manual edits retire Undo import so it cannot erase newer work',async()=>{const r=popup();await r.settle();const backup=r.ctx.LimitLiveCore.exportSettings({diameter:110},'1.5.0');await r.elements.get('importFile').onchange(importEvent(JSON.stringify(backup)));await r.elements.get('diameterNumber').onchange({target:{value:'100'}});assert.equal(r.elements.get('undoImport').hidden,true);assert.equal(r.saved.limitLiveSettings.diameter,100)});

test('track color can be edited beside Show track with visible autosave feedback',async()=>{const r=popup();await r.settle();const html=r.elements.get('prefsHolder').innerHTML;assert.ok(html.indexOf('id="colorItem_track"')<html.indexOf('id="colorsGroup"'));r.elements.get('color_track').onclick();r.elements.get('colorR').oninput({target:{value:'18'}});await new Promise(resolve=>setTimeout(resolve,180));await r.settle();assert.match(r.elements.get('colorEditorStatus').textContent,/Saved/);await r.elements.get('colorDone').onclick();assert.equal(r.saved.limitLiveSettings.colors.track,'#123535');assert.match(r.elements.get('colorEditorStatus').textContent,/Saved/);assert.equal(r.elements.get('colorSaveStatus').hidden,false)});

test('settings categories expose one panel at a time and support keyboard navigation',async()=>{
 const r=popup();await r.settle();r.elements.get('settings').onclick();assert.equal(r.elements.get('geometryGroup').hidden,false);assert.equal(r.elements.get('colorsGroup').hidden,true);
 r.elements.get('pref_geometryGroup').onkeydown({key:'ArrowRight',preventDefault(){}});assert.equal(r.elements.get('geometryGroup').hidden,true);assert.equal(r.elements.get('colorsGroup').hidden,false);assert.equal(r.elements.get('pref_colorsGroup').attrs['aria-selected'],'true');assert.equal(r.document.activeElement,r.elements.get('pref_colorsGroup'));
 r.elements.get('pref_colorsGroup').onkeydown({key:'End',preventDefault(){}});assert.equal(r.elements.get('backupGroup').hidden,false);assert.equal(r.elements.get('appearancePreview').hidden,true);
});
test('switching settings category closes the color editor and preserves its latest change',async()=>{
 const r=popup();await r.settle();r.elements.get('settings').onclick();r.elements.get('pref_colorsGroup').onclick();r.elements.get('color_ring').onclick();r.elements.get('colorR').oninput({target:{value:'18'}});
 r.elements.get('pref_generalGroup').onclick();await r.settle();assert.equal(r.elements.get('colorEditor').hidden,true);assert.equal(r.elements.get('generalGroup').hidden,false);assert.equal(r.saved.limitLiveSettings.colors.ring,'#12eded');
});
test('appearance preview uses current data and updates with persisted color preferences',async()=>{
 const r=popup();await r.settle();r.elements.get('settings').onclick();assert.equal(r.elements.get('appearancePreview').hidden,false);assert.match(r.elements.get('appearancePreview').innerHTML,/73\.4%/);
 await r.elements.get('hex_ring').onchange({target:{value:'#123456'}});assert.match(r.elements.get('appearancePreview').innerHTML,/#123456/);
 await r.elements.get('modeIcon').onclick();assert.equal(r.elements.get('modeHint').hidden,false);
});
test('Enter on a short HEX input normalizes its displayed value',async()=>{
 const r=popup();await r.settle();const input=r.elements.get('hex_percent');input.value='#abc';r.document.activeElement=input;
 await input.onkeydown({key:'Enter',preventDefault(){}});
 assert.equal(input.value,'#aabbcc');assert.equal(r.saved.limitLiveSettings.colorOverrides.percent,'#aabbcc');
});
test('mode segmented controls support keyboard navigation',async()=>{
 const r=popup();await r.settle();
 r.elements.get('modePanel').onkeydown({key:'ArrowRight',preventDefault(){}});await r.settle();
 assert.equal(r.saved.limitLiveSettings.collapsed,true);assert.equal(r.document.activeElement,r.elements.get('modeCompact'));
 r.elements.get('modeCompact').onkeydown({key:'End',preventDefault(){}});await r.settle();
 assert.equal(r.saved.limitLiveSettings.hidden,true);assert.equal(r.document.activeElement,r.elements.get('modeIcon'));
 r.elements.get('modeIcon').onkeydown({key:'Home',preventDefault(){}});await r.settle();
 assert.equal(r.saved.limitLiveSettings.hidden,false);assert.equal(r.saved.limitLiveSettings.collapsed,false);assert.equal(r.document.activeElement,r.elements.get('modePanel'));
});
test('popup differentiates loading, error and empty states with aria-busy',async()=>{
 const loading=popup(false,undefined,{status:'loading',usage:null});await loading.settle();
 assert.match(loading.elements.get('meters').innerHTML,/data-state="loading"/);assert.equal(loading.elements.get('meters').attrs['aria-busy'],'true');
 const err=popup(false,undefined,{status:'offline',usage:null});await err.settle();
 assert.match(err.elements.get('meters').innerHTML,/data-state="error"/);assert.equal(err.elements.get('meters').attrs['aria-busy'],'false');
 const empty=popup(false,undefined,null);await empty.settle();
 assert.match(empty.elements.get('meters').innerHTML,/data-state="empty"/);assert.equal(empty.elements.get('meters').attrs['aria-busy'],'false');
});
test('shared styles include hover/active feedback, focus-visible rings and universal reduced-motion fallback',()=>{
 const r=popup();const css=r.ctx.LimitLiveUI.styles;
 assert.match(css,/:focus-visible/);
 assert.match(css,/\.orb:focus-visible,\.pill-shell:focus-visible/);
 assert.match(css,/button:active:not\(:disabled\)/);
 assert.match(css,/@keyframes panelIn/);
 assert.match(css,/@keyframes editorIn/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{animation:none!important;transition:none!important\}\}/);
});
test('popup renders side-by-side dual quota cards and exposes 5-hour mini widget and layout controls',async()=>{
 const dualState={status:'current',updatedAt:Date.now(),usage:{plan:'business',windows:[{kind:'weekly',remaining:82,used:18,seconds:604800,resetAt:Date.now()+86400000},{kind:'fiveHour',remaining:18,used:82,seconds:18000,resetAt:Date.now()+7200000}],additional:[]}};
 const r=popup(false,undefined,dualState);await r.settle();
 const html=r.elements.get('meters').innerHTML;
 assert.match(html,/class="quota-grid"/);assert.match(html,/82%/);assert.match(html,/18%/);assert.match(html,/7d/);assert.match(html,/5h/);assert.match(html,/data-tone="warning"/);
 r.elements.get('settings').onclick();
 assert.match(r.elements.get('appearancePreview').innerHTML,/preview-mini/);
 await r.elements.get('widgetLayout_column').onclick();
 assert.equal(r.saved.limitLiveSettings.widgetLayout,'column');assert.match(r.elements.get('appearancePreview').innerHTML,/data-layout="column"/);
 await r.elements.get('showFiveHour').onchange({target:{checked:false}});
 assert.equal(r.saved.limitLiveSettings.showFiveHour,false);assert.doesNotMatch(r.elements.get('appearancePreview').innerHTML,/preview-mini/);
});
test('settings sliders adjust geometry, tooltip, interval and circle size cleanly',async()=>{
 const r=popup();await r.settle();r.elements.get('settings').onclick();
 await r.elements.get('diameterPrefRange').onchange({target:{value:'72'}});
 assert.equal(r.saved.limitLiveSettings.diameter,72);assert.equal(r.elements.get('diameter').value,'72');
 await r.elements.get('ringWidthRange').onchange({target:{value:'6'}});
 assert.equal(r.saved.limitLiveSettings.ringWidth,6);assert.equal(r.elements.get('ringWidth').value,'6');
 await r.elements.get('numberScaleRange').onchange({target:{value:'40'}});
 assert.equal(r.saved.limitLiveSettings.numberScale,.4);
 await r.elements.get('tooltipWidthRange').onchange({target:{value:'360'}});
 assert.equal(r.saved.limitLiveSettings.tooltipWidth,360);
 await r.elements.get('intervalRange').onchange({target:{value:'90'}});
 assert.equal(r.saved.limitLiveSettings.interval,90);
 await r.elements.get('showPeriodTags').onchange({target:{checked:false}});
 assert.equal(r.saved.limitLiveSettings.showPeriodTags,false);
});
test('double-click on any slider resets to default safely without debounce race and leaves numeric inputs selectable',async()=>{
 const r=popup();await r.settle();
 assert.equal(r.elements.get('diameterNumber').ondblclick,undefined);
 assert.equal(r.elements.get('ringWidth').ondblclick,undefined);
 r.elements.get('diameter').oninput({target:{value:'136'}});
 await r.elements.get('diameter').ondblclick();
 await new Promise(resolve=>setTimeout(resolve,160));
 await r.settle();
 assert.equal(r.saved.limitLiveSettings.diameter,50);
 assert.equal(r.elements.get('diameterNumber').value,'50');
 r.elements.get('settings').onclick();
 await r.elements.get('ringWidthRange').onchange({target:{value:'2'}});
 await r.elements.get('ringWidthRange').ondblclick();
 assert.equal(r.saved.limitLiveSettings.ringWidth,5);
 await r.elements.get('numberScaleRange').onchange({target:{value:'45'}});
 await r.elements.get('numberScaleRange').ondblclick();
 assert.equal(r.saved.limitLiveSettings.numberScale,.34);
 await r.elements.get('tooltipDelayRange').onchange({target:{value:'800'}});
 await r.elements.get('tooltipDelayRange').ondblclick();
 assert.equal(r.saved.limitLiveSettings.tooltipDelay,250);
 await r.elements.get('intervalRange').onchange({target:{value:'120'}});
 await r.elements.get('intervalRange').ondblclick();
 assert.equal(r.saved.limitLiveSettings.interval,30);
 r.elements.get('color_ring').onclick();
 r.elements.get('colorR').oninput({target:{value:'10'}});
 await r.elements.get('colorR').ondblclick();
 assert.equal(r.saved.limitLiveSettings.colors.ring,'#ededed');
});
test('all discrete choice settings use segmented radio groups with zero native select menus',async()=>{
 const r=popup();await r.settle();
 assert.doesNotMatch(r.elements.get('app').innerHTML,/<select\b/);
 assert.doesNotMatch(r.elements.get('prefsHolder').innerHTML,/<select\b/);
 r.elements.get('settings').onclick();
 r.elements.get('fontWeight_400').onkeydown({key:'ArrowRight',preventDefault(){}});await r.settle();
 assert.equal(r.saved.limitLiveSettings.fontWeight,500);
 assert.equal(r.elements.get('fontWeight_500').attrs['aria-checked'],'true');
 r.elements.get('decimals_1').onkeydown({key:'ArrowRight',preventDefault(){}});await r.settle();
 assert.equal(r.saved.limitLiveSettings.decimals,2);
 assert.match(r.elements.get('meters').innerHTML,/73\.4%/);
});
test('one-click copy appearance, clipboard fallback, paste apply and personal default preset work end-to-end',async()=>{
 const r=popup();await r.settle();r.elements.get('settings').onclick();
 await r.elements.get('diameterNumber').onchange({target:{value:'92'}});
 await r.elements.get('interval').onchange({target:{value:'120'}});
 await r.elements.get('copyAppearance').onclick();
 const copied=JSON.parse(r.getClipboard());
 assert.equal(copied.format,'chatgpt-limit-live-appearance');assert.equal(copied.appearance.diameter,92);
 assert.match(r.elements.get('backupStatus').textContent,/Appearance JSON copied/);
 await r.elements.get('saveDefaultPreset').onclick();
 assert.ok(r.saved.limitLiveDefaultPreset);assert.match(r.elements.get('backupStatus').textContent,/default preset/);
 await r.elements.get('diameterNumber').onchange({target:{value:'40'}});
 await r.elements.get('applyDefaultPreset').onclick();
 assert.equal(r.saved.limitLiveSettings.diameter,92);
 r.setClipboard(JSON.stringify(r.ctx.LimitLiveCore.exportAppearance({diameter:118,theme:'light'})));
 await r.elements.get('pasteClipboard').onclick();
 assert.equal(r.saved.limitLiveSettings.diameter,118);assert.equal(r.saved.limitLiveSettings.theme,'light');assert.equal(r.saved.limitLiveSettings.interval,120);
 await r.elements.get('clearDefaultPreset').onclick();
 assert.equal(r.saved.limitLiveDefaultPreset,undefined);
 const blocked=popup(false,undefined,undefined,{clipboardFails:true});await blocked.settle();
 await blocked.elements.get('copySettings').onclick();
 assert.equal(blocked.elements.get('jsonPanel').hidden,false);
 assert.equal(blocked.elements.get('settingsJsonBox').selected,true);
});
test('pacing insight renders cleanly, respects toggle, and manual refresh triggers tab message with cooldown',async()=>{
 const r=popup();await r.settle();
 assert.match(r.elements.get('meters').innerHTML,/pace-line/);
 await r.elements.get('showPacing').onchange({target:{checked:false}});
 assert.doesNotMatch(r.elements.get('meters').innerHTML,/pace-line/);
 await r.elements.get('refreshNow').onclick();
 assert.equal(r.tabMessages.length,1);assert.equal(r.tabMessages[0].msg.type,'limit-live-refresh');
 await r.elements.get('refreshNow').onclick();
 assert.equal(r.tabMessages.length,1);assert.match(r.elements.get('error').textContent,/5s/);
});
test('used metric mode, custom thresholds, coupled critical clamping, and 0/false preservation work cleanly',async()=>{
 const r=popup();await r.settle();
 r.elements.get('settings').onclick();
 await r.elements.get('metric_used').onclick();
 assert.equal(r.saved.limitLiveSettings.metric,'used');
 assert.match(r.elements.get('meters').innerHTML,/26\.6%/);
 assert.match(r.elements.get('colorLabel_warning').textContent,/Used ≥70%/);
 await r.elements.get('warningAt').onchange({target:{value:'15'}});
 const critEl=r.elements.get('criticalAt');critEl.value='20';
 await critEl.onchange({target:critEl});
 assert.match(r.elements.get('error').textContent,/0–15/);
 assert.equal(critEl.attrs['aria-invalid'],'true');
 await r.elements.get('reset_criticalAt').onclick();
 assert.equal(critEl.attrs['aria-invalid'],'false');
 await r.elements.get('warningAt').onchange({target:{value:'0'}});
 assert.equal(r.saved.limitLiveSettings.warningAt,0);
 assert.equal(r.saved.limitLiveSettings.criticalAt,0);
 assert.match(r.elements.get('colorLabel_warning').textContent,/Off/);
 await r.elements.get('warningAtRange').ondblclick();
 assert.equal(r.saved.limitLiveSettings.warningAt,30);
});
test('color editor handles rgb() syntax, RGB Enter commit, aria-invalid cleanup, and narrow responsive CSS',async()=>{
 const r=popup();await r.settle();
 await r.elements.get('hex_ring').onchange({target:{value:'rgb(18, 52, 86)'}});
 assert.equal(r.saved.limitLiveSettings.colorOverrides.ring,'#123456');
 r.elements.get('color_ring').onclick();
 const rNum=r.elements.get('colorRNumber');
 rNum.value='300';
 await rNum.onkeydown({key:'Enter',target:rNum,preventDefault(){}});
 assert.equal(rNum.attrs['aria-invalid'],'true');
 r.elements.get('color_percent').onclick();
 assert.equal(rNum.attrs['aria-invalid'],'false');
 rNum.value='128';
 await rNum.onkeydown({key:'Enter',target:rNum,preventDefault(){}});
 assert.equal(r.saved.limitLiveSettings.colorOverrides.percent,'#80f4f4');
 const css=r.ctx.LimitLiveUI.styles;
 assert.match(css,/@media\(max-width:360px\)/);
 assert.match(css,/max-width:100vw/);
});
test('copy status button, C shortcut, 1-5 tab shortcuts, and live JSON summary preview work cleanly',async()=>{
 const r=popup();await r.settle();
 r.document.keydown({key:'c',target:{tagName:'BODY'},preventDefault(){}});
 await r.settle();
 assert.match(r.getClipboard(),/73\.4% remaining/);
 assert.equal(r.elements.get('copyStatus').dataset.copied,'yes');
 r.elements.get('settings').onclick();
 r.document.keydown({key:'5',target:{tagName:'BODY'},preventDefault(){}});
 assert.equal(r.elements.get('backupGroup').hidden,false);
 r.elements.get('toggleJsonBox').onclick();
 const box=r.elements.get('settingsJsonBox');
 box.value='{invalid';box.oninput({target:box});
 assert.equal(r.elements.get('jsonSummary').hidden,false);
 assert.match(r.elements.get('jsonSummary').textContent,/valid Limit Live JSON/i);
 box.value=JSON.stringify(r.ctx.LimitLiveCore.exportAppearance({diameter:124,metric:'used'},'1.9.3'));
 box.oninput({target:box});
 assert.match(r.elements.get('jsonSummary').textContent,/124 px/);
 assert.match(r.elements.get('jsonSummary').textContent,/Used/);
});
