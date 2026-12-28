const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const C=require('../extension/core.js');
function fixture(raf=false){const style={},events={},handleEvents={},frames=new Map();let frameId=0,styleWrites=0;let cfg=C.settings(),writes=0;const host={dataset:{},style:{setProperty:(k,v)=>{styleWrites++;style[k]=v}},getBoundingClientRect:()=>({left:parseFloat(style.left)||0,top:parseFloat(style.top)||0,width:300,height:240})};const handle={addEventListener:(name,fn)=>handleEvents[name]=fn,setPointerCapture(){},releasePointerCapture(){}};const win={innerWidth:800,innerHeight:600,addEventListener:(n,f)=>events[n]=f,removeEventListener(){}};const ctx=vm.createContext({LimitLiveCore:C,window:win,...(raf?{requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId},cancelAnimationFrame:id=>frames.delete(id)}:{})});vm.runInContext(fs.readFileSync(__dirname+'/../extension/layout.js','utf8'),ctx);const layout=new ctx.LimitLiveLayout(host,[handle],()=>cfg,(patch,persist)=>{cfg=C.settings({...cfg,...patch});if(persist)writes++});layout.update();const fire=(name,values)=>handleEvents[name]({button:0,isPrimary:true,pointerId:1,clientX:500,clientY:360,preventDefault(){},...values});return {layout,style,host,win,events,fire,frames,styleWrites:()=>styleWrites,read:()=>cfg,writes:()=>writes};}
test('drag beyond the screen clamps on release and persists only once',()=>{const r=fixture();r.fire('pointerdown',{});r.fire('pointermove',{clientX:-5000,clientY:5000});assert.equal(r.style.left,'12px');assert.equal(r.style.top,'348px');assert.equal(r.writes(),0);r.fire('pointerup',{});assert.equal(r.writes(),1);assert.deepEqual(r.read().point,{x:0,y:1})});
test('resize repositions an existing dragged widget within the smaller window',()=>{const r=fixture();r.fire('pointerdown',{});r.fire('pointermove',{clientX:900,clientY:900});r.fire('pointerup',{});r.win.innerWidth=340;r.win.innerHeight=300;r.events.resize();assert.equal(r.style.left,'28px');assert.equal(r.style.top,'48px')});
test('keyboard movement and Home docking are available',()=>{const r=fixture();r.fire('keydown',{key:'ArrowLeft',shiftKey:false});assert.equal(r.style.left,'478px');assert.equal(r.writes(),1);r.fire('keydown',{key:'Home'});assert.equal(r.read().point,null);assert.equal(r.style.left,'488px')});
test('physical widget keys ignore composition, repeats, editing, modifiers and open dialogs',()=>{
  const r=fixture();
  for(const extra of [{isComposing:true},{keyCode:229},{repeat:true},{ctrlKey:true},{metaKey:true},{altKey:true},
    {defaultPrevented:true},{target:{isContentEditable:true}},{target:{ownerDocument:{querySelector:()=>({})}}}]){
    r.fire('keydown',{code:'ArrowLeft',key:'ArrowLeft',...extra});
  }
  assert.equal(r.writes(),0);
  r.fire('keydown',{code:'ArrowLeft',key:'ф',shiftKey:true});
  assert.equal(r.style.left,'448px');
  r.fire('keydown',{code:'Home',key:'д'});
  assert.equal(r.read().point,null);
  assert.equal(r.writes(),2);
});
test('pointer cancellation restores the saved position',()=>{const r=fixture();r.fire('pointerdown',{});r.fire('pointermove',{clientX:200,clientY:200});r.fire('pointercancel',{});assert.equal(r.read().point,null);assert.equal(r.style.left,'488px');assert.equal(r.writes(),0)});

test('dragging does not intercept an interactive descendant',()=>{const r=fixture();r.fire('pointerdown',{target:{matches:()=>true}});r.fire('pointermove',{clientX:-5000,clientY:4000});r.fire('pointerup',{});assert.equal(r.style.left,'488px');assert.equal(r.writes(),0)});
test('rapid pointer moves are coalesced and the final point is flushed on release',()=>{const r=fixture(true);r.fire('pointerdown',{});r.fire('pointermove',{clientX:100});r.fire('pointermove',{clientX:200});assert.equal(r.frames.size,1);assert.equal(r.style.left,'488px');r.fire('pointerup',{});assert.equal(r.style.left,'188px');assert.equal(r.frames.size,0);assert.equal(r.writes(),1)});
test('unchanged position does not produce repeated style writes',()=>{const r=fixture();const before=r.styleWrites();r.layout.update();r.layout.update();assert.equal(r.styleWrites(),before)});
test('rapid resize events coalesce in rAF and destroy detaches listeners',()=>{
  let removedHandle=0,removedWin=0;
  const style={},events={},handleEvents={},frames=new Map();let frameId=0,reads=0;let cfg=C.settings();
  const host={dataset:{},style:{setProperty:(k,v)=>style[k]=v},getBoundingClientRect:()=>{reads++;return {left:parseFloat(style.left)||0,top:parseFloat(style.top)||0,width:300,height:240}}};
  const handle={addEventListener:(name,fn)=>handleEvents[name]=fn,removeEventListener:()=>{removedHandle++},setPointerCapture(){},releasePointerCapture(){}};
  const win={innerWidth:800,innerHeight:600,addEventListener:(n,f)=>events[n]=f,removeEventListener:()=>{removedWin++}};
  const ctx=vm.createContext({LimitLiveCore:C,window:win,requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId},cancelAnimationFrame:id=>frames.delete(id)});
  vm.runInContext(fs.readFileSync(__dirname+'/../extension/layout.js','utf8'),ctx);
  const layout=new ctx.LimitLiveLayout(host,[handle],()=>cfg,patch=>{cfg=C.settings({...cfg,...patch})});
  layout.update();const baseReads=reads;
  win.innerWidth=600;events.resize();win.innerWidth=500;events.resize();
  assert.equal(frames.size,1);assert.equal(reads,baseReads);
  for(const fn of [...frames.values()]){frames.clear();fn();}
  assert.equal(reads,baseReads+1);assert.equal(style.left,'188px');
  events.resize();assert.equal(frames.size,1);
  layout.destroy();
  assert.equal(frames.size,0);assert.ok(removedHandle>=6);assert.equal(removedWin,1);
});
