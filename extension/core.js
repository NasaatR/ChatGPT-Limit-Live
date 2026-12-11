/* ChatGPT Limit Live — MIT. Internal usage endpoint adapter; no guessed quotas. */
(function(root){
'use strict';
const valid=(n)=>typeof n==='number'&&Number.isFinite(n);
function resetCredits(raw){
  if(!Number.isSafeInteger(raw?.available_count)||raw.available_count<0||raw.available_count>1000000)return null;
  const detailsKnown=Array.isArray(raw.credits);
  const details=(detailsKnown?raw.credits:[]).slice(0,100).filter(c=>c?.status==='available').slice(0,20).map(c=>({title:typeof c.title==='string'?c.title.slice(0,80):'',expiresAt:typeof c.expires_at==='string'&&Number.isFinite(Date.parse(c.expires_at))?Date.parse(c.expires_at):null}));
  return {available:raw.available_count,detailsKnown,details};
}
function resetWire(resets){return resets?{available_count:resets.available,...(resets.detailsKnown?{credits:resets.details.map(c=>({status:'available',title:c.title,expires_at:c.expiresAt?new Date(c.expiresAt).toISOString():null}))}:{})}:undefined;}
function normalize(raw,now=Date.now()) {
  function windows(pool) {
    return ['primary_window','secondary_window'].flatMap(slot=>{
      const w=pool?.[slot]; if(!w)return [];
      const used=w.used_percent;
      if(!valid(used)||used<0||used>100) return [];
      const seconds=valid(w.limit_window_seconds)&&w.limit_window_seconds>0?w.limit_window_seconds:null;
      const kind=seconds===604800?'weekly':seconds===18000?'fiveHour':seconds?'other':'unknown';
      let resetAt=null;
      if(valid(w.reset_at)&&w.reset_at>0)resetAt=w.reset_at*1000;
      else if(valid(w.reset_after_seconds)&&w.reset_after_seconds>=0)resetAt=now+w.reset_after_seconds*1000;
      return [{kind,seconds,remaining:Math.round((100-used)*1e6)/1e6,used,resetAt}];
    }).sort((a,b)=>(b.seconds||0)-(a.seconds||0));
  }
  const main=windows(raw?.rate_limit);
  if(!main.length)throw Object.assign(new Error('Unsupported usage response'),{code:'schema'});
  const additional=(Array.isArray(raw.additional_rate_limits)?raw.additional_rate_limits:[]).slice(0,12).map(p=>({name:String(p.limit_name||p.metered_feature||'Additional').slice(0,80),windows:windows(p.rate_limit)})).filter(p=>p.windows.length);
  return {plan:typeof raw.plan_type==='string'?raw.plan_type.slice(0,40):'',windows:main,additional,resets:resetCredits(raw.rate_limit_reset_credits)};
}
const COLOR_KEYS=['percent','ring','background','pill','pillText','tooltip','tooltipText','tooltipBorder','track','warning','critical'];
const DARK_COLORS={percent:'#f4f4f4',ring:'#ededed',background:'#181818',pill:'#202020',pillText:'#d4d4d4',tooltip:'#202020',tooltipText:'#ededed',tooltipBorder:'#383838',track:'#353535',warning:'#edbf6b',critical:'#ff91aa'};
const LIGHT_COLORS={percent:'#1f1f1f',ring:'#333333',background:'#ffffff',pill:'#f4f4f4',pillText:'#1f1f1f',tooltip:'#ffffff',tooltipText:'#1f1f1f',tooltipBorder:'#dcdcdc',track:'#e6e6e6',warning:'#926414',critical:'#b32947'};
function color(value){
  if(typeof value!=='string')return null;
  const raw=value.trim().toLowerCase();
  if(/^#[0-9a-f]{6}$/.test(raw))return raw;
  if(/^#[0-9a-f]{3}$/.test(raw))return '#'+raw.slice(1).split('').map(x=>x+x).join('');
  const rgb=raw.match(/^rgb\(\s*(\d{1,3})\s*(?:,|\s)\s*(\d{1,3})\s*(?:,|\s)\s*(\d{1,3})\s*\)$/);
  if(rgb){
    const parts=rgb.slice(1).map(Number);
    if(parts.every(n=>Number.isInteger(n)&&n>=0&&n<=255))return '#'+parts.map(n=>n.toString(16).padStart(2,'0')).join('');
  }
  return null;
}
const DEFAULTS={appearanceVersion:6,diameter:50,theme:'dark',language:'en',scale:1,position:'right',interval:30,badgeSource:'weekly',collapsed:false,hidden:false,point:null,colorOverrides:{},ringWidth:5,numberScale:.34,decimals:1,backgroundOpacity:100,fontWeight:700,roundCaps:true,track:true,shadow:true,adaptiveColors:true,warningAt:30,criticalAt:10,metric:'remaining',showFiveHour:true,showPeriodTags:true,showPacing:true,widgetLayout:'row',tooltip:true,tooltipDelay:250,tooltipFontSize:14,tooltipWidth:300};
const NUMERIC_SPECS={
  diameter:{default:50,rail:[32,150],limits:[20,400],step:1,integer:true,unit:'px'},
  ringWidth:{default:5,rail:[1,12],limits:[.5,40],step:.5,integer:false,unit:'px'},
  numberScale:{default:34,rail:[22,48],limits:[10,75],step:1,integer:false,unit:'%',scale:100},
  backgroundOpacity:{default:100,rail:[0,100],limits:[0,100],step:1,integer:false,unit:'%'},
  warningAt:{default:30,rail:[10,60],limits:[0,95],step:5,integer:true,unit:'%'},
  criticalAt:{default:10,rail:[5,30],limits:[0,90],step:5,integer:true,unit:'%'},
  tooltipFontSize:{default:14,rail:[12,20],limits:[9,36],step:1,integer:true,unit:'px'},
  tooltipWidth:{default:300,rail:[240,420],limits:[160,720],step:10,integer:true,unit:'px'},
  tooltipDelay:{default:250,rail:[0,1500],limits:[0,10000],step:50,integer:true,unit:'ms'},
  interval:{default:30,rail:[30,300],limits:[30,3600],step:5,integer:true,unit:'s'}
};
function effectiveDefault(key,input={}){
  if(key==='ringWidth'){const d=valid(input?.diameter)?Math.round(Math.max(20,Math.min(400,input.diameter))):DEFAULTS.diameter;return Math.min(DEFAULTS.ringWidth,Math.floor(d/4)/2);}
  if(key==='criticalAt'){const w=valid(input?.warningAt)&&input.warningAt>=0&&input.warningAt<=95?Math.round(input.warningAt):DEFAULTS.warningAt;return Math.min(DEFAULTS.criticalAt,w);}
  return Object.prototype.hasOwnProperty.call(DEFAULTS,key)?DEFAULTS[key]:undefined;
}
function palette(theme,dark=true){return {...(theme==='light'||theme==='system'&&!dark?LIGHT_COLORS:DARK_COLORS)};}
function settings(input={}) {
  const s=input&&typeof input==='object'?input:{};
  const bounded=(key,min,max,fallback)=>valid(s[key])&&s[key]>=min&&s[key]<=max?s[key]:fallback;
  const point=s.point&&valid(s.point.x)&&valid(s.point.y)&&s.point.x>=0&&s.point.x<=1&&s.point.y>=0&&s.point.y<=1?{x:s.point.x,y:s.point.y}:null;
  const legacy=![3,4,5,6].includes(s.appearanceVersion);
  const oldAppearance=![4,5,6].includes(s.appearanceVersion);
  const preBold=![5,6].includes(s.appearanceVersion);
  const preAdaptive=[1,2,3,4,5].includes(s.appearanceVersion);
  const previousDefault=legacy&&(s.diameter===90||s.appearanceVersion!==2&&s.diameter===148);
  const sourceDiameter=previousDefault?50:valid(s.diameter)?s.diameter:[.9,1.1].includes(s.scale)?Math.min(150,Math.round(148*s.scale/4)*4):50;
  const diameter=Math.round(Math.max(20,Math.min(400,sourceDiameter)));
  const theme=['system','light','dark'].includes(s.theme)?(![2,3,4,5,6].includes(s.appearanceVersion)&&s.theme==='system'?'dark':s.theme):'dark';
  const source=s.colorOverrides&&typeof s.colorOverrides==='object'?s.colorOverrides:(s.colors&&typeof s.colors==='object'?s.colors:{});
  const colorOverrides={};for(const key of COLOR_KEYS){const value=color(source[key]);if(value)colorOverrides[key]=value;}
  const colors={...palette(theme),...colorOverrides};
  const warningAt=Math.round(bounded('warningAt',0,95,30));
  const criticalAt=Math.min(warningAt,Math.round(bounded('criticalAt',0,90,10)));
  return {appearanceVersion:6,diameter,theme,language:['en','ru','system'].includes(s.language)?s.language:'en',scale:[.9,1,1.1].includes(s.scale)?s.scale:1,position:['left','right'].includes(s.position)?s.position:'right',interval:Math.round(bounded('interval',30,3600,30)),badgeSource:['weekly','fiveHour','lowest'].includes(s.badgeSource)?s.badgeSource:'weekly',collapsed:s.collapsed===true,hidden:s.hidden===true,point,
    colors,colorOverrides,ringWidth:Math.min(Math.floor(diameter/4)/2,oldAppearance&&s.ringWidth===3?5:bounded('ringWidth',.5,40,5)),numberScale:bounded('numberScale',.10,.75,.34),decimals:[0,1,2].includes(s.decimals)?s.decimals:1,
    backgroundOpacity:bounded('backgroundOpacity',0,100,100),fontWeight:preBold&&(s.fontWeight===500||oldAppearance&&s.fontWeight===600)?700:[400,500,600,700].includes(s.fontWeight)?s.fontWeight:700,roundCaps:s.roundCaps!==false,track:oldAppearance||s.track!==false,shadow:oldAppearance||s.shadow!==false,adaptiveColors:preAdaptive||s.adaptiveColors!==false,warningAt,criticalAt,metric:['remaining','used'].includes(s.metric)?s.metric:'remaining',showFiveHour:s.showFiveHour!==false,showPeriodTags:s.showPeriodTags!==false,showPacing:s.showPacing!==false,widgetLayout:['row','column'].includes(s.widgetLayout)?s.widgetLayout:'row',tooltip:s.tooltip!==false,tooltipDelay:Math.round(bounded('tooltipDelay',0,10000,250)),tooltipFontSize:Math.round(bounded('tooltipFontSize',9,36,14)),tooltipWidth:Math.round(bounded('tooltipWidth',160,720,300))};
}
function resetAppearance(input){const previous=settings(input);return settings({...previous,appearanceVersion:6,diameter:50,theme:'dark',scale:1,ringWidth:5,numberScale:.34,decimals:1,backgroundOpacity:100,fontWeight:700,roundCaps:true,track:true,shadow:true,adaptiveColors:true,warningAt:30,criticalAt:10,metric:'remaining',showFiveHour:true,showPeriodTags:true,showPacing:true,widgetLayout:'row',tooltip:true,tooltipDelay:250,tooltipFontSize:14,tooltipWidth:300,colorOverrides:{}});}
const BASE_SETTINGS_KEYS=['appearanceVersion','diameter','theme','language','scale','position','interval','collapsed','hidden','point','colorOverrides','ringWidth','numberScale','decimals','backgroundOpacity','fontWeight','roundCaps','track','shadow','adaptiveColors','tooltip','tooltipDelay','tooltipFontSize','tooltipWidth'];
const SETTINGS_KEYS=[...BASE_SETTINGS_KEYS,'showFiveHour','showPeriodTags','showPacing','widgetLayout','warningAt','criticalAt','metric','badgeSource'];
const APPEARANCE_KEYS=['appearanceVersion','diameter','theme','scale','ringWidth','numberScale','decimals','backgroundOpacity','fontWeight','roundCaps','track','shadow','adaptiveColors','warningAt','criticalAt','metric','showFiveHour','showPeriodTags','showPacing','widgetLayout','tooltip','tooltipDelay','tooltipFontSize','tooltipWidth','colorOverrides'];
function exportSettings(input,extensionVersion=''){
  const cfg=settings(input);
  return {format:'chatgpt-limit-live-settings',version:1,extensionVersion:String(extensionVersion).slice(0,32),exportedAt:new Date().toISOString(),settings:Object.fromEntries(SETTINGS_KEYS.map(key=>[key,cfg[key]]))};
}
function exportAppearance(input,extensionVersion='',saveState='saved'){
  const cfg=settings(input);
  return {format:'chatgpt-limit-live-appearance',version:1,scope:'appearance',extensionVersion:String(extensionVersion).slice(0,32),saveState:['idle','saving','saved','error'].includes(saveState)?saveState:'saved',exportedAt:new Date().toISOString(),units:{diameter:'px',ringWidth:'px',numberScale:'ratio',backgroundOpacity:'%',warningAt:'%',criticalAt:'%',tooltipDelay:'ms',tooltipFontSize:'px',tooltipWidth:'px'},appearance:Object.fromEntries(APPEARANCE_KEYS.map(key=>[key,cfg[key]]))};
}
function validateConfigFields(s,required,allowed,fail){
  const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
  if(!object(s)||![4,5,6].includes(s.appearanceVersion))fail();
  if(Object.keys(s).some(key=>!allowed.includes(key))||required.some(key=>!Object.prototype.hasOwnProperty.call(s,key)))fail();
  if(Object.prototype.hasOwnProperty.call(s,'language')&&!['en','ru','system'].includes(s.language))fail();
  if(Object.prototype.hasOwnProperty.call(s,'position')&&!['left','right'].includes(s.position))fail();
  if(!['dark','light','system'].includes(s.theme)||![.9,1,1.1].includes(s.scale)||![400,500,600,700].includes(s.fontWeight)||![0,1,2].includes(s.decimals))fail();
  for(const [key,min,max,integer] of [['diameter',20,400,true],['interval',30,3600,true],['ringWidth',.5,40,false],['numberScale',.10,.75,false],['backgroundOpacity',0,100,false],['warningAt',0,95,true],['criticalAt',0,90,true],['tooltipDelay',0,10000,true],['tooltipFontSize',9,36,true],['tooltipWidth',160,720,true]]){
    if(!Object.prototype.hasOwnProperty.call(s,key))continue;
    if(!valid(s[key])||s[key]<min||s[key]>max||integer&&!Number.isInteger(s[key]))fail();
  }
  if(s.ringWidth>Math.floor(s.diameter/4)/2)fail();
  const warn=Object.prototype.hasOwnProperty.call(s,'warningAt')?s.warningAt:30;
  const crit=Object.prototype.hasOwnProperty.call(s,'criticalAt')?s.criticalAt:Math.min(warn,10);
  if(crit>warn)fail();
  for(const key of ['collapsed','hidden','roundCaps','track','shadow','adaptiveColors','tooltip','showFiveHour','showPeriodTags','showPacing']){
    if(Object.prototype.hasOwnProperty.call(s,key)&&typeof s[key]!=='boolean')fail();
  }
  if(Object.prototype.hasOwnProperty.call(s,'metric')&&!['remaining','used'].includes(s.metric))fail();
  if(Object.prototype.hasOwnProperty.call(s,'badgeSource')&&!['weekly','fiveHour','lowest'].includes(s.badgeSource))fail();
  if(Object.prototype.hasOwnProperty.call(s,'widgetLayout')&&!['row','column'].includes(s.widgetLayout))fail();
  if(Object.prototype.hasOwnProperty.call(s,'point')&&s.point!==null&&(!object(s.point)||Object.keys(s.point).some(key=>!['x','y'].includes(key))||!valid(s.point.x)||!valid(s.point.y)||s.point.x<0||s.point.x>1||s.point.y<0||s.point.y>1))fail();
  if(!object(s.colorOverrides)||Object.keys(s.colorOverrides).some(key=>!COLOR_KEYS.includes(key)||!color(s.colorOverrides[key])))fail();
}
function importSettings(text){
  const fail=()=>{throw Object.assign(new Error('Invalid settings backup'),{code:'settingsImport'});};
  if(typeof text!=='string'||text.length>65536)fail();
  let data;try{data=JSON.parse(text)}catch{fail()}
  const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
  if(!object(data)||data.format!=='chatgpt-limit-live-settings'||data.version!==1||!object(data.settings))fail();
  const s=data.settings,required=s.appearanceVersion===6?[...BASE_SETTINGS_KEYS,'showFiveHour','widgetLayout']:BASE_SETTINGS_KEYS;
  validateConfigFields(s,required,SETTINGS_KEYS,fail);
  return settings({...s,appearanceVersion:6});
}
function importAppearance(text,currentCfg={}){
  const fail=()=>{throw Object.assign(new Error('Invalid appearance snapshot'),{code:'settingsImport'});};
  if(typeof text!=='string'||text.length>65536)fail();
  let data;try{data=JSON.parse(text)}catch{fail()}
  const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
  if(!object(data)||data.format!=='chatgpt-limit-live-appearance'||data.version!==1||!object(data.appearance))fail();
  const a=data.appearance,required=APPEARANCE_KEYS.filter(key=>!['showPeriodTags','showPacing','warningAt','criticalAt','metric'].includes(key));
  validateConfigFields(a,required,APPEARANCE_KEYS,fail);
  return settings({...settings(currentCfg),...a,appearanceVersion:6});
}
function importSnapshot(text,currentCfg={}){
  const fail=()=>{throw Object.assign(new Error('Invalid settings backup'),{code:'settingsImport'});};
  if(typeof text!=='string'||text.length>65536)fail();
  let data;try{data=JSON.parse(text)}catch{fail()}
  if(data?.format==='chatgpt-limit-live-appearance')return {kind:'appearance',settings:importAppearance(text,currentCfg)};
  if(data?.format==='chatgpt-limit-live-settings')return {kind:'settings',settings:importSettings(text)};
  fail();
}
function pacing(w,now=Date.now()){
  if(!w||!valid(w.seconds)||w.seconds<=0||!valid(w.resetAt)||w.resetAt<=now||!valid(w.remaining))return null;
  const totalMs=w.seconds*1000,remMs=Math.min(totalMs,Math.max(0,w.resetAt-now)),elapsedMs=totalMs-remMs;
  const timeRemainingPercent=Math.round((remMs/totalMs)*1000)/10;
  const delta=Math.round((w.remaining-timeRemainingPercent)*10)/10;
  let exhaustMs=null;
  if(elapsedMs>=60000&&valid(w.used)&&w.used>.5&&w.remaining>0){
    const est=w.remaining/(w.used/elapsedMs);
    if(Number.isFinite(est)&&est<remMs)exhaustMs=est;
  }
  const status=w.remaining<=0?'depleted':exhaustMs!==null&&delta<=-5?'fast':delta>=5?'ahead':'steady';
  return {timeRemainingPercent,delta,exhaustMs,status};
}
function selectWindows(state={}){
  const windows=Array.isArray(state?.usage?.windows)?state.usage.windows:[];
  const primary=windows.find(w=>w.kind==='weekly')||windows[0]||null;
  const secondary=windows.find(w=>w!==primary&&w.kind==='fiveHour')||windows.find(w=>w!==primary)||null;
  return {primary,secondary};
}
function selectBadgeWindow(state={},cfg={}){
  const windows=Array.isArray(state?.usage?.windows)?state.usage.windows:[];
  if(!windows.length)return null;
  const weekly=windows.find(w=>w.kind==='weekly')||windows[0];
  const source=cfg?.badgeSource;
  if(source==='fiveHour')return windows.find(w=>w.kind==='fiveHour')||weekly;
  if(source==='lowest')return windows.reduce((best,w)=>{
    if(!best)return w;
    if(w.remaining<best.remaining)return w;
    if(w.remaining===best.remaining&&(w.seconds??Infinity)<(best.seconds??Infinity))return w;
    return best;
  },null);
  return weekly;
}
function limitTone(remaining,cfg={}){
  if(!valid(remaining))return 'normal';
  const warn=valid(cfg?.warningAt)&&cfg.warningAt>=0&&cfg.warningAt<=95?Math.round(cfg.warningAt):30;
  const crit=valid(cfg?.criticalAt)&&cfg.criticalAt>=0&&cfg.criticalAt<=90?Math.min(warn,Math.round(cfg.criticalAt)):Math.min(warn,10);
  if(crit>0&&remaining<=crit)return 'critical';
  if(warn>0&&remaining<=warn)return 'warning';
  return 'normal';
}
function contrast(foreground,background){
  const luminance=hex=>{const c=color(hex);if(!c)return 0;const rgb=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
  const a=luminance(foreground),b=luminance(background);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}
function pillGeometry(width,height,stroke){
  if(!valid(width)||!valid(height)||width<1||height<1||!valid(stroke)||stroke<=0)return null;
  const n=v=>Number(v.toFixed(3));width=n(width);height=n(height);stroke=n(Math.min(stroke,Math.min(width,height)/4));
  const x=stroke/2,y=stroke/2,right=width-x,bottom=height-y,r=Math.min(width-stroke,height-stroke)/2;
  const pair=(a,b)=>n(a)+' '+n(b),arc=(a,b)=>`A${pair(r,r)} 0 0 1 ${pair(a,b)}`;
  const path=`M${pair(width/2,y)} H${n(right-r)} ${arc(right,y+r)} V${n(bottom-r)} ${arc(right-r,bottom)} H${n(x+r)} ${arc(x,bottom-r)} V${n(y+r)} ${arc(x+r,y)} H${n(width/2)} Z`;
  return {width,height,stroke,path};
}
function tooltipPlace(rect,size,viewport){
  const originX=viewport.x||0,originY=viewport.y||0,left=originX+12,top=originY+12;
  const maxX=Math.max(left,originX+viewport.width-size.width-12),maxY=Math.max(top,originY+viewport.height-size.height-12);
  const above=rect.top-size.height-10;
  return {x:Math.round(Math.max(left,Math.min(maxX,rect.left+rect.width/2-size.width/2))),y:Math.round(Math.max(top,Math.min(maxY,above>=top?above:rect.top+rect.height+10)))};
}
function bounds(size,viewport) {
  const x=(viewport.x||0)+12,y=(viewport.y||0)+12;
  return {x,y,width:Math.max(0,viewport.width-size.width-24),height:Math.max(0,viewport.height-size.height-24)};
}
function place(point,size,viewport) {const b=bounds(size,viewport);return {x:Math.round(b.x+b.width*(point?.x??1)),y:Math.round(b.y+b.height*(point?.y??1))};}
function anchor(pixel,size,viewport) {const b=bounds(size,viewport);const clamp=n=>Math.max(0,Math.min(1,n));return {x:b.width?clamp((pixel.x-b.x)/b.width):0,y:b.height?clamp((pixel.y-b.y)/b.height):0};}
function snapshot(input={}) {
  input=input&&typeof input==='object'?input:{};
  const statuses=['loading','switching','current','signedOut','forbidden','limited','unsupported','identity','offline'];
  const cleanRows=rows=>(Array.isArray(rows)?rows:[]).slice(0,2).filter(w=>valid(w?.remaining)&&w.remaining>=0&&w.remaining<=100).map(w=>({kind:['weekly','fiveHour','other','unknown'].includes(w.kind)?w.kind:'unknown',seconds:valid(w.seconds)&&w.seconds>0?w.seconds:null,remaining:w.remaining,used:Math.round((100-w.remaining)*1e6)/1e6,resetAt:valid(w.resetAt)&&w.resetAt>0?w.resetAt:null}));
  const windows=cleanRows(input.usage?.windows);
  const r=input.usage?.resets;
  const safeResets=r&&Number.isSafeInteger(r.available)&&r.available>=0&&r.available<=1000000?resetCredits({available_count:r.available,...(r.detailsKnown&&Array.isArray(r.details)?{credits:r.details.slice(0,20).map(c=>({status:'available',title:c?.title,expires_at:valid(c?.expiresAt)&&c.expiresAt>0&&c.expiresAt<8640000000000000?new Date(c.expiresAt).toISOString():null}))}:{})}):null;
  const usage=windows.length?{plan:String(input.usage.plan||'').slice(0,40),windows,additional:(Array.isArray(input.usage.additional)?input.usage.additional:[]).slice(0,12).map(p=>({name:String(p.name||'').slice(0,80),windows:cleanRows(p.windows)})).filter(p=>p.windows.length),resets:safeResets}:null;
  return {status:statuses.includes(input.status)?input.status:'loading',usage,updatedAt:valid(input.updatedAt)&&input.updatedAt>0&&input.updatedAt<Date.now()+60000?input.updatedAt:0,interval:valid(input.interval)&&input.interval>=30&&input.interval<=3600?Math.round(input.interval):30};
}
function badge(state={},now=Date.now(),cfg={}) {
  const w=selectBadgeWindow(state,cfg);
  const stale=!!w&&(state.status!=='current'||!state.updatedAt||now-state.updatedAt>Math.max((state.interval||30)*2500,90000)||state.usage.windows.some(row=>row.resetAt!==null&&row.resetAt<=now));
  if(!w)return {text:['loading','switching'].includes(state.status)?'…':'—',color:'#666666',stale:true};
  if(stale)return {text:'?',color:'#8a6117',stale:true};
  const usedMode=cfg?.metric==='used';
  const val=usedMode?(valid(w.used)?w.used:Math.round((100-w.remaining)*1e6)/1e6):w.remaining;
  const tone=cfg?.adaptiveColors===false?'normal':limitTone(w.remaining,cfg);
  return {text:val===100?'100%':val>0&&val<1?'<1%':Math.floor(val)+'%',color:tone==='critical'?'#ad2944':tone==='warning'?'#8a6117':'#333333',stale:false};
}
function identity(s,hint) {
  const token=s?.accessToken||s?.access_token;
  const user=s?.user?.id;
  let claim=null;
  try {
    const encoded=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
    const bin=atob(encoded.padEnd(Math.ceil(encoded.length/4)*4,'='));
    const raw=typeof TextDecoder==='function'?new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0))):bin;
    const payload=JSON.parse(raw);
    claim=payload['https://api.openai.com/auth']?.chatgpt_account_id||null;
  }catch{}
  const account=hint||s?.account?.id||s?.account?.account_id||s?.accountId||s?.account_id||claim;
  if(typeof token!=='string'||!token||typeof user!=='string'||!user)throw Object.assign(new Error('Sign in'),{status:401});
  if(typeof account!=='string'||!account)throw Object.assign(new Error('Account context unavailable'),{code:'identity'});
  return {key:JSON.stringify([user,account]),user,account,token};
}
class Monitor {
  constructor(io) {this.io=io;this.epoch=0;this.hint=null;this.user=null;this.key=null;this.failures=0;this.busy=null;this.controller=null;this.state={usage:null,status:'loading',updatedAt:0,retryAt:0,code:null};}
  emit(patch){Object.assign(this.state,patch);this.io.changed?.({...this.state});}
  invalidate(hint=null) {this.epoch++;this.hint=hint;this.key=null;this.busy=null;this.controller?.abort();this.emit({usage:null,status:'switching',updatedAt:0});}
  async refresh() {
    if(this.busy)return this.busy;
    if(Date.now()<this.state.retryAt)return;
    const work=this.run().finally(()=>{if(this.busy===work)this.busy=null;});
    this.busy=work;return work;
  }
  async run() {
    const epoch=this.epoch;const controller=new AbortController();this.controller=controller;
    let confirmed=false;
    const current=()=>epoch===this.epoch&&!controller.signal.aborted;
    try {
      const session=await this.io.session(controller.signal);
      if(!current())return;
      // A hint from the previous logged-in user must never override a new session.
      if(this.user&&session?.user?.id!==this.user)this.hint=null;
      const auth=identity(session,this.hint);this.user=auth.user;
      if(this.key!==auth.key){this.key=auth.key;this.emit({usage:null,updatedAt:0,status:'loading'});}
      confirmed=true;
      const result=await this.io.usage(auth,controller.signal);
      if(!current())return;
      const after=identity(await this.io.session(controller.signal),this.hint);
      if(!current())return;
      if(after.key!==auth.key){this.invalidate();return;}
      const usage=result.normalized||normalize(result);
      const updatedAt=result.updatedAt||Date.now();this.failures=0;
      this.emit({usage,updatedAt,status:'current',retryAt:0,code:null,accountSuffix:auth.account.slice(-6)});
    } catch(error) {
      if(!current())return;
      this.failures++;
      const wait=Math.max(30000*Math.pow(2,Math.min(this.failures-1,4)),Math.min(Number(error.retryAfter)||0,86400000));
      const status=error.status===401?'signedOut':error.status===403?'forbidden':error.status===429?'limited':error.code==='schema'?'unsupported':error.code==='identity'?'identity':'offline';
      this.emit({usage:confirmed&&![401,403].includes(error.status)?this.state.usage:null,status,retryAt:Date.now()+wait,code:error.code||error.status||'network'});
    } finally {if(this.controller===controller)this.controller=null;}
  }
}
const api={DEFAULTS,NUMERIC_SPECS,effectiveDefault,normalize,settings,identity,Monitor,place,anchor,snapshot,badge,color,contrast,resetAppearance,tooltipPlace,COLOR_KEYS,palette,resetCredits,resetWire,exportSettings,exportAppearance,importSettings,importAppearance,importSnapshot,pacing,pillGeometry,selectWindows,selectBadgeWindow,limitTone};root.LimitLiveCore=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
