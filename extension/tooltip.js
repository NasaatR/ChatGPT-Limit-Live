/* Hover/focus details are rendered only while open and never change drag bounds. */
(()=>{
'use strict';
class HoverDetails {
  constructor(host,targets,tip,state,settings,pinTargets=[]){
    this.host=host;this.targets=targets;this.tip=tip;this.state=state;this.settings=settings;this.open=false;this.pinned=false;this.tip.hidden=true;this.hovered=false;this.dismissed=false;this.active=targets[0];this.showTimer=null;this.hideTimer=null;this.posFrame=null;this.listening=false;this.lastLeft='';this.lastTop='';this.markup='';this.cleanups=[];
    const on=(node,type,fn,opts)=>{node.addEventListener?.(type,fn,opts);this.cleanups.push(()=>node.removeEventListener?.(type,fn,opts));};
    const pinSet=new Set(pinTargets);
    for(const target of targets){
      let down=null;
      on(target,'pointerenter',()=>{this.hovered=true;this.dismissed=false;this.active=target;this.schedule()});
      on(target,'pointerleave',()=>{this.hovered=false;this.dismissed=false;if(!this.pinned)this.scheduleHide()});
      on(target,'focusin',()=>{this.active=target;this.schedule()});
      on(target,'focusout',e=>{if(e?.relatedTarget&&target.contains?.(e.relatedTarget))return;this.dismissed=false;if(!this.pinned)this.scheduleHide()});
      on(target,'pointerdown',e=>{down=pinSet.has(target)?{x:e?.clientX??0,y:e?.clientY??0}:null;if(!this.pinned)this.hide()});
      on(target,'pointerup',e=>{
        if(down&&Math.hypot((e?.clientX??down.x)-down.x,(e?.clientY??down.y)-down.y)<3&&this.host.dataset.dragging!=='yes'){
          down=null;this.active=target;this.dismissed=false;
          if(this.pinned&&this.open){this.hide();}
          else if(this.allowed()){this.pinned=true;this.showNow();}
          return;
        }
        down=null;if(this.hovered&&!this.pinned)this.schedule();
      });
      if(pinSet.has(target)){
        on(target,'keydown',e=>{
          if(e.key!=='Enter'&&e.key!==' ')return;
          if(e.target?.matches?.('button,a,input,select,textarea,summary'))return;
          e.preventDefault();this.active=target;this.dismissed=false;
          if(this.pinned&&this.open)this.hide();
          else if(this.allowed()){this.pinned=true;this.showNow();}
        });
      }
    }
    on(tip,'pointerenter',()=>{clearTimeout(this.hideTimer);this.hideTimer=null});
    on(tip,'pointerleave',()=>{if(!this.pinned)this.scheduleHide()});
    on(host,'keydown',e=>{if(e.key==='Escape'&&(this.open||this.showTimer!==null)){this.dismissed=true;this.hide();e.stopPropagation?.()}});
    this.onOutside=e=>{if(!this.pinned)return;const path=e?.composedPath?.()||[e?.target];if(!path.includes(this.host))this.hide();};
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
    document[method]?.('pointerdown',this.onOutside,true);
  }
  cancelPosFrame(){if(this.posFrame!==null&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(this.posFrame);this.posFrame=null;}
  allowed(){const cfg=this.settings();return cfg.tooltip&&!cfg.hidden&&!this.dismissed&&this.host.dataset.dragging!=='yes';}
  showNow(){clearTimeout(this.showTimer);clearTimeout(this.hideTimer);this.showTimer=null;this.hideTimer=null;if(!this.allowed())return;this.open=true;this.tip.hidden=false;this.bindViewport(true);this.update();}
  schedule(){clearTimeout(this.hideTimer);this.hideTimer=null;if(!this.allowed())return;if(this.open){this.update();return;}if(this.showTimer!==null)return;this.showTimer=setTimeout(()=>{this.showTimer=null;if(!this.allowed())return;this.open=true;this.tip.hidden=false;this.bindViewport(true);this.update()},this.settings().tooltipDelay);}
  scheduleHide(){clearTimeout(this.showTimer);this.showTimer=null;clearTimeout(this.hideTimer);this.hideTimer=setTimeout(()=>this.hide(),140);}
  hide(){clearTimeout(this.showTimer);clearTimeout(this.hideTimer);this.showTimer=null;this.hideTimer=null;this.cancelPosFrame();this.pinned=false;this.open=false;this.tip.hidden=true;this.bindViewport(false);}
  update(){if(!this.open)return;if(!this.allowed()){this.hide();return;}const markup=globalThis.LimitLiveUI.tooltipHTML(this.state(),this.settings());if(markup!==this.markup){this.tip.innerHTML=markup;this.markup=markup;}this.position();}
  position(){if(!this.open)return;const view=window.visualViewport;const viewport={width:view?.width||window.innerWidth,height:view?.height||window.innerHeight,x:view?.offsetLeft||0,y:view?.offsetTop||0};const r=this.tip.getBoundingClientRect(),p=globalThis.LimitLiveCore.tooltipPlace(this.active.getBoundingClientRect(),{width:r.width,height:r.height},viewport);const left=p.x+'px',top=p.y+'px';if(left!==this.lastLeft){this.lastLeft=left;this.tip.style.setProperty('left',left);}if(top!==this.lastTop){this.lastTop=top;this.tip.style.setProperty('top',top);}}
  destroy(){this.dismissed=true;this.hide();for(const off of this.cleanups)off();this.cleanups.length=0;}
}
globalThis.LimitLiveTooltip=HoverDetails;
})();
