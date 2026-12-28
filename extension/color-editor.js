/* Inline color controls: no OS picker, implicit modal state or HTML replacement. */
(()=>{
'use strict';
const C=globalThis.LimitLiveCore,UI=globalThis.LimitLiveUI,t=UI.t;
class ColorEditor {
  constructor(root,getSettings,save,flush,error,cancelDebounce,clearValidationError){
    this.root=root;this.els=new Map();this.q=id=>{let node=this.els.get(id);if(!node){node=root.getElementById(id);if(node)this.els.set(id,node);}return node;};
    this.getSettings=getSettings;this.save=save;this.flush=flush;this.error=error;this.cancelDebounce=cancelDebounce||(()=>{});
    this.clearValidationError=clearValidationError||(()=>this.error(''));
    this.key=null;this.picker=null;this.channelGuard=new Set();
    for(const key of C.COLOR_KEYS){
      this.q('color_'+key).onclick=()=>this.open(key);
      const resetBtn=this.q('resetColor_'+key);
      if(resetBtn)resetBtn.onclick=()=>this.resetOne(key);
      const input=this.q('hex_'+key);
      input.oninput=e=>{
        const raw=String(e.target.value||'').trim();
        if(/^#[0-9a-f]{6}$/i.test(raw)||/^rgb\(\s*\d{1,3}\s*(?:,|\s)\s*\d{1,3}\s*(?:,|\s)\s*\d{1,3}\s*\)$/i.test(raw))return this.commit(key,raw,120);
        if(!raw||/^(#[0-9a-f]{0,6}|rgb\(?[\d,\s]*)$/i.test(raw)){input.setAttribute('aria-invalid','false');this.error('');}
      };
      input.onchange=e=>{const normalized=C.color(e.target.value),result=this.commit(key,e.target.value);if(normalized)e.target.value=normalized;return result;};
      input.onkeydown=e=>{
        const code=C.shortcutCode(e,{field:true});
        if(code==='Enter'){e.preventDefault();const normalized=C.color(input.value);if(normalized){input.value=normalized;this.commit(key,normalized);return this.close();}return this.commit(key,input.value);}
        if(code==='Escape'){
          const effective=UI.effectiveColors(this.getSettings())[key];
          const wasInvalid=input.getAttribute?.('aria-invalid')==='true';
          if(!wasInvalid&&C.color(input.value)===effective)return;
          e.preventDefault();e.stopPropagation?.();
          input.value=effective;
          input.setAttribute?.('aria-invalid','false');
          if(wasInvalid)this.clearValidationError();
        }
      };
    }
    for(const [i,channel] of ['R','G','B'].entries()){
      const slider=this.q('color'+channel);
      const num=this.q('color'+channel+'Number');
      const applyChannel=(raw,delay=0)=>{
        if(!this.key)return Promise.resolve(false);
        const n=Number(raw);if(!Number.isInteger(n)||n<0||n>255)return Promise.resolve(false);
        const rgb=UI.effectiveColors(this.getSettings())[this.key].slice(1).match(/../g);rgb[i]=n.toString(16).padStart(2,'0');
        return this.commit(this.key,'#'+rgb.join(''),delay);
      };
      slider.onpointerdown=()=>this.channelGuard.delete(channel);
      slider.onkeydown=e=>{
        const code=C.shortcutCode(e,{field:true});
        if(['Delete','Backspace'].includes(code)){e.preventDefault();return this.resetChannel(i,channel);}
        if(code)this.channelGuard.delete(channel);
      };
      slider.setAttribute?.('aria-keyshortcuts','Delete');
      const afterReset=()=>{
        if(!this.key||!this.channelGuard.has(channel))return false;
        const hex=UI.effectiveColors(this.getSettings())[this.key];
        slider.value=String(parseInt(hex.slice(1+i*2,3+i*2),16));
        return true;
      };
      slider.oninput=e=>{if(!afterReset())return applyChannel(e.target.value,120);};
      slider.onchange=()=>afterReset()?Promise.resolve(false):this.flush();
      slider.ondblclick=()=>this.resetChannel(i,channel);
      if(num){
        num.oninput=e=>{
          const raw=String(e.target.value).trim(),n=Number(raw);
          if(!raw){num.setAttribute?.('aria-invalid','false');this.error('');return Promise.resolve(false);}
          if(Number.isInteger(n)&&n>=0&&n<=255){num.setAttribute?.('aria-invalid','false');this.error('');return applyChannel(n,120);}
          return Promise.resolve(false);
        };
        num.onchange=e=>{
          const raw=String(e.target.value).trim(),n=Number(raw);
          if(!raw||!Number.isInteger(n)||n<0||n>255){num.setAttribute?.('aria-invalid','true');this.error(`${t.invalidValue}: 0–255`);return Promise.resolve(false);}
          num.setAttribute?.('aria-invalid','false');this.error('');return applyChannel(n,0);
        };
        num.onkeydown=e=>{
          const code=C.shortcutCode(e,{field:true});
          if(code==='Enter'){e.preventDefault();return num.onchange(e);}
          if(code==='Escape'&&this.key){
            const current=parseInt(UI.effectiveColors(this.getSettings())[this.key].slice(1+i*2,3+i*2),16);
            const raw=String(num.value).trim(),n=Number(raw);
            const wasInvalid=num.getAttribute?.('aria-invalid')==='true';
            if(!wasInvalid&&raw&&Number.isInteger(n)&&n===current)return;
            e.preventDefault();e.stopPropagation?.();
            num.value=String(current);
            num.setAttribute?.('aria-invalid','false');
            if(wasInvalid)this.clearValidationError();
          }
        };
        num.addEventListener?.('wheel',e=>{if(this.root.activeElement===num)e.preventDefault();},{passive:false});
      }
    }
    UI.colorSamples.forEach((hex,i)=>this.q('colorSample'+i).onclick=()=>this.key&&this.commit(this.key,hex));
    this.q('colorDefault').onclick=()=>{if(!this.key)return;return this.resetOne(this.key);};
    this.q('colorDone').onclick=()=>this.close();
    this.q('colorEyeDropper').hidden=typeof globalThis.EyeDropper!=='function';
    this.q('colorEyeDropper').onclick=()=>this.pick();
    this.keydown=e=>{
      if(!this.key)return;
      const field=!!e.target?.closest?.('.slider-field,.color-item,.color-editor');
      if(C.shortcutCode(e,{field})==='Escape'){e.preventDefault();e.stopPropagation();this.close();}
    };
    root.addEventListener?.('keydown',this.keydown);
  }
  cancelPick(){
    if(!this.picker)return;
    this.picker.abort();this.picker=null;
    this.q('colorEyeDropper').disabled=false;
  }
  destroy(){this.key=null;this.cancelPick();this.els.clear();this.root.removeEventListener?.('keydown',this.keydown);}
  baseColor(key){
    const cfg=this.getSettings(),dark=cfg.theme==='system'?(globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches??true):cfg.theme!=='light';
    return C.palette(cfg.theme,dark)[key];
  }
  resetOne(key){
    this.error('');
    const colorOverrides={...this.getSettings().colorOverrides};
    if(!Object.prototype.hasOwnProperty.call(colorOverrides,key))return this.flush();
    this.cancelDebounce();
    delete colorOverrides[key];
    return this.save({colorOverrides});
  }
  resetChannel(index,channel){
    if(!this.key)return Promise.resolve(false);
    this.error('');
    this.channelGuard.add(channel);
    const baseHex=this.baseColor(this.key),baseRgb=baseHex.slice(1).match(/../g);
    const currentHex=UI.effectiveColors(this.getSettings())[this.key],rgb=currentHex.slice(1).match(/../g);
    rgb[index]=baseRgb[index];
    const nextHex='#'+rgb.join('');
    const slider=this.q('color'+channel),num=this.q('color'+channel+'Number');
    const n=parseInt(baseRgb[index],16);
    if(slider)slider.value=String(n);
    if(num){num.value=String(n);num.setAttribute?.('aria-invalid','false');}
    if(nextHex===baseHex)return this.resetOne(this.key);
    return this.commit(this.key,nextHex,0);
  }
  commit(key,raw,delay=0){
    const value=C.color(raw),input=this.q('hex_'+key);input.setAttribute('aria-invalid',String(!value));
    if(!value){this.error(t.invalidColor);return Promise.resolve(false);}
    this.error('');
    return this.save({colorOverrides:{...this.getSettings().colorOverrides,[key]:value}},delay);
  }
  open(key){
    if(this.key===key)return this.close();
    this.cancelPick();
    if(this.key)this.q('color_'+this.key).setAttribute('aria-expanded','false');
    this.channelGuard.clear();this.key=key;this.q('color_'+key).setAttribute('aria-expanded','true');
    this.q('colorItem_'+key).after(this.q('colorEditor'));this.q('colorEditor').hidden=false;this.q('colorSaveStatus').hidden=true;this.update();
    this.q('colorEditor').scrollIntoView?.({block:'nearest',behavior:'instant'});
  }
  close(restoreFocus=true){
    const key=this.key;this.cancelPick();this.key=null;this.q('colorEditor').hidden=true;this.q('colorSaveStatus').hidden=false;
    let hadInvalidChannel=false;
    const effective=key?UI.effectiveColors(this.getSettings())[key]:null;
    for(const [i,channel] of ['R','G','B'].entries()){
      const num=this.q('color'+channel+'Number');
      if(!num)continue;
      if(num.getAttribute?.('aria-invalid')==='true'){hadInvalidChannel=true;num.setAttribute('aria-invalid','false');}
      if(effective)num.value=String(parseInt(effective.slice(1+i*2,3+i*2),16));
    }
    if(hadInvalidChannel)this.clearValidationError();
    if(key){this.q('color_'+key).setAttribute('aria-expanded','false');if(restoreFocus)this.q('color_'+key).focus();}
    return this.flush();
  }
  update(){
    if(!this.key)return;
    this.q('colorEditorStatus').textContent=this.q('colorSaveStatus').textContent;this.q('colorEditorStatus').dataset.state=this.q('colorSaveStatus').dataset.state;
    const value=UI.effectiveColors(this.getSettings())[this.key];
    const nums=[0,1,2].map(i=>parseInt(value.slice(1+i*2,3+i*2),16));
    this.q('colorEditorTitle').textContent=UI.colorLabel(this.key,this.getSettings());this.q('colorValue').textContent=value.toUpperCase();
    const rgbReadout=this.q('colorRgbValue');if(rgbReadout)rgbReadout.textContent=`rgb(${nums[0]}, ${nums[1]}, ${nums[2]})`;
    const rendered=UI.paintColors(this.getSettings())[this.key];
    this.q('colorPreview').style.setProperty('background',rendered);
    this.q('colorPreview').style.setProperty('color',C.contrast('#000000',rendered)>C.contrast('#ffffff',rendered)?'#000000':'#ffffff');
    for(const [i,channel] of ['R','G','B'].entries()){
      const n=nums[i],slider=this.q('color'+channel),num=this.q('color'+channel+'Number'),out=this.q('color'+channel+'Value');
      if(slider){
        if(this.root.activeElement!==slider)slider.value=String(n);
        slider.style?.setProperty('--level',(n/255*100)+'%');
      }
      if(num&&this.root.activeElement!==num){num.value=String(n);num.setAttribute?.('aria-invalid','false');}
      if(out)out.textContent=String(n);
    }
    const defBtn=this.q('colorDefault');
    if(defBtn){const has=!!this.getSettings().colorOverrides?.[this.key];defBtn.disabled=!has;}
  }
  async pick(){
    if(!this.key||typeof globalThis.EyeDropper!=='function'||this.picker)return;
    const key=this.key,controller=new AbortController();this.picker=controller;this.q('colorEyeDropper').disabled=true;
    try{const result=await new globalThis.EyeDropper().open({signal:controller.signal});if(!controller.signal.aborted&&this.key===key)await this.commit(key,result.sRGBHex);}
    catch(e){if(this.picker===controller&&e.name!=='AbortError')this.error(t.pickUnavailable);}
    finally{if(this.picker===controller){this.picker=null;this.q('colorEyeDropper').disabled=false;}}
  }
}
globalThis.LimitLiveColorEditor=ColorEditor;
})();
