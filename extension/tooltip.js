/* Hover/focus details are rendered only while open and never change drag bounds. */
(()=>{
'use strict';
const C=globalThis.LimitLiveCore;
class HoverDetails {
  constructor(host,targets,tip,state,settings,pinTargets=[]){
    this.host=host;this.targets=targets;this.tip=tip;this.state=state;this.settings=settings;this.open=false;this.pinned=false;this.tip.hidden=true;this.hovered=false;this.dismissed=false;this.tipFocused=false;this.lastFocus=null;this.active=targets[0];this.showTimer=null;this.hideTimer=null;this.posFrame=null;this.listening=false;this.lastLeft='';this.lastTop='';this.markup='';this.cleanups=[];
    const on=(node,type,fn,opts)=>{node.addEventListener?.(type,fn,opts);this.cleanups.push(()=>node.removeEventListener?.(type,fn,opts));};
    const pinSet=new Set(pinTargets);
    for(const target of targets){
      let down=null;
      // Closing an overlapping tip can itself synthesize pointerenter.
      // Only a real exit, an explicit activation or a focus exit rearms it.
      on(target,'pointerenter',()=>{this.hovered=true;this.active=target;this.schedule()});
      on(target,'pointerleave',()=>{this.hovered=false;this.dismissed=false;if(!this.pinned)this.scheduleHide()});
      on(target,'focusin',e=>{this.active=target;this.lastFocus=e?.target&&target.contains?.(e.target)?e.target:null;this.schedule()});
      on(target,'focusout',e=>{if(e?.relatedTarget&&(target.contains?.(e.relatedTarget)||this.tip.contains?.(e.relatedTarget)))return;this.dismissed=false;if(!this.pinned)this.scheduleHide()});
      on(target,'pointerdown',e=>{
        down=pinSet.has(target)&&(e?.button??0)===0&&e?.isPrimary!==false?
          {id:e?.pointerId,x:e?.clientX??0,y:e?.clientY??0}:null;
        if(!this.pinned)this.hide();
      });
      on(target,'pointermove',e=>{
        if(down&&e.pointerId===down.id&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>=3)down=null;
      });
      on(target,'pointercancel',()=>{down=null;this.hide()});
      on(target,'pointerup',e=>{
        if(down&&down.id===e?.pointerId&&Math.hypot((e?.clientX??down.x)-down.x,(e?.clientY??down.y)-down.y)<3&&this.host.dataset.dragging!=='yes'){
          down=null;this.active=target;this.lastFocus=e?.target&&target.contains?.(e.target)?e.target:null;this.dismissed=false;
          if(this.pinned&&this.open){this.hide();}
          else if(this.allowed()){this.pinned=true;this.showNow();}
          return;
        }
        down=null;if(this.hovered&&!this.pinned)this.schedule();
      });
      if(pinSet.has(target)){
        on(target,'keydown',e=>{
          if(!['Enter','Space'].includes(C.shortcutCode(e)))return;
          if(e.target?.matches?.('button,a,input,select,textarea,summary'))return;
          e.preventDefault();this.active=target;this.lastFocus=e?.target&&target.contains?.(e.target)?e.target:null;this.dismissed=false;
          if(this.pinned&&this.open)this.hide();
          else if(this.allowed()){this.pinned=true;this.showNow();}
        });
      }
    }
    on(tip,'pointerenter',()=>{clearTimeout(this.hideTimer);this.hideTimer=null});
    on(tip,'pointerleave',()=>{if(!this.pinned)this.scheduleHide()});
    on(tip,'focusin',()=>{this.tipFocused=true;clearTimeout(this.hideTimer);this.hideTimer=null});
    on(tip,'focusout',e=>{if(!e?.relatedTarget||!tip.contains?.(e.relatedTarget))this.tipFocused=false;if(!this.open)return;if(e?.relatedTarget&&(tip.contains?.(e.relatedTarget)||targets.some(t=>t.contains?.(e.relatedTarget))))return;this.dismissed=false;if(!this.pinned)this.scheduleHide()});
    const dismiss=e=>{
      if(!(this.open||this.showTimer!==null)||C.shortcutCode(e)!=='Escape')return false;
      this.dismissed=true;this.hide(true);return true;
    };
    on(host,'keydown',e=>{if(dismiss(e)){e.preventDefault?.();e.stopPropagation?.();}});
    this.onOutside=e=>{if(!this.pinned)return;const path=e?.composedPath?.()||[e?.target];if(!path.includes(this.host))this.hide();};
    this.onDocEscape=e=>{if(e.code==='Escape'||e.key==='Escape')dismiss(e);};
    this.schedulePosition=()=>{
      if(!this.open)return;
      if(typeof requestAnimationFrame==='function'){
        if(this.posFrame===null)this.posFrame=requestAnimationFrame(()=>{this.posFrame=null;this.position();});
      }else this.position();
    };
  }
  bindViewport(active){
    if(this.listening===active)return;this.listening=active;
    const method=active?'addEventListener':'removeEventListener';
    window[method]?.('resize',this.schedulePosition);window.visualViewport?.[method]?.('resize',this.schedulePosition);window.visualViewport?.[method]?.('scroll',this.schedulePosition);
    document[method]?.('pointerdown',this.onOutside,true);document[method]?.('keydown',this.onDocEscape);
  }
  cancelPosFrame(){if(this.posFrame!==null&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(this.posFrame);this.posFrame=null;}
  allowed(){const cfg=this.settings();return cfg.tooltip&&!cfg.hidden&&!this.dismissed&&this.host.dataset.dragging!=='yes';}
  showNow(){clearTimeout(this.showTimer);clearTimeout(this.hideTimer);this.showTimer=null;this.hideTimer=null;if(!this.allowed())return;this.open=true;this.tip.hidden=false;this.bindViewport(true);this.update();}
  schedule(){clearTimeout(this.hideTimer);this.hideTimer=null;if(!this.allowed())return;if(this.open){this.update();return;}if(this.showTimer!==null)return;this.showTimer=setTimeout(()=>{this.showTimer=null;if(!this.allowed())return;this.open=true;this.tip.hidden=false;this.bindViewport(true);this.update()},this.settings().tooltipDelay);}
  scheduleHide(){
    if(this.tipFocused)return;
    clearTimeout(this.showTimer);this.showTimer=null;clearTimeout(this.hideTimer);
    this.hideTimer=setTimeout(()=>this.hide(),140);
  }
  hide(restoreFocus=false){
    const returnFocus=restoreFocus&&this.tipFocused;
    clearTimeout(this.showTimer);clearTimeout(this.hideTimer);this.showTimer=null;this.hideTimer=null;this.cancelPosFrame();this.pinned=false;this.open=false;this.tipFocused=false;this.tip.hidden=true;this.bindViewport(false);this.tip.scrollTop=0;
    if(returnFocus){const target=(this.lastFocus&&this.lastFocus.isConnected!==false?this.lastFocus:null)||(this.active?.matches?.('[tabindex]')?this.active:this.active?.querySelector?.('[tabindex="0"]:not([hidden])'));target?.focus?.({preventScroll:true});}
  }
  update(){if(!this.open)return;if(!this.allowed()){this.hide();return;}const markup=globalThis.LimitLiveUI.tooltipHTML(this.state(),this.settings());if(markup!==this.markup){
      const hadFocus=this.tipFocused,scroll=this.tip.scrollTop;
      this.tip.innerHTML=markup;this.markup=markup;
      if(hadFocus)this.tip.querySelector?.('.tip-usage')?.focus?.({preventScroll:true});
      this.tip.scrollTop=scroll;
    }this.position();}
  position(){
    if(!this.open)return;
    const view=window.visualViewport;
    const viewport={width:view?.width||window.innerWidth,height:view?.height||window.innerHeight,x:view?.offsetLeft||0,y:view?.offsetTop||0};
    // Leave the focused widget visible. Scroll the card on short viewports.
    const rect=this.active.getBoundingClientRect();
    const above=rect.top-viewport.y-22;
    const below=viewport.y+viewport.height-rect.top-rect.height-22;
    const vertical=Math.floor(Math.max(above,below));
    const maxHeight=Math.min(viewport.height-24,Math.max(112,vertical))+'px';
    if(maxHeight!==this.lastHeight){this.lastHeight=maxHeight;this.tip.style.setProperty('max-height',maxHeight);}
    const r=this.tip.getBoundingClientRect();
    const p=globalThis.LimitLiveCore.tooltipPlace(rect,{width:this.tip.offsetWidth||r.width,height:this.tip.offsetHeight||r.height},viewport);
    const left=p.x+'px',top=p.y+'px';
    if(left!==this.lastLeft){this.lastLeft=left;this.tip.style.setProperty('left',left);}
    if(top!==this.lastTop){this.lastTop=top;this.tip.style.setProperty('top',top);}
  }
  destroy(){this.dismissed=true;this.hide();for(const off of this.cleanups)off();this.cleanups.length=0;}
}
globalThis.LimitLiveTooltip=HoverDetails;
})();
