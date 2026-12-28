// Chrome and the DOM are mocked at the integration boundary; production scripts run unchanged.
const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const {webcrypto}=require('node:crypto');
function runtime({failure=0,storageFails=false,resetCount,detailsFailure=0,resetExpiry,fiveHourUsed=null}={}){
 let now=1800000000000,account='a1',user='u1',used=20,stops=false,next=0;const timers=new Map(),els=new Map(),listeners={},storage={},requests=[];let observer,changed;
 const clusterOf=id=>['orb','orbMini'].includes(id)?'orbCluster':['pillShell','pillMiniShell'].includes(id)?'pillCluster':null;
 const element=id=>{if(!els.has(id)){const parent=clusterOf(id);const node={textContent:'',innerHTML:'',dataset:{},value:'',hidden:false,attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,v){const prev=this[k];this[k]=prev?(...args)=>{prev(...args);return v(...args)}:v},contains(child){return id==='orbCluster'&&(child===els.get('orb')||child===els.get('orbMini'));},getBoundingClientRect(){return {left:488,top:348,width:300,height:240}},style:{setProperty(k,v){this[k]=v},getPropertyValue(k){return this[k]||''}}};if(parent){for(const ev of ['pointerenter','pointerleave','focusin','focusout','pointerdown','pointerup'])node[ev]=(...args)=>els.get(parent)?.[ev]?.(...args);}els.set(id,node);}return els.get(id)};
 const root={getElementById:element,innerHTML:''};const host={...element('host'),isConnected:false,attachShadow:()=>root};
 class FakeDate extends Date {constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
 const doc={hidden:false,documentElement:{appendChild(){host.isConnected=true}},createElement:()=>host,querySelector:()=>stops?{}:null,addEventListener:(k,f)=>listeners[k]=f,removeEventListener:(k,f)=>{if(listeners[k]===f)delete listeners[k]}};
 const context=vm.createContext({console,innerWidth:800,innerHeight:600,Date:FakeDate,URL,Request,Headers,AbortController,AbortSignal,DOMException,TextEncoder,crypto:{subtle:{digest:async(_algorithm,bytes)=>require('node:crypto').createHash('sha256').update(bytes).digest()}},Intl,atob,location:{origin:'https://chatgpt.com',href:'https://chatgpt.com/'},navigator:{language:'ru',onLine:true,locks:{request:async(_a,_b,f)=>f()}},document:doc,
 MutationObserver:class{constructor(f){observer=f}observe(){}disconnect(){}},
 setTimeout:(fn,ms)=>{timers.set(++next,{fn,at:now+ms});return next},clearTimeout:id=>timers.delete(id),setInterval:(fn,ms)=>{timers.set(++next,{fn,at:now+ms,interval:ms});return next},clearInterval:id=>timers.delete(id),
 chrome:{i18n:{getUILanguage:()=> 'ru'},runtime:{id:'test',sendMessage:async message=>{requests.push({message});return {ok:true}},onMessage:{addListener:f=>listeners.chromeMessage=f}},storage:{local:{get:async key=>({[key]:storage[key]}),set:async obj=>{if(storageFails)throw Error('denied');const changes={};for(const [key,value]of Object.entries(obj)){changes[key]={oldValue:storage[key],newValue:structuredClone(value)};}Object.assign(storage,structuredClone(obj));changed?.(changes,'local');}},onChanged:{addListener:f=>changed=f}}},
 fetch:async(url,init)=>{requests.push({url,headers:init.headers,method:init.method});const details=url.endsWith('/rate-limit-reset-credits');const session=url.endsWith('/api/auth/session');return {ok:session||!(details?detailsFailure:failure),status:session?200:details?detailsFailure:failure,headers:new Headers({'content-type':'application/json','retry-after':'120'}),json:async()=>details?{available_count:resetCount,credits:[{id:'private-credit-id',status:'available',title:'Full reset',expires_at:new Date(resetExpiry??now+86400000).toISOString()}]}:session?{user:{id:user},account:{id:account},accessToken:'private-test-token'}:{plan_type:'business',rate_limit_reset_credits:resetCount===undefined?undefined:{available_count:resetCount},rate_limit:{primary_window:{used_percent:used,limit_window_seconds:604800,reset_at:now/1000+86400},secondary_window:fiveHourUsed===null?null:{used_percent:fiveHourUsed,limit_window_seconds:18000,reset_at:now/1000+7200}}}};}
 });context.window=context;context.addEventListener=(k,f)=>listeners[k]=f;context.removeEventListener=(k,f)=>{if(listeners[k]===f)delete listeners[k]};context.postMessage=()=>{};
 for(const path of ['core.js','ui.js','layout.js','pill.js','tooltip.js','content.js'])vm.runInContext(fs.readFileSync(__dirname+'/../extension/'+path,'utf8'),context,{filename:path});
 const settle=async()=>{for(let i=0;i<12;i++)await new Promise(r=>setImmediate(r))};
 return {els,root,storage,requests,context,settle,settings:async patch=>{await context.chrome.storage.local.set({limitLiveSettings:context.LimitLiveCore.settings({...storage.limitLiveSettings,...patch})});await settle()},resetCount:v=>resetCount=v,set:(a,u,v)=>{account=a;user=u;used=v},setFiveHour:v=>fiveHourUsed=v,failure:v=>failure=v,async advance(ms){now+=ms;for(const [id,t] of [...timers])if(t.at<=now){timers.delete(id);t.fn();if(t.interval)timers.set(id,{...t,at:now+t.interval})}await settle()},message(data){context.__deliver=listeners.message;context.__message={source:'limit-live-v1',...data};vm.runInContext("__deliver({source:window,origin:location.origin,data:__message})",context)},pageshow(){listeners.pageshow?.({persisted:true})},pagehide(ev){listeners.pagehide?.(ev)},hasListener:k=>!!listeners[k],observer:()=>observer(),stop:v=>stops=v};
}
test('actual content script polls without a refresh click',async()=>{const r=runtime();await r.settle();assert.match(r.els.get('orbPercent').textContent,/80%/);assert.match(r.els.get('orb').attrs['aria-label'],/Weekly/);r.set('a1','u1',65);await r.advance(30000);assert.match(r.els.get('orbPercent').textContent,/35%/);assert.equal(r.requests.filter(r=>r.url?.endsWith('/wham/usage')).length,2)});
test('actual content script detects a different signed-in user on next poll',async()=>{const r=runtime();await r.settle();r.set('a2','u2',90);await r.advance(30000);assert.match(r.els.get('orbPercent').textContent,/10%/);assert.doesNotMatch(r.els.get('orbPercent').textContent,/80%/)});
test('popup preferences apply live to the orb and persist',async()=>{const r=runtime();await r.settle();await r.settings({collapsed:true});assert.equal(r.context.document.createElement().dataset.collapsed,'yes');r.els.get('pill').onclick();await r.settle();assert.equal(r.storage.limitLiveSettings.collapsed,false);await r.settings({theme:'dark',diameter:140});assert.equal(r.context.document.createElement().dataset.theme,'dark');assert.equal(r.context.document.createElement().style['--diameter'],'140px');assert.ok(r.storage.limitLiveCache)});
test('failed storage does not prevent percentage retrieval or leave the orb hidden',async()=>{const r=runtime({storageFails:true});await r.settle();assert.match(r.els.get('orbPercent').textContent,/80%/);r.els.get('pill').onclick();await r.settle();assert.equal(r.context.document.createElement().dataset.hidden,'no');assert.match(r.els.get('orb').attrs['aria-label'],/Could not save/)});
test('429 results in no fabricated percentage and no early retry',async()=>{const r=runtime({failure:429});await r.settle();assert.doesNotMatch(r.els.get('orbPercent').textContent,/100%/);assert.match(r.els.get('orb').attrs['aria-label'],/wait/);await r.advance(30000);assert.equal(r.requests.filter(r=>r.url?.endsWith('/wham/usage')).length,1)});
test('stored cache excludes access token, email, user and raw account ID',async()=>{const r=runtime();await r.settle();const value=JSON.stringify(r.storage);for(const s of ['private-test-token','"a1"','"u1"','authorization','accessToken'])assert.ok(!value.includes(s));});
test('expired reset never fabricates replenished allowance',async()=>{const r=runtime();await r.settle();r.failure(500);await r.advance(86500000);assert.match(r.els.get('orbPercent').textContent,/80%/);assert.match(r.els.get('orb').attrs['aria-label'],/Last known data/);r.els.get('orb').pointerenter();await r.advance(250);assert.match(r.els.get('orbTooltip').innerHTML,/Awaiting reset/)});
test('observed workspace header clears old values before next request',async()=>{const r=runtime();await r.settle();r.message({type:'context',value:'workspace-new'});assert.doesNotMatch(r.els.get('orbPercent').textContent,/80%/);r.set('a1','u1',75);await r.advance(5000);assert.match(r.els.get('orbPercent').textContent,/25%/);assert.equal(r.requests.filter(r=>r.url?.endsWith('/wham/usage')).at(-1).headers['chatgpt-account-id'],'workspace-new')});
test('hiding the panel persists icon-only mode and keeps polling/publishing',async()=>{const r=runtime();await r.settle();await r.settings({hidden:true});assert.equal(r.storage.limitLiveSettings.hidden,true);r.set('a1','u1',40);await r.advance(30000);const snapshot=r.requests.filter(r=>r.message?.type==='limit-live-snapshot').at(-1).message.state;assert.equal(snapshot.usage.windows[0].remaining,60);assert.equal(r.context.LimitLiveCore.badge(snapshot).text,'60%')});
test('a hidden orb can be restored using popup settings',async()=>{const r=runtime();await r.settle();await r.settings({hidden:true});assert.equal(r.context.document.createElement().dataset.hidden,'yes');await r.settings({hidden:false,collapsed:false});assert.equal(r.context.document.createElement().dataset.hidden,'no');assert.equal(r.els.get('orbPercent').textContent,'80%')});
test('popup can switch the orb into a compact draggable line',async()=>{const r=runtime();await r.settle();await r.settings({collapsed:true});assert.equal(r.context.document.createElement().dataset.collapsed,'yes');assert.equal(r.storage.limitLiveSettings.collapsed,true);assert.match(r.els.get('pill').textContent,/80%/)});
test('page widget mounts a ring without additional drag grips',async()=>{const r=runtime();await r.settle();assert.match(r.root.innerHTML,/pathLength="100"/);assert.doesNotMatch(r.root.innerHTML.split('</style>')[1],/drag-dots|pillDrag|id="drag"/);assert.equal(r.els.get('ringProgress').attrs['stroke-dashoffset'],'20')});

test('the visible circle contains only the percentage',async()=>{const r=runtime();await r.settle();const html=r.root.innerHTML.split('</style>')[1];assert.match(html,/class="orb-center"><strong class="orb-number"/);assert.doesNotMatch(html,/id="orbLabel"|id="orbReset"|id="orbRemaining"|class="orb-status"/);assert.equal(r.els.get('orb').title,undefined)});
test('arc touches the outer circle boundary without an extra inset surface',async()=>{const r=runtime();await r.settle();const a=r.els.get('ringProgress').attrs;assert.equal(Number(a.r)+Number(a['stroke-width'])/2,25);assert.equal(r.els.get('ringTrack').attrs.visibility,'visible');assert.equal(r.context.document.createElement().style['--diameter'],'50px')});
test('hover details appear after the configured delay and can be disabled',async()=>{const r=runtime();await r.settle();r.els.get('orb').pointerenter();assert.equal(r.els.get('orbTooltip').hidden,true);await r.advance(250);assert.equal(r.els.get('orbTooltip').hidden,false);assert.match(r.els.get('orbTooltip').innerHTML,/Weekly/);await r.settings({tooltip:false});assert.equal(r.els.get('orbTooltip').hidden,true)});
test('manual percentage, arc and tooltip colors apply independently',async()=>{const r=runtime();await r.settle();await r.settings({colorOverrides:{percent:'#abcdef',ring:'#123456',tooltip:'#102030'}});const style=r.context.document.createElement().style;assert.equal(style['--orb-text'],r.context.LimitLiveCore.gray('#abcdef'));assert.equal(style['--orb-ring'],'#123456');assert.equal(style['--tip-bg'],r.context.LimitLiveCore.gray('#102030'))});

test('hover details can be dismissed with Escape and reopened after leaving',async()=>{const r=runtime();await r.settle();r.els.get('orb').pointerenter();await r.advance(250);assert.equal(r.els.get('orbTooltip').hidden,false);r.context.document.createElement().keydown({key:'Escape'});assert.equal(r.els.get('orbTooltip').hidden,true);r.els.get('orb').pointerleave();r.els.get('orb').pointerenter();await r.advance(250);assert.equal(r.els.get('orbTooltip').hidden,false)});
test('crossing from circle into tooltip does not close it',async()=>{const r=runtime();await r.settle();r.els.get('orb').pointerenter();await r.advance(250);r.els.get('orb').pointerleave();r.els.get('orbTooltip').pointerenter();await r.advance(200);assert.equal(r.els.get('orbTooltip').hidden,false)});
test('a longer manual polling interval is respected in hidden tabs',async()=>{const r=runtime();await r.settle();r.context.document.hidden=true;await r.settings({interval:300});await r.advance(120000);assert.equal(r.requests.filter(r=>r.url?.endsWith('/wham/usage')).length,1);await r.advance(180000);assert.equal(r.requests.filter(r=>r.url?.endsWith('/wham/usage')).length,2)});
test('document_start waits for the root and releases its ready listener on early teardown',async()=>{
 for(const close of [false,true]){
   const r=runtime(),doc=r.context.document,root=doc.documentElement;
   doc.documentElement=null;
   let start;
   const register=doc.addEventListener;
   doc.addEventListener=(name,fn,opts)=>{if(name==='DOMContentLoaded')start=fn;register(name,fn,opts);};
   await r.settle();
   assert.equal(r.requests.length,0);
   assert.equal(r.hasListener('DOMContentLoaded'),true);
   if(close){r.pagehide({persisted:false});assert.equal(r.hasListener('DOMContentLoaded'),false);}
   doc.documentElement=root;start();await r.settle();
   assert.equal(r.requests.filter(req=>req.url?.endsWith('/wham/usage')).length,close?0:1);
 }
});
test('a critical primary window does not recolor the healthy mini or tooltip bar',async()=>{
 const r=runtime({fiveHourUsed:10});
 r.set('a1','u1',95);await r.settle();
 await r.settings({colorOverrides:{ring:'#123456',critical:'#bc2134'}});
 const style=r.context.document.createElement().style;
 assert.equal(style['--orb-ring'],'#bc2134');
 assert.equal(style['--mini-ring'],'#123456');
 assert.equal(style['--tip-ring'],'#123456');
 assert.match(r.root.innerHTML,/\.tip-bar-fill\{[^}]*background:var\(--tip-ring/);
});
test('tooltip and pill use physical activation and dismissal without taking IME, repeat or page editor keys',async()=>{
 const r=runtime();await r.settle();
 const cluster=r.els.get('orbCluster'),tip=r.els.get('orbTooltip'),host=r.context.document.createElement();
 const preventDefault=()=>assert.fail('protected key was captured');
 for(const extra of [{isComposing:true},{keyCode:229},{repeat:true},{ctrlKey:true},{target:{isContentEditable:true}}]){
   cluster.keydown({key:'Enter',code:'Enter',preventDefault,...extra});
 }
 assert.equal(tip.hidden,true);
 cluster.keydown({key:'ф',code:'Space',preventDefault(){}});
 assert.equal(tip.hidden,false);
 for(const extra of [{keyCode:229},{repeat:true},{isComposing:true},{target:{tagName:'TEXTAREA'}}]){
   host.keydown({key:'Escape',code:'Escape',preventDefault,...extra});
 }
 assert.equal(tip.hidden,false);
 host.keydown({key:'э',code:'Escape'});
 assert.equal(tip.hidden,true);
 await r.settings({collapsed:true});
 const pill=r.els.get('pill');
 for(const extra of [{keyCode:229},{repeat:true},{isComposing:true}])pill.onkeydown({key:'Enter',code:'Enter',preventDefault,...extra});
 assert.equal(host.dataset.collapsed,'yes');
 pill.onkeydown({code:'Space',key:'ф',preventDefault(){}});
 assert.equal(host.dataset.collapsed,'no');
});
test('mode changes and teardown cancel delayed tips and detach pill handlers',async()=>{
 const r=runtime();await r.settle();
 const host=r.context.document.createElement(),tip=r.els.get('orbTooltip');
 r.els.get('orb').pointerenter();
 await r.settings({collapsed:true});
 await r.advance(300);
 assert.equal(tip.hidden,true);
 let removed=false;host.remove=()=>{removed=true;};
 r.pagehide({persisted:false});
 assert.equal(removed,true);
 assert.equal(r.els.get('pill').onclick,null);
 assert.equal(r.els.get('pillMini').onkeydown,null);
});
test('secondary clicks and returning a drag to its origin do not pin, focused tip links stay visible',async()=>{
 const r=runtime();await r.settle();
 const cluster=r.els.get('orbCluster'),tip=r.els.get('orbTooltip');
 cluster.pointerdown({button:2});cluster.pointerup({button:2});
 assert.equal(tip.hidden,true);
 cluster.pointerdown({clientX:5,clientY:5});
 cluster.pointermove({clientX:70,clientY:10});
 cluster.pointerup({clientX:5,clientY:5});
 assert.equal(tip.hidden,true);
 cluster.focusin();await r.advance(250);
 tip.focusin();tip.pointerleave();await r.advance(200);
 assert.equal(tip.hidden,false);
});
test('a late initial settings read cannot undo a more recent widget storage event',async()=>{
 const r=runtime();await r.settings({diameter:96,language:'ru'});
 const host=r.context.document.createElement();
 assert.equal(host.style['--diameter'],'96px');
 assert.equal(host.lang,'ru');
});
test('a suspended page ignores focus, observers, storage rescheduling and late requests until pageshow',async()=>{
 const r=runtime();await r.settle();
 const calls=()=>r.requests.length;
 const before=calls();
 r.pagehide({persisted:true});r.observer();
 await r.settings({interval:60});
 r.message({type:'reset'});await r.advance(120000);
 assert.equal(calls(),before);
 r.pageshow();await r.advance(5000);
 assert.ok(calls()>before);
});

test('banked reset details are fetched read-only and cached between ordinary polls',async()=>{const r=runtime({resetCount:2});await r.settle();let snapshot=r.requests.filter(r=>r.message?.type==='limit-live-snapshot').at(-1).message.state;assert.equal(snapshot.usage.resets.available,2);assert.equal(snapshot.usage.resets.details[0].title,'Full reset');assert.equal(r.requests.filter(r=>r.url?.endsWith('/rate-limit-reset-credits')).length,1);assert.ok(r.requests.filter(r=>r.url).every(r=>r.method==='GET'));await r.advance(30000);assert.equal(r.requests.filter(r=>r.url?.endsWith('/rate-limit-reset-credits')).length,1);assert.doesNotMatch(JSON.stringify(r.storage),/private-credit-id/)});
test('zero or absent banked resets do not cause extra requests',async()=>{for(const resetCount of [undefined,0]){const r=runtime({resetCount});await r.settle();assert.equal(r.requests.filter(r=>r.url?.endsWith('/rate-limit-reset-credits')).length,0)}});
test('unavailable reset detail endpoint preserves current percentage and server count',async()=>{const r=runtime({resetCount:2,detailsFailure:403});await r.settle();const snapshot=r.requests.filter(r=>r.message?.type==='limit-live-snapshot').at(-1).message.state;assert.equal(snapshot.status,'current');assert.equal(snapshot.usage.resets.available,2);assert.equal(snapshot.usage.resets.detailsKnown,false);await r.advance(30000);assert.equal(r.requests.filter(r=>r.url?.endsWith('/rate-limit-reset-credits')).length,1);assert.equal(r.els.get('orbPercent').textContent,'80%')});
test('switching accounts cannot reuse another account banked resets',async()=>{const r=runtime({resetCount:2});await r.settle();r.set('a2','u2',60);r.resetCount(0);await r.advance(30000);const snapshot=r.requests.filter(r=>r.message?.type==='limit-live-snapshot').at(-1).message.state;assert.equal(snapshot.usage.resets.available,0);assert.equal(snapshot.usage.resets.details.length,0)});

test('page widget exposes no hide buttons in either circle or pill mode',async()=>{const r=runtime();await r.settle();assert.doesNotMatch(r.root.innerHTML.split('</style>')[1],/id="hide"|id="pillHide"|<button/);await r.settings({collapsed:true});assert.equal(r.els.has('hide'),false);assert.equal(r.els.has('pillHide'),false)});
test('language and tooltip dimensions update in an already running ChatGPT tab',async()=>{const r=runtime();await r.settle();assert.match(r.els.get('orb').attrs['aria-label'],/Weekly/);await r.settings({language:'ru',tooltipFontSize:17,tooltipWidth:350});assert.match(r.els.get('orb').attrs['aria-label'],/Неделя/);const host=r.context.document.createElement();assert.equal(host.lang,'ru');assert.equal(host.style['--tip-font'],'17px');assert.equal(host.style['--tip-width'],'350px');r.els.get('orb').pointerenter();await r.advance(250);assert.match(r.els.get('orbTooltip').innerHTML,/Обновится через/)});

test('unchanged UI ticks reuse the sanitized snapshot without duplicate normalization',async()=>{const r=runtime();await r.settle();let calls=0;const original=r.context.LimitLiveCore.snapshot;r.context.LimitLiveCore.snapshot=(...args)=>{calls++;return original(...args)};const before=r.requests.filter(r=>r.message?.type==='limit-live-snapshot').length;await r.advance(15000);assert.equal(calls,0);assert.equal(r.requests.filter(r=>r.message?.type==='limit-live-snapshot').length,before)});

test('pill progress follows the circle and uses shared track/progress colors',async()=>{const r=runtime();await r.settle();r.els.get('pillShell').getBoundingClientRect=()=>({left:100,top:100,width:160,height:38});await r.settings({collapsed:true,colorOverrides:{track:'#123456',ring:'#abcdef'}});assert.equal(r.els.get('pillRingSvg').attrs.viewBox,'0 0 160 38');assert.equal(r.els.get('pillRingProgress').attrs['stroke-dashoffset'],r.els.get('ringProgress').attrs['stroke-dashoffset']);assert.equal(r.els.get('pillRingTrack').attrs.visibility,'visible');assert.equal(r.context.document.createElement().style['--orb-track'],r.context.LimitLiveCore.gray('#123456'));r.set('a1','u1',65);await r.advance(30000);assert.equal(r.els.get('pillRingProgress').attrs['stroke-dashoffset'],'65');await r.settings({track:false});assert.equal(r.els.get('pillRingTrack').attrs.visibility,'hidden')});
test('foreground changes publish even when the cached usage snapshot is unchanged',async()=>{const r=runtime();await r.settle();const before=r.requests.filter(r=>r.message?.type==='limit-live-snapshot').length;r.context.document.hasFocus=()=>false;await r.advance(15000);const messages=r.requests.filter(r=>r.message?.type==='limit-live-snapshot');assert.equal(messages.length,before+1);assert.equal(messages.at(-1).message.foreground,false)});

test('a credit expiry bypasses the five-minute detail cache once without repeated expiry requests',async()=>{
 const r=runtime({resetCount:1,resetExpiry:1800000060000});await r.settle();
 const count=()=>r.requests.filter(r=>r.url?.endsWith('/rate-limit-reset-credits')).length;
 assert.equal(count(),1);await r.advance(30000);assert.equal(count(),1);
 await r.advance(30000);assert.equal(count(),2);await r.advance(30000);assert.equal(count(),2);
 r.els.get('orb').pointerenter();await r.advance(250);assert.match(r.els.get('orbTooltip').innerHTML,/data-tone="expired"/);
});
test('actual hover exposes available credit expiry without opening the extension popup',async()=>{
 const r=runtime({resetCount:1});await r.settle();r.els.get('orb').pointerenter();await r.advance(250);
 const html=r.els.get('orbTooltip').innerHTML;assert.match(html,/Full reset/);assert.match(html,/Expires in/);assert.match(html,/<time datetime=/);assert.doesNotMatch(html,/Last account reset/);assert.doesNotMatch(html,/private-credit-id/);
});

test('a native reset hint bypasses young usage and credit caches, then resumes normal caching',async()=>{
 const r=runtime({resetCount:1});await r.settle();r.set('a1','u1',0);r.message({type:'reset'});await r.advance(5000);
 assert.equal(r.els.get('orbPercent').textContent,'100%');assert.equal(r.requests.filter(x=>x.url?.endsWith('/wham/usage')).length,2);
 assert.equal(r.requests.filter(x=>x.url?.endsWith('/rate-limit-reset-credits')).length,2);
 r.message({type:'activity'});await r.advance(5000);assert.equal(r.requests.filter(x=>x.url?.endsWith('/wham/usage')).length,2);
});
test('spoofed native hints cannot supply percentages or bypass error backoff',async()=>{
 const r=runtime({failure:429});await r.settle();for(let i=0;i<20;i++)r.message({type:'reset',value:{remaining:100}});await r.advance(5000);
 assert.equal(r.requests.filter(x=>x.url?.endsWith('/wham/usage')).length,1);assert.doesNotMatch(r.els.get('orbPercent').textContent,/100%/);
});
test('keyboard tooltip dismissal with Escape resets after focus leaves so it can reopen',async()=>{
 const r=runtime();await r.settle();r.els.get('orb').focusin();await r.advance(250);
 assert.equal(r.els.get('orbTooltip').hidden,false);
 r.context.document.createElement().keydown({key:'Escape'});assert.equal(r.els.get('orbTooltip').hidden,true);
 r.els.get('orb').focusout();await r.advance(150);
 r.els.get('orb').focusin();await r.advance(250);assert.equal(r.els.get('orbTooltip').hidden,false);
});
test('unchanged 15s ticks skip redundant layout reflows and SVG attribute writes',async()=>{
 const r=runtime();await r.settle();
 const host=r.context.document.createElement(),ring=r.els.get('ringProgress');
 let rectReads=0,attrWrites=0;
 const origRect=host.getBoundingClientRect;host.getBoundingClientRect=()=>{rectReads++;return origRect.call(host)};
 const origAttr=ring.setAttribute;ring.setAttribute=(k,v)=>{attrWrites++;return origAttr.call(ring,k,v)};
 await r.advance(15000);
 assert.equal(rectReads,0);assert.equal(attrWrites,0);
});
test('repeated polls for the same account reuse the cached SHA-256 hash',async()=>{
 const r=runtime();let digests=0;
 const origDigest=r.context.crypto.subtle.digest;
 r.context.crypto.subtle.digest=async(...args)=>{digests++;return origDigest(...args)};
 await r.settle();assert.equal(digests,1);
 await r.advance(30000);assert.equal(digests,1);
 r.set('a2','u2',40);await r.advance(30000);assert.equal(digests,2);
});
test('five-hour mini widget appears automatically with independent adaptive color alerts and stays hidden for weekly-only accounts',async()=>{
 const single=runtime();await single.settle();
 const singleHost=single.context.document.createElement();
 assert.equal(singleHost.dataset.dual,'no');assert.equal(single.els.get('orbMini').hidden,true);assert.equal(single.els.get('orbTag').hidden,true);assert.equal(single.els.get('pillMiniShell').hidden,true);
 const dual=runtime({fiveHourUsed:80});await dual.settle();
 const host=dual.context.document.createElement();
 assert.equal(host.dataset.dual,'yes');assert.equal(dual.els.get('orbMini').hidden,false);assert.equal(dual.els.get('orbTag').hidden,false);
 assert.equal(dual.els.get('orbPercent').textContent,'80%');assert.equal(dual.els.get('orbMiniPercent').textContent,'20%');
 assert.equal(dual.els.get('orbTag').textContent,'7d');assert.equal(dual.els.get('orbMiniTag').textContent,'5h');
 assert.equal(dual.els.get('orb').dataset.tone,'normal');assert.equal(dual.els.get('orbMini').dataset.tone,'warning');
 assert.equal(dual.els.get('orb').dataset.glow,'no');assert.equal(dual.els.get('orbMini').dataset.glow,'no');
 assert.equal(host.style['--orb-ring'],'#ededed');assert.equal(host.style['--mini-ring'],'#f2b549');
 dual.setFiveHour(95);await dual.advance(30000);
 assert.equal(dual.els.get('orbMiniPercent').textContent,'5%');assert.equal(dual.els.get('orbMini').dataset.tone,'critical');assert.equal(host.style['--mini-ring'],'#ff6b78');assert.equal(dual.els.get('orb').dataset.tone,'normal');
 await dual.settings({glow:true});
 assert.equal(dual.els.get('orb').dataset.glow,'yes');assert.equal(dual.els.get('orbMini').dataset.glow,'yes');
 await dual.settings({glow:false});
 assert.equal(dual.els.get('orbMini').dataset.glow,'no');
 dual.setFiveHour(100);await dual.advance(30000);
 assert.equal(dual.els.get('orbMini').dataset.zero,'yes');assert.equal(dual.els.get('orbMini').dataset.tone,'critical');
 await dual.settings({language:'ru',widgetLayout:'column'});
 assert.equal(dual.els.get('orbTag').textContent,'7д');assert.equal(dual.els.get('orbMiniTag').textContent,'5ч');assert.equal(host.dataset.layout,'column');
 await dual.settings({showFiveHour:false});
 assert.equal(host.dataset.dual,'no');assert.equal(dual.els.get('orbMini').hidden,true);assert.equal(dual.els.get('orbTag').hidden,true);
});
test('pill mode renders companion five-hour pill with independent ring and expands on click',async()=>{
 const r=runtime({fiveHourUsed:75});await r.settle();
 r.els.get('pillShell').getBoundingClientRect=()=>({left:100,top:100,width:140,height:36});
 r.els.get('pillMiniShell').getBoundingClientRect=()=>({left:246,top:100,width:84,height:32});
 await r.settings({collapsed:true});
 assert.equal(r.els.get('pillMiniShell').hidden,false);assert.match(r.els.get('pillMini').textContent,/5h · 25%/);
 assert.equal(r.els.get('pillMiniShell').dataset.tone,'warning');assert.equal(r.els.get('pillShell').dataset.tone,'normal');
 assert.equal(r.els.get('pillMiniRingProgress').attrs['stroke-dashoffset'],'75');
 r.els.get('pillMini').onclick();await r.settle();
 assert.equal(r.storage.limitLiveSettings.collapsed,false);
});
test('clicking an orb pins tooltip open immediately and Escape dismisses it',async()=>{
 const r=runtime({fiveHourUsed:85});await r.settle();
 r.els.get('orbMini').pointerdown({clientX:10,clientY:10});
 r.els.get('orbMini').pointerup({clientX:10,clientY:10});
 assert.equal(r.els.get('orbTooltip').hidden,false);
 assert.match(r.els.get('orbTooltip').innerHTML,/5 hours/);
 assert.match(r.els.get('orbTooltip').innerHTML,/data-tone="warning"/);
 r.els.get('orbMini').pointerleave();await r.advance(200);
 assert.equal(r.els.get('orbTooltip').hidden,false);
 r.context.document.createElement().keydown({key:'Escape'});
 assert.equal(r.els.get('orbTooltip').hidden,true);
});
test('shared cluster tooltip stays steady across orb focus transitions and period tags can be hidden',async()=>{
 const r=runtime({fiveHourUsed:70});await r.settle();
 r.els.get('orbCluster').focusin();await r.advance(250);
 assert.equal(r.els.get('orbTooltip').hidden,false);
 r.els.get('orbCluster').focusout({relatedTarget:r.els.get('orbMini')});await r.advance(200);
 assert.equal(r.els.get('orbTooltip').hidden,false);
 assert.equal(r.els.get('orbTag').hidden,false);assert.equal(r.els.get('orbMiniTag').hidden,false);
 await r.settings({showPeriodTags:false});
 assert.equal(r.els.get('orbMini').hidden,false);assert.equal(r.els.get('orbTag').hidden,true);assert.equal(r.els.get('orbMiniTag').hidden,true);
});
test('used metric mode, custom alert thresholds, and keyboard Enter tooltip pin work live on page',async()=>{
 const r=runtime({fiveHourUsed:75});await r.settle();
 await r.settings({metric:'used',warningAt:85,criticalAt:15});
 assert.equal(r.els.get('orbPercent').textContent,'20%');
 assert.equal(r.els.get('orbMiniPercent').textContent,'75%');
 assert.equal(r.els.get('orb').dataset.tone,'warning');
 assert.equal(r.els.get('orbMini').dataset.tone,'warning');
 assert.equal(r.els.get('ringProgress').attrs['stroke-dashoffset'],'80');
 r.els.get('orbCluster').keydown({key:'Enter',preventDefault(){}});
 assert.equal(r.els.get('orbTooltip').hidden,false);
 assert.match(r.els.get('orbTooltip').innerHTML,/20% <small>used<\/small>/);
 r.els.get('orbCluster').keydown({key:'Enter',preventDefault(){}});
 assert.equal(r.els.get('orbTooltip').hidden,true);
 await r.settings({warningAt:0,criticalAt:0});
 assert.equal(r.els.get('orb').dataset.tone,'normal');
});
test('focus moving into tooltip keeps it open and Escape restores focus to active orb',async()=>{
 const r=runtime();await r.settle();
 const tip=r.els.get('orbTooltip'),orb=r.els.get('orb'),cluster=r.els.get('orbCluster');
 let focused=null;orb.focus=()=>{focused=orb};orb.matches=sel=>sel.includes('[tabindex]');
 const tipLink={id:'tipLink'};
 const origContains=tip.contains;tip.contains=node=>node===tipLink||origContains?.call(tip,node);
 cluster.focusin({target:orb});await r.advance(250);
 assert.equal(tip.hidden,false);
 cluster.focusout({relatedTarget:tipLink});tip.focusin();await r.advance(200);
 assert.equal(tip.hidden,false);
 r.context.document.createElement().keydown({key:'Escape'});
 assert.equal(tip.hidden,true);assert.equal(focused,orb);
 tip.contains=origContains;
});
test('non-persisted pagehide disconnects observer and stops polling timers cleanly',async()=>{
 const r=runtime();await r.settle();
 const before=r.requests.filter(x=>x.url?.endsWith('/wham/usage')).length;
 r.pagehide({persisted:true});
 assert.equal(r.hasListener('message'),true);
 await r.advance(60000);
 assert.equal(r.requests.filter(x=>x.url?.endsWith('/wham/usage')).length,before);
 r.pagehide({persisted:false});
 assert.equal(r.hasListener('message'),false);
 assert.equal(r.hasListener('pagehide'),false);
 await r.advance(60000);
 assert.equal(r.requests.filter(x=>x.url?.endsWith('/wham/usage')).length,before);
});

test('content sends the verified digest separately, rotates on a workspace switch and never caches identities',async()=>{
  const r=runtime({resetCount:1});await r.settle();
  const messages=()=>r.requests.filter(x=>x.message).map(x=>x.message);
  const first=messages().at(-1);
  assert.match(first.profileKey,/^[a-f0-9]{64}$/);
  assert.ok(!JSON.stringify(first.state).includes(first.profileKey));
  r.set('private-workspace','private-login',60);r.resetCount(0);await r.advance(30000);
  const second=messages().at(-1);
  assert.match(second.profileKey,/^[a-f0-9]{64}$/);
  assert.notEqual(first.profileKey,second.profileKey);
  assert.equal(second.state.usage.resets.available,0);
  assert.equal(second.state.usage.windows[0].remaining,40);
  assert.ok(messages().filter(x=>!x.state.usage).every(x=>!x.profileKey));
  assert.equal(Object.keys(r.storage.limitLiveCache).length,2);
  assert.doesNotMatch(JSON.stringify([messages(),r.storage]),/private-|accountSuffix|accessToken|@/);
  r.failure(500);await r.advance(30000);
  assert.equal(messages().at(-1).state.status,'offline');
  assert.equal(messages().at(-1).profileKey,second.profileKey);
});
test('incognito content returns live limits to its own tab without reusing disk cache or sending profile keys',async()=>{
  const r=runtime();r.context.chrome.extension={inIncognitoContext:true};await r.settle();
  assert.equal(r.storage.limitLiveCache,undefined);
  const snapshot=r.requests.filter(x=>x.message).at(-1).message;
  assert.equal(snapshot.profileKey,undefined);
  assert.equal(snapshot.state.usage.windows[0].remaining,80);
});

test('repeated fixture polls switch from the per-window average to measured pace, isolate accounts and discard refunds',async()=>{
  const r=runtime(),original=r.context.fetch,start=1800000000000;
  let spent=20;
  r.context.fetch=async(url,params)=>{
    if(!url.endsWith('/usage'))return original(url,params);
    const payload={plan_type:'plus',active_model:'gpt-6.3-astra',speed_multiplier:1.5,combined_pool:{
      weekly:{used_percent:spent,reset_at:start+48*3600000},
      five_hour:{used_percent:spent*2,reset_at:start+3*3600000}
    }};
    return {ok:true,headers:new Headers({'content-type':'application/json'}),json:async()=>payload};
  };
  await r.settle();
  const recent=()=>r.requests.filter(x=>x.message?.state?.usage).at(-1).message.state.usage.windows;
  for(let i=1;i<=10;i++){spent=20+i;await r.advance(30000);}
  let [week,short]=recent();
  assert.equal(week.recentRate,120);assert.equal(short.recentRate,240);
  assert.equal(week.remaining,70);assert.equal(short.remaining,40);
  r.set('other-workspace','u1',0);spent=33;await r.advance(30000);
  assert.equal(recent()[0].recentRate,undefined);
  r.set('a1','u1',0);spent=32;await r.advance(30000);
  assert.equal(recent()[0].recentRate,120);
  spent=2;await r.advance(30000);
  assert.ok(recent().every(w=>w.recentRate===undefined));
  assert.equal(Object.keys(r.storage.limitLiveCache).length,2);
});
