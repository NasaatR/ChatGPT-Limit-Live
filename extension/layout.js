(()=>{
'use strict';
const C=globalThis.LimitLiveCore;
class FloatingLayout {
  constructor(host,handles,read,write){
    this.host=host;this.read=read;this.write=write;this.drag=null;this.frame=null;this.resizeFrame=null;this.pending=null;this.clickUntil=0;this.styleCache={};this.stopped=false;this.cleanups=[];
    this.update=this.update.bind(this);
    this.scheduleUpdate=()=>{
      if(this.stopped)return;
      if(typeof requestAnimationFrame==='function'){
        if(this.resizeFrame===null)this.resizeFrame=requestAnimationFrame(()=>{this.resizeFrame=null;if(!this.stopped)this.update();});
      }else this.update();
    };
    const on=(node,type,fn,opts)=>{node.addEventListener(type,fn,opts);this.cleanups.push(()=>node.removeEventListener?.(type,fn,opts));};
    for(const handle of handles){
      on(handle,'pointerdown',event=>{
        if(this.stopped||event.button!==0||event.isPrimary===false||this.interactive(event,handle))return;
        const rect=host.getBoundingClientRect();this.drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:rect.left,top:rect.top,moved:false,original:this.read().point};
        // Capture on the inner pill when clicked so pointerup still dispatches
        // its native click. Events continue to bubble to the drag handle.
        const capture=event.target?.matches?.('[role="button"]')?event.target:handle;
        this.drag.capture=capture;
        try{capture.setPointerCapture(event.pointerId)}catch{}
        handle.focus?.({preventScroll:true});event.preventDefault();
      });
      on(handle,'pointermove',event=>{
        const d=this.drag;if(!d||d.id!==event.pointerId)return;
        const dx=event.clientX-d.x,dy=event.clientY-d.y;if(Math.hypot(dx,dy)<3&&!d.moved)return;
        d.moved=true;this.host.dataset.dragging='yes';this.pending={x:d.left+dx,y:d.top+dy};
        if(typeof requestAnimationFrame==='function'){if(this.frame===null)this.frame=requestAnimationFrame(()=>{this.frame=null;this.flush()})}else this.flush();
      });
      const finish=(event,cancel=false)=>{
        const d=this.drag;if(!d||d.id!==event.pointerId)return;
        if(cancel){this.pending=null;this.cancelFrame()}else this.flush();
        this.drag=null;this.host.dataset.dragging='no';
        try{d.capture.releasePointerCapture(event.pointerId)}catch{}
        if(cancel){this.write({point:d.original},false);this.update()}else if(d.moved){this.clickUntil=Date.now()+350;this.write({point:this.read().point},true);}
      };
      on(handle,'pointerup',e=>finish(e));on(handle,'pointercancel',e=>finish(e,true));on(handle,'lostpointercapture',e=>finish(e));
      on(handle,'click',event=>{if(Date.now()<this.clickUntil){this.clickUntil=0;event.preventDefault();event.stopImmediatePropagation?.();}},true);
      on(handle,'keydown',event=>{
        if(this.drag||this.interactive(event,handle))return;
        const code=C.shortcutCode(event,{move:true});
        if(code==='Home'){event.preventDefault();this.write({point:null},true);this.update();return;}
        const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[code];if(!dir)return;
        event.preventDefault();const rect=host.getBoundingClientRect(),step=event.shiftKey?40:10;this.move(rect.left+dir[0]*step,rect.top+dir[1]*step,true);
      });
    }
    window.addEventListener('resize',this.scheduleUpdate);window.visualViewport?.addEventListener('resize',this.scheduleUpdate);window.visualViewport?.addEventListener('scroll',this.scheduleUpdate);
    if(typeof ResizeObserver!=='undefined'){this.observer=new ResizeObserver(this.scheduleUpdate);this.observer.observe(host);}
  }
  interactive(event,handle){return (event.composedPath?.()||[event.target]).some(node=>node&&node!==handle&&node.matches?.('button,a,input,select,textarea,summary,[contenteditable=true]'));}
  cancelFrame(){if(this.frame!==null&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(this.frame);this.frame=null;}
  cancelResizeFrame(){if(this.resizeFrame!==null&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(this.resizeFrame);this.resizeFrame=null;}
  flush(){this.cancelFrame();if(!this.pending)return;const p=this.pending;this.pending=null;this.move(p.x,p.y,false);}
  css(key,value){if(this.styleCache[key]===value)return;this.styleCache[key]=value;this.host.style.setProperty(key,value);}
  viewport(){const v=window.visualViewport;return {width:v?.width||window.innerWidth,height:v?.height||window.innerHeight,x:v?.offsetLeft||0,y:v?.offsetTop||0};}
  size(){const r=this.host.getBoundingClientRect();return {width:r.width,height:r.height};}
  update(){
    if(this.stopped)return;
    const v=this.viewport();this.css('--viewport-w',v.width+'px');this.css('--viewport-h',v.height+'px');
    const cfg=this.read();const p=C.place(cfg.point||{x:cfg.position==='left'?0:1,y:1},this.size(),v);
    this.css('left',p.x+'px');this.css('top',p.y+'px');this.css('right','auto');this.css('bottom','auto');
  }
  move(x,y,persist){this.write({point:C.anchor({x,y},this.size(),this.viewport())},persist);this.update();}
  destroy(){this.stopped=true;this.drag=null;this.pending=null;this.cancelFrame();this.cancelResizeFrame();this.observer?.disconnect();for(const off of this.cleanups)off();this.cleanups.length=0;window.removeEventListener('resize',this.scheduleUpdate);window.visualViewport?.removeEventListener('resize',this.scheduleUpdate);window.visualViewport?.removeEventListener('scroll',this.scheduleUpdate);}
}
globalThis.LimitLiveLayout=FloatingLayout;
})();
