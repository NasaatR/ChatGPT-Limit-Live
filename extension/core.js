/* ChatGPT Limit Live — MIT. Internal usage endpoint adapter; no guessed quotas. */
(function(root){
'use strict';
const valid=(n)=>typeof n==='number'&&Number.isFinite(n);
// Field-local commit, revert and range reset opt in to handling their own input.
// Everywhere else inspect the composed path before Shadow DOM retargeting.
function shortcutCode(event,{field=false,move=false}={}){
  if(event.defaultPrevented||event.repeat||event.isComposing||event.keyCode===229||
     event.ctrlKey||event.metaKey||event.altKey||event.shiftKey&&!move)return '';
  let code=event.code;
  if(!code||code==='Unidentified'){
    const key=String(event.key||''),lower=key.toLowerCase();
    code=/^[1-5]$/.test(key)?'Digit'+key:
      ({c:'KeyC','с':'KeyC',r:'KeyR','к':'KeyR',s:'KeyS','ы':'KeyS',o:'KeyO','щ':'KeyO',' ':'Space'})[lower]||key;
  }
  if(event.shiftKey&&!code.startsWith('Arrow'))return '';
  if(!field&&(event.composedPath?.()||[event.target]).some(node=>
    node?.isContentEditable||/^(input|textarea|select)$/i.test(node?.tagName)||
    node?.matches?.('[role="textbox"],[role="searchbox"],[role="combobox"]')))return '';
  const doc=event.target?.ownerDocument||globalThis.document;
  if(doc?.querySelector?.('dialog[open],[aria-modal="true"]:not(dialog):not([hidden]):not([aria-hidden="true"])'))return '';
  return code==='NumpadEnter'?'Enter':code;
}
const WEEK=604800, FIVE_HOURS=18000, DAY_MS=86400000;
const record=o=>o&&typeof o==='object'&&!Array.isArray(o);
const plain=(s,max=80)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,max):'';
const token=s=>plain(s).toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
const instant=ms=>valid(ms)&&ms>0&&ms<8640000000000000?Math.round(ms):null;
// Absolute timestamps are distinct from relative reset_after_seconds values.
function timestamp(value){
  if(valid(value))return instant(value<1e11?value*1000:value);
  if(typeof value!=='string'||value.length>40)return null;
  if(/^\d{10}(?:\d{3})?$/.test(value))return timestamp(Number(value));
  if(!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/i.test(value))return null;
  const day=Date.parse(value.slice(0,10));
  if(!valid(day)||new Date(day).toISOString().slice(0,10)!==value.slice(0,10))return null;
  return instant(Date.parse(value));
}
function resetCredits(raw,now=null){
  if(!record(raw))return null;
  const available=raw.available_count??raw.available;
  if(!Number.isSafeInteger(available)||available<0||available>1000000)return null;
  const items=raw.credits??raw.resets??raw.items;
  const detailsKnown=Array.isArray(items);
  const details=[];
  for(const c of detailsKnown&&available?items.slice(0,100):[]){
    if(!record(c)||token(c.status)!=='available')continue;
    const type=token(c.reset_type??c.type);
    const weekly=['week','weekly','weekly_reset','weekly_only','7d'].includes(type);
    const short=['five_hour','five_hours','5h','5_hour','5_hours','five_hour_reset','5_hour_reset','5h_only','five_hour_only'].includes(type);
    const full=['full','full_reset','weekly_and_five_hour','weekly_and_5h','weekly_5h','weekly_and_5_hour','full_rate_limit_reset','codex_rate_limits'].includes(type);
    const title=weekly?'Weekly reset':short?'5-hour reset':plain(c.title);
    const expiresAt=timestamp(c.use_by)??timestamp(c.use_by_at)??timestamp(c.use_by_timestamp)??timestamp(c.expires_at);
    details.push({title,expiresAt,...(full?{full:true}:{})});
  }
  // A lagging "available" row can be past its deadline. Don't let it crowd
  // out an upcoming one when the server count or our bounded sample is smaller.
  if(details.length>Math.min(20,available))details.sort((a,b)=>deadlineOrder(a.expiresAt,b.expiresAt,now));
  return {available,detailsKnown,details:details.slice(0,Math.min(20,available))};
}
function resetWire(resets){
  if(!record(resets))return undefined;
  const result={available_count:resets.available};
  if(resets.detailsKnown===true&&Array.isArray(resets.details)){
    result.credits=resets.details.slice(0,20).map(c=>({
      status:'available',title:plain(c?.title),expires_at:instant(c?.expiresAt)?new Date(c.expiresAt).toISOString():null,
      ...(c?.full===true?{reset_type:'full'}:{})
    }));
  }
  return result;
}
function expiryTone(at,now=Date.now()){
  if(!instant(at)||!valid(now))return 'unknown';
  const left=at-now;
  return left<=0?'expired':left<DAY_MS?'urgent':left<2*DAY_MS?'soon':'normal';
}
const POOL='Work / Codex / Excel';
const ASTRA='GPT-6.3 Astra';
const INSTANT='Instant';
const instantModel=name=>/^(?:(?:chatgpt|gpt(?:_?\d+(?:_\d+)?)?)_)?instant(?:_chat|_20\d\d_\d\d_\d\d)?$/.test(name);
const MODELS=Object.freeze([ASTRA,'GPT-6.2 Astra','GPT-6.2 Sol','GPT-6 Astra','GPT-6.1 Sol']);
const EFFORTS=Object.freeze(['low','medium','high','max','ultra']);
const LOCAL_EFFORTS=[
  ['низкий','низкое','низкая','light','лёгкий','легкий'],['средний','среднее','средняя'],
  ['высокий','высокое','высокая'],['максимальный','максимальное','максимальная','макс','maximum'],['ультра']
];
// Only explicit effort fields / selected controls may supply these values.
// Do not look for keywords in arbitrary conversation or workspace text.
function effortLevel(value){
  if(record(value))value=value.level??value.value??value.name??value.slug??value.dots??value.rank??value.id;
  if(Number.isInteger(value))return value>=1&&value<=5?EFFORTS[value-1]:'';
  if(typeof value!=='string'||value.length>64)return '';
  const label=value.toLowerCase().trim().replace(/^(?:(?:reasoning|thinking)\s+)?(?:effort|уровень усилий)\s*[:=]\s*/,'');
  const rank=label.match(/^(?:(?:dot|level)[-_ ]?)?([1-5])(?:\s*\/\s*5)?$/);
  if(rank)return EFFORTS[Number(rank[1])-1];
  const i=EFFORTS.findIndex((key,i)=>label===key||LOCAL_EFFORTS[i].includes(label));
  if(i>=0)return EFFORTS[i];
  const tagged=label.match(/^(low|medium|high|max|ultra)(?:\s*\(dot[-_ ]?([1-5])\)|[-_ ]dot[-_ ]?([1-5]))$/);
  return tagged&&EFFORTS[Number(tagged[2]||tagged[3])-1]===tagged[1]?tagged[1]:'';
}
function rawEffort(o){
  return o?.active_effort??o?.selected_effort??o?.current_effort??o?.reasoning_effort??o?.reasoningEffort??
    o?.reasoning?.effort??o?.thinking_effort??o?.thinking_level??o?.thinking?.effort??o?.effort_level??
    o?.effortLevel??o?.effort_tier??o?.effort??o?.effort_dots??o?.effort_dot_count;
}
const modelSlug=/^gpt_?(6_3_astra|6_2_astra|6_2_sol|6_astra|6_1_sol)(?:_(low|medium|high|max|ultra|dot_[1-5]))?(?:_(fast|standard|ultrafast))?(?:_20\d\d_\d\d_\d\d)?$/;
const boost=value=>value===1.5||typeof value==='string'&&/^(?:⚡\uFE0F?\s*)?1[.,]5\s*[x×х]?(?:\s*speed)?$/i.test(value.trim());
function modelInfo(source){
  if(!record(source))return {};
  const selected=source.active_model??source.selected_model??source.current_model;
  const descriptor=selected??source.model;
  const nested=record(descriptor)?descriptor:null;
  const name=token(nested?.slug??nested?.model_slug??nested?.name??nested?.id??
    selected??source.model_slug??source.model_name??descriptor);
  const match=modelSlug.exec(name);
  const model=match?MODELS.find(label=>token(label)==='gpt_'+match[1]):instantModel(name)?INSTANT:'';
  if(model===INSTANT)return {model};
  const effort=effortLevel(rawEffort(nested)??rawEffort(source)??match?.[2]);
  const raw=nested?.speed??nested?.speed_mode??source.speed??source.speed_mode??source.service_tier;
  const mode=token(record(raw)?raw.mode??raw.name??raw.label:raw);
  const explicit=nested?.speed_multiplier??nested?.speedMultiplier??source.speed_multiplier??source.speedMultiplier??
    (record(raw)?raw.multiplier:null);
  const fast=nested?.fast_mode??source.fast_mode;
  let speed='';
  if(['standard','normal'].includes(mode))speed='standard';
  else if(['ultrafast','ultra_fast'].includes(mode))speed='ultrafast';
  else if(explicit!=null&&!boost(explicit)){
    // An unsupported multiplier must not become a 1.5x label via a generic fast flag.
    speed='';
  }else if(['fast','fast_1_5x','fast_1_5','1_5x','1_5x_speed','speed_1_5x','1_5_speed','speed_1_5'].includes(mode)||
          boost(explicit??raw)||fast===true)speed='fast';
  else if(model&&fast!==false)speed=match[3]||'';
  return {...(model?{model}:{}),...(speed?{speed}:{}),...(effort?{effort}:{})};
}
// A parent's speed and effort cannot attach to a different selected model.
function selectedContext(...sources){
  let context={};
  for(const entry of sources){
    if(!record(entry))continue;
    const row=modelInfo(entry);
    const selection=entry.active_model??entry.selected_model??entry.current_model??entry.model;
    if((row.model&&context.model&&context.model!==row.model)||
       (!row.model&&(selection??entry.model_slug??entry.model_name)!=null))context={};
    if(rawEffort(selection)!=null||rawEffort(entry)!=null)delete context.effort;
    if([selection,entry].some(o=>o?.speed!=null||o?.speed_mode!=null||o?.speed_multiplier!=null||
      o?.speedMultiplier!=null||o?.fast_mode!=null))delete context.speed;
    Object.assign(context,row);
  }
  return context.model===INSTANT?{model:INSTANT}:context;
}
function scopeOf(pool){
  if(!record(pool))return '';
  const names=[pool.scope,pool.pool_id,pool.limit_id,pool.metered_feature,pool.pool_name,pool.limit_name,pool.name].map(v=>token(v));
  if(names.some(n=>instantModel(n)||/^(?:chatgpt_)?(?:chat|plain_chat|chat_instant|plain_chat_instant|instant_chat|chat_only|instant_only)$/.test(n)))return 'chat';
  const products=pool.products??pool.features??pool.shared_by;
  if(Array.isArray(products)){
    const tags=products.slice(0,12).map(v=>token(v).replace(/^chatgpt_(?:for_)?/,''));
    if(tags.includes('work')&&tags.includes('codex'))return 'shared';
  }
  for(const n of names){
    if(/^(?:unified|combined|shared)(?:_pool|_allowance|_rate_limit)?$/.test(n))return 'shared';
    const parts=n.replace(/chatgpt_(?:for_)?/g,'').split('_').filter(p=>!['shared','combined','pool','allowance','and'].includes(p));
    if(parts.includes('work')&&parts.includes('codex')&&parts.every(p=>['work','codex','excel'].includes(p)))return 'shared';
  }
  return '';
}
function windowSeconds(kind){
  switch(token(kind)){
    case 'weekly':case 'week':case '7d':case '7_days':case 'weekly_window':return WEEK;
    case 'fivehour':case 'five_hour':case 'five_hours':case '5h':case '5_hour':case '5_hours':case '5_hour_window':case '5h_window':case 'five_hour_window':return FIVE_HOURS;
    default:return null;
  }
}
function readWindow(w,now,hint){
  if(!record(w))return null;
  if(scopeOf(w)==='chat'||modelInfo(w).model===INSTANT)return null;
  const remaining=w.remaining_percent??w.remaining_percentage;
  const used=w.used_percent??w.used_percentage??(valid(remaining)?100-remaining:null);
  if(remaining!=null&&(!valid(remaining)||remaining<0||remaining>100||!valid(used)||Math.abs(used+remaining-100)>.000001))return null;
  if(!valid(used)||used<0||used>100)return null;
  const minutes=w.window_minutes??w.limit_window_minutes;
  const duration=w.limit_window_seconds??w.window_seconds??w.duration_seconds??
    (valid(minutes)?minutes*60:windowSeconds(w.window_type??w.kind??w.period??hint));
  const seconds=valid(duration)&&duration>0&&duration<=Number.MAX_SAFE_INTEGER/1000?duration:null;
  const kind=seconds===WEEK?'weekly':seconds===FIVE_HOURS?'fiveHour':seconds?'other':'unknown';
  let resetAt=timestamp(w.reset_at)??timestamp(w.resets_at);
  if(!resetAt&&valid(w.reset_after_seconds)&&w.reset_after_seconds>=0)resetAt=instant(now+w.reset_after_seconds*1000);
  return {kind,seconds,remaining:Math.round((100-used)*1e6)/1e6,used,resetAt};
}
function poolWindows(entry,now){
  const pool=entry?.rate_limit??entry;
  const list=pool?.windows??pool;
  if(!list||scopeOf(entry)==='chat'||scopeOf(pool)==='chat')return [];
  const slots=Array.isArray(list)?list.slice(0,12).map(w=>[w,null]):[
    [list.primary_window],[list.secondary_window],
    [list.weekly_window??list.weekly??list['7d'],'weekly'],[list.five_hour_window??list.five_hour??list.fiveHour??list['5h'],'five_hour']
  ];
  const rows=slots.map(([w,hint])=>readWindow(w,now,hint)).filter(Boolean);
  // A named window may be repeated in both old and new representations.
  const unique=rows.filter((w,i)=>!w.seconds||i===rows.findIndex(x=>x.seconds===w.seconds));
  const priority=w=>w.kind==='weekly'?2:w.kind==='fiveHour'?1:0;
  return unique.sort((a,b)=>priority(b)-priority(a)||(b.seconds||0)-(a.seconds||0)).slice(0,2);
}
function normalize(raw,now=Date.now()){
  const bounded=rows=>Array.isArray(rows)?rows.slice(0,12):[];
  const extras=bounded(raw?.additional_rate_limits);
  const pools=[...bounded(raw?.rate_limits),...bounded(raw?.pools),...bounded(raw?.usage_pools)];
  const named=[...pools,...extras].filter(p=>scopeOf(p)==='shared');
  const keys=['work_codex_excel','work_codex_excel_pool','combined_pool','unified_pool','shared_pool',
    'combined_rate_limit','unified_rate_limit','shared_rate_limit','unified_allowance','shared_allowance','unified','shared','combined'];
  const groups=[raw,raw?.rate_limits,raw?.pools,raw?.usage_pools,raw?.rate_limit].filter(record);
  const candidates=groups.flatMap(group=>keys.map(k=>group[k]));
  for(const group of groups){
    for(const name of Object.keys(group).slice(0,40)){
      if(!keys.includes(name)&&scopeOf({name})==='shared')candidates.push(group[name]);
    }
  }
  candidates.push(...named);
  if(scopeOf(raw)==='shared')candidates.push(raw);
  candidates.push(raw?.rate_limit);
  let selected,windows;
  for(const pool of candidates){
    if(!pool||scopeOf(pool)==='chat')continue;
    if(pool===raw?.rate_limit&&scopeOf(pool)!=='shared'&&(scopeOf(raw)==='chat'||modelInfo(pool).model===INSTANT))continue;
    const parsed=poolWindows(pool,now);
    if(parsed.length){selected=pool;windows=parsed;break;}
  }
  if(!windows)throw Object.assign(new Error('Unsupported usage response'),{code:'schema'});
  const additional=[...extras,...pools].filter(p=>record(p)&&p!==selected&&!scopeOf(p)&&
    modelInfo(p).model!==INSTANT&&modelInfo(p.rate_limit).model!==INSTANT)
    .map(p=>{
      const name=plain(p.limit_name)||plain(p.metered_feature)||plain(p.name)||'Additional';
      const context=modelInfo({model:name});
      return {name:context.model?context.model+(context.speed==='fast'?' · Fast 1.5x':''):name,windows:poolWindows(p,now)};
    })
    .filter(p=>p.windows.length).slice(0,12);
  const resets=[selected.saved_resets,selected.banked_resets,selected.rate_limit_reset_credits,
    selected.rate_limit?.saved_resets,selected.rate_limit?.banked_resets,selected.rate_limit?.rate_limit_reset_credits,
    raw.saved_resets,raw.banked_resets,raw.rate_limit_reset_credits]
    .map(entry=>resetCredits(entry,now)).find(Boolean)??null;
  const plan=planName(raw.plan_type??raw.plan) || planName(selected.plan_type) ||
    planName(raw.workspace_type??raw.account_type);
  return {plan,windows,additional,resets,
    ...selectedContext(raw,raw.model_context,selected,selected.model_context,selected.rate_limit,selected.rate_limit?.model_context)};
}
// Only canonical labels cross into Chrome storage, messaging and copyable text.
// Free-form server titles can include workspace names or emails.
const PLANS=['free','go','plus','pro','prolite','pro_lite','personal','team','business','business_standard',
  'business_premium','work','enterprise','edu','education','self_serve_business_prolite','self_serve_business'];
function planName(value){
  const key=token(value).replace(/^chatgpt_/,'');
  return PLANS.includes(key)?key:'';
}
function profileKind(usage){
  const plan=planName(usage?.plan);
  if(['free','go','plus','pro','prolite','pro_lite','personal'].includes(plan))return 'personal';
  return plan?'work':'profile';
}
function fullCredit(c){
  return c?.full===true||/^(?:full (?:usage |rate limit )?reset|полный сброс)(?:\s*\((?:weekly|week|неделя)\s*\+\s*5\s*(?:h|hr|hours?|ч)\))?$/i.test(plain(c?.title));
}
function safeUsage(usage){
  if(!usage)return null;
  const additional=usage.additional.map(p=>{
    const name=[...MODELS,...MODELS.map(m=>m+' · Fast 1.5x'),'Code review','Research','Deep research','Codex','Excel','Work'].includes(p.name)?p.name:'Additional';
    return {name,windows:p.windows};
  });
  const r=usage.resets;
  const resets=r?{...r,details:r.details.map(c=>{
    if(fullCredit(c))return {full:true,title:'Full reset',expiresAt:c.expiresAt};
    const title=['Weekly reset','Weekly pass','Weekly','5-hour reset','Usage reset'].includes(c.title)?c.title:'';
    return {title,expiresAt:c.expiresAt};
  })}:null;
  return {plan:planName(usage.plan),windows:usage.windows,additional,resets,...modelInfo(usage)};
}
function publicSnapshot(state){
  const clean=snapshot(state);
  clean.usage=safeUsage(clean.usage);
  return clean;
}

const HOUR=3600000, MIN_SAMPLE_MS=300000;
const period=w=>w?.kind==='weekly'&&w.seconds===WEEK||w?.kind==='fiveHour'&&w.seconds===FIVE_HOURS;
const validRate=n=>valid(n)&&n>=0&&n<=100*HOUR/MIN_SAMPLE_MS;
// One point per minute plus a trailing reading and effort transitions, bounded
// independently for each verified profile/window. Legacy triples only inform
// overall burn. Extra fields are canonical labels, never DOM or response text.
const MAX_TIER_GAP=10*60000;
const tierMode=(model,speed)=>(model===''||MODELS.includes(model))&&['','standard','fast','ultrafast'].includes(speed);
function sample(time,remaining,reset,effort,speed,model,cut){
  const point=[time,remaining,reset];
  if(EFFORTS.includes(effort)&&tierMode(model,speed)){
    point.push(effort,speed,model);
    if(cut===true)point.push(true);
  }
  return point;
}
const sameMode=(a,b)=>a[3]===b[3]&&a[4]===b[4]&&a[5]===b[5];
function measureTiers(points,context){
  const model=context.model||'',speed=context.speed||'';
  if(!tierMode(model,speed))return {};
  const totals=new Map();
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],ms=b[0]-a[0];
    if(!a[3]||b[6]||!sameMode(a,b)||a[4]!==speed||a[5]!==model||ms>MAX_TIER_GAP)continue;
    const total=totals.get(a[3])||{elapsed:0,spent:0};
    total.elapsed+=ms;
    total.spent+=a[1]-b[1];
    totals.set(a[3],total);
  }
  const tierRates={};
  for(const [tier,total] of totals){
    if(total.elapsed<MIN_SAMPLE_MS)continue;
    const rate=total.spent*HOUR/total.elapsed;
    if(validRate(rate))tierRates[tier]=rate;
  }
  return Object.keys(tierRates).length?{tierRates,tierContext:{model,speed}}:{};
}
function cleanTierRates(w){
  if(!record(w.tierRates)||!record(w.tierContext))return {};
  const {model,speed}=w.tierContext;
  if(!tierMode(model,speed))return {};
  const tierRates={};
  for(const level of EFFORTS)if(validRate(w.tierRates[level]))tierRates[level]=w.tierRates[level];
  return Object.keys(tierRates).length?{tierRates,tierContext:{model,speed}}:{};
}
function observe(windows,at,previous={},usage={},discontinuity=false){
  const history={},context=modelInfo(usage);
  for(const w of windows){
    if(!period(w))continue;
    delete w.recentRate;
    delete w.tierRates;
    delete w.tierContext;
    if(!instant(at)||!instant(w.resetAt)||w.resetAt<=at||w.resetAt-at>w.seconds*1000+2000||
        !valid(w.remaining)||w.remaining<0||w.remaining>100)continue;
    const points=[];
    const prior=previous?.[w.kind];
    let current=sample(at,w.remaining,w.resetAt,context.effort,context.speed||'',context.model||'',discontinuity);
    if(Array.isArray(prior)){
      for(const row of prior.slice(-62)){
        if(!Array.isArray(row)){points.length=0;continue;}
        const [time,remaining,reset]=row;
        if(!instant(time)||time>at||at-time>HOUR||!valid(remaining)||remaining<0||remaining>100||
           !instant(reset)||Math.abs(reset-w.resetAt)>2000){points.length=0;continue;}
        const last=points.at(-1);
        if(last&&(time<=last[0]||remaining>last[1]))points.length=0;
        const clean=sample(time,remaining,reset,row[3],row[4],row[5],row[6]);
        if(time===at){
          // Reopening a cached snapshot does not assign past usage to a new selection.
          if(remaining===w.remaining)current=clean;
          else points.length=0;
        }else points.push(clean);
      }
    }
    if(points.length&&w.remaining>points.at(-1)[1])points.length=0;
    const a=points.at(-2),b=points.at(-1);
    // Never collapse across a switch, even when A → B → A lasts just seconds.
    if(a&&b[0]-a[0]<60000&&!b[6]&&!current[6]&&sameMode(a,b)&&sameMode(b,current)&&
       (!b[3]||at-a[0]<=MAX_TIER_GAP))points.pop();
    points.push(current);
    const kept=points.slice(-62);
    const first=kept[0];
    if(at-first[0]>=MIN_SAMPLE_MS){
      const rate=(first[1]-w.remaining)*HOUR/(at-first[0]);
      if(validRate(rate))w.recentRate=rate;
    }
    Object.assign(w,measureTiers(kept,context));
    history[w.kind]=kept;
  }
  return history;
}
// Only compare identical model/speed contexts. Zero is observed idle time,
// unlike null (no usable evidence).
function tierRate(w,usage,effort){
  const context=modelInfo(usage);
  const level=effort??context.effort;
  if(!period(w)||!EFFORTS.includes(level)||w.tierContext?.model!==(context.model||'')||
      w.tierContext?.speed!==(context.speed||''))return null;
  const rate=w.tierRates?.[level];
  return validRate(rate)?rate:null;
}
// Forecast a continuous session at each *observed* pace, using the current
// balance. Compare both applicable limits. A five-hour window that renews
// before exhaustion cannot hide an earlier-than-refresh weekly shortfall.
function tierForecast(state,now=Date.now()){
  const context=modelInfo(state?.usage);
  const rows=state?.usage?.windows;
  if(!context.effort||!instant(now)||!instant(state.updatedAt)||!Array.isArray(rows)||rows.length>2||
     rows.some(w=>!record(w)||!valid(w.remaining)||w.remaining<0||w.remaining>100)||badge(state,now).stale)return [];
  const windows=rows.filter(period);
  if(!windows.length)return [];
  return EFFORTS.slice(2).map(effort=>{
    const row={effort,active:context.effort===effort,source:'unknown',kind:null,rate:null,hours:null,endsAt:null,beforeRefresh:null};
    const empty=windows.find(w=>w.remaining===0);
    if(empty)return {...row,source:'empty',kind:empty.kind,hours:0,endsAt:state.updatedAt,beforeRefresh:true};
    const estimates=[];
    for(const w of windows){
      const rate=tierRate(w,context,effort);
      if(rate===null||!valid(w.remaining)||w.remaining<=0||w.remaining>100||!instant(w.resetAt)||w.resetAt<=now||
         w.resetAt-state.updatedAt>w.seconds*1000+2000)return row;
      if(rate===0)continue;
      const endsAt=instant(state.updatedAt+w.remaining*HOUR/rate);
      if(!endsAt)continue;
      estimates.push({source:'measured',kind:w.kind,rate,hours:Math.max(0,endsAt-now)/HOUR,
        endsAt,beforeRefresh:endsAt<w.resetAt});
    }
    estimates.sort((a,b)=>Number(b.beforeRefresh)-Number(a.beforeRefresh)||a.endsAt-b.endsAt);
    return {...row,...estimates[0]};
  });
}
function burnRate(w,at,now=Date.now()){
  if(!period(w)||!instant(at)||at>now+2000||now-at>600000||!valid(w.remaining)||w.remaining<0||w.remaining>100)return null;
  if(w.resetAt!=null&&(!instant(w.resetAt)||w.resetAt<=now))return null;
  if(w.remaining===0)return {source:'empty',rate:null,hours:0,endsAt:at,beforeRefresh:true};
  if(!w.resetAt)return null;
  const elapsed=w.seconds*1000-(w.resetAt-at);
  if(elapsed<MIN_SAMPLE_MS)return null;
  const recent=validRate(w.recentRate);
  const spent=100-w.remaining;
  // Do not turn a flat sample, negligible use or an invalid period into an ETA.
  if(!recent&&spent<.5)return null;
  const rate=recent?w.recentRate:spent*HOUR/elapsed;
  if(!validRate(rate)||rate===0)return null;
  const hours=w.remaining/rate;
  const endsAt=at+hours*HOUR;
  if(!instant(endsAt))return null;
  return {source:recent?'recent':'average',rate,hours,endsAt,beforeRefresh:endsAt<w.resetAt};
}
function availableCredits(resets){
  if(!Number.isSafeInteger(resets?.available)||resets.available<=0||resets.available>1000000||
     resets.detailsKnown!==true||!Array.isArray(resets.details))return [];
  return resets.details.slice(0,Math.min(resets.available,20)).filter(record);
}
function fullDeadlines(resets){
  return availableCredits(resets).filter(fullCredit).map(c=>c.expiresAt).filter(at=>instant(at)!==null).sort((a,b)=>a-b);
}
// Future deadlines first. If none are known, an undated credit is more
// informative than a past deadline. When all have expired, show the latest.
function deadlineOrder(a,b,now){
  const rank=at=>!instant(at)?1:valid(now)&&at<=now?2:0;
  const ar=rank(a),br=rank(b);
  return ar-br||(ar===2?b-a:ar===1?0:a-b);
}
function nextReset(usage,now=Date.now(),fullOnly=false){
  if(!valid(now)||!Array.isArray(usage?.windows))return null;
  const kinds=usage.windows.filter(period).map(w=>w.kind);
  let next=null;
  for(const credit of availableCredits(usage.resets)){
    const scope=fullCredit(credit)?'full':credit.title==='Weekly reset'?'weekly':
      credit.title==='5-hour reset'?'fiveHour':null;
    if(!scope||scope!=='full'&&(fullOnly||!kinds.includes(scope)))continue;
    const deadline=instant(credit.expiresAt);
    if(!next||deadlineOrder(deadline,next.deadline,now)<0)next={scope,deadline};
  }
  return next;
}
// Keep the full-reset contract for older callers. The UI can also advise on
// a supported partial credit, but only for the matching observed allowance.
function advisor(state,now=Date.now()){
  return redemption(state,now,true);
}
function redemption(state,now=Date.now(),fullOnly=false){
  const windows=state?.usage?.windows;
  if(!instant(now)||!instant(state?.updatedAt)||!Array.isArray(windows)||windows.length>2||
     Array.from(windows).some(w=>!record(w)||!valid(w.remaining)||w.remaining<0||w.remaining>100||
       w.resetAt!=null&&(!instant(w.resetAt)||period(w)&&w.resetAt-state.updatedAt>w.seconds*1000+2000))||
     badge(state,now).stale)return null;
  const credit=nextReset(state.usage,now,fullOnly);
  if(!credit?.deadline||credit.deadline<=now||credit.deadline-now>=48*HOUR)return null;
  const {scope,deadline}=credit;
  const rows=windows.filter(w=>period(w)&&(scope==='full'||scope===w.kind));
  if(!rows.length)return null;
  const rates=rows.map(w=>{
    // Keep an observed zero for the selected tier. A flat trace must not
    // borrow a positive rate from another effort level.
    const recentRate=tierRate(w,state.usage)??w.recentRate;
    return {w,burn:burnRate({...w,recentRate},state.updatedAt,now)};
  });
  const first=rates.filter(x=>x.burn?.beforeRefresh&&x.burn.endsAt<deadline)
    .sort((a,b)=>a.burn.endsAt-b.burn.endsAt)[0];
  let reason='review';
  // A partial reset cannot unlock an already exhausted, unrelated allowance.
  const blocked=scope!=='full'&&windows.some(w=>period(w)&&w.kind!==scope&&w.remaining===0);
  if(!blocked){
    if(first)reason=first.burn.source==='empty'?'depleted':first.burn.endsAt<=now?'review':'shortfall';
    else if(rates.every(x=>x.burn))reason=rows.every(w=>w.resetAt<=deadline)?'refresh':'expiresFirst';
  }
  // A local planning heuristic, never a service guarantee or a write. Leave
  // five minutes to review and act. Inside that margin only "now" is useful.
  const target=reason==='shortfall'?first.burn.endsAt:reason==='depleted'?now:reason==='expiresFirst'?deadline:null;
  const windowStart=target===null?null:Math.max(now,Math.floor(target-15*60000));
  const windowEnd=target===null?null:Math.max(now,Math.floor(target-5*60000));
  return {deadline,reason,kind:first?.w.kind??null,endsAt:first?.burn.endsAt??null,
    scope,windowStart,windowEnd,due:windowStart===now,tone:expiryTone(deadline,now)};
}


const COLOR_KEYS=['percent','ring','background','pill','pillText','tooltip','tooltipText','tooltipBorder','track','warning','critical'];
const DARK_COLORS={percent:'#f4f4f4',ring:'#ededed',background:'#181818',pill:'#202020',pillText:'#d4d4d4',tooltip:'#202020',tooltipText:'#ededed',tooltipBorder:'#383838',track:'#353535',warning:'#f2b549',critical:'#ff6b78'};
const LIGHT_COLORS={percent:'#1f1f1f',ring:'#333333',background:'#ffffff',pill:'#f4f4f4',pillText:'#1f1f1f',tooltip:'#ffffff',tooltipText:'#1f1f1f',tooltipBorder:'#dcdcdc',track:'#e6e6e6',warning:'#9a5c00',critical:'#c4263b'};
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
const DEFAULTS={appearanceVersion:6,diameter:50,theme:'dark',language:'en',scale:1,position:'right',interval:30,badgeSource:'weekly',collapsed:false,hidden:false,point:null,colorOverrides:{},ringWidth:5,numberScale:.34,decimals:1,backgroundOpacity:100,fontWeight:700,roundCaps:true,track:true,shadow:true,glow:false,adaptiveColors:true,warningAt:30,criticalAt:10,metric:'remaining',showFiveHour:true,showPeriodTags:true,showPacing:true,widgetLayout:'row',tooltip:true,tooltipDelay:250,tooltipFontSize:14,tooltipWidth:300};
// Exact values are independent of convenient slider stops. Browser timers use
// signed 32-bit millisecond delays. Layout fits large sizes at paint time.
const MAX_DELAY=2147483647;
const MAX_INTERVAL=Math.floor(MAX_DELAY/1000);
const MAX_EXACT=Number.MAX_SAFE_INTEGER;
const NUMERIC_SPECS={
  diameter:{default:50,rail:[32,150],limits:[20,MAX_EXACT],legacyMax:400,step:1,integer:true,unit:'px'},
  ringWidth:{default:5,rail:[1,12],limits:[.5,MAX_EXACT],legacyMax:40,step:.5,integer:false,unit:'px'},
  numberScale:{default:34,rail:[22,48],limits:[10,MAX_EXACT],legacyMax:75,step:1,integer:false,unit:'%',scale:100},
  backgroundOpacity:{default:100,rail:[0,100],limits:[0,100],step:1,integer:false,unit:'%'},
  warningAt:{default:30,rail:[10,60],limits:[0,95],step:5,integer:true,unit:'%'},
  criticalAt:{default:10,rail:[5,30],limits:[0,90],step:5,integer:true,unit:'%'},
  tooltipFontSize:{default:14,rail:[12,20],limits:[9,MAX_EXACT],legacyMax:36,step:1,integer:true,unit:'px'},
  tooltipWidth:{default:300,rail:[240,420],limits:[160,MAX_EXACT],legacyMax:720,step:10,integer:true,unit:'px'},
  tooltipDelay:{default:250,rail:[0,1500],limits:[0,MAX_DELAY],legacyMax:10000,step:50,integer:true,unit:'ms'},
  interval:{default:30,rail:[30,300],limits:[30,MAX_INTERVAL],legacyMax:3600,step:5,integer:true,unit:'s'}
};
function numericLimits(key,input={},legacy=false){
  const spec=NUMERIC_SPECS[key];
  const [min,max]=spec.limits;
  let upper=legacy&&spec.legacyMax!==undefined?spec.legacyMax:max;
  if(key==='ringWidth')upper=Math.min(upper,Math.floor((input.diameter??DEFAULTS.diameter)/4)/2);
  if(key==='criticalAt')upper=Math.min(upper,input.warningAt??DEFAULTS.warningAt);
  return [min,upper];
}
function effectiveDefault(key,input={}){
  if(key==='ringWidth'){const d=valid(input?.diameter)?Math.round(Math.max(20,Math.min(MAX_EXACT,input.diameter))):DEFAULTS.diameter;return Math.min(DEFAULTS.ringWidth,Math.floor(d/4)/2);}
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
  const diameter=Math.round(Math.max(20,Math.min(legacy?NUMERIC_SPECS.diameter.legacyMax:MAX_EXACT,sourceDiameter)));
  const numberSetting=key=>{
    const spec=NUMERIC_SPECS[key],scale=spec.scale||1;
    const max=legacy&&spec.legacyMax!==undefined?spec.legacyMax:spec.limits[1];
    const value=bounded(key,spec.limits[0]/scale,max/scale,DEFAULTS[key]);
    return spec.integer?Math.round(value):value;
  };
  const theme=['system','light','dark'].includes(s.theme)?(![2,3,4,5,6].includes(s.appearanceVersion)&&s.theme==='system'?'dark':s.theme):'dark';
  const source=s.colorOverrides&&typeof s.colorOverrides==='object'?s.colorOverrides:(s.colors&&typeof s.colors==='object'?s.colors:{});
  const colorOverrides={};for(const key of COLOR_KEYS){const value=color(source[key]);if(value)colorOverrides[key]=value;}
  const colors={...palette(theme),...colorOverrides};
  const warningAt=Math.round(bounded('warningAt',0,95,30));
  const criticalAt=Math.min(warningAt,Math.round(bounded('criticalAt',0,90,10)));
  return {appearanceVersion:6,diameter,theme,language:['en','ru','system'].includes(s.language)?s.language:'en',scale:[.9,1,1.1].includes(s.scale)?s.scale:1,position:['left','right'].includes(s.position)?s.position:'right',interval:numberSetting('interval'),badgeSource:['weekly','fiveHour','lowest'].includes(s.badgeSource)?s.badgeSource:'weekly',collapsed:s.collapsed===true,hidden:s.hidden===true,point,
    colors,colorOverrides,ringWidth:Math.min(Math.floor(diameter/4)/2,oldAppearance&&s.ringWidth===3?5:numberSetting('ringWidth')),numberScale:numberSetting('numberScale'),decimals:[0,1,2].includes(s.decimals)?s.decimals:1,
    backgroundOpacity:bounded('backgroundOpacity',0,100,100),fontWeight:preBold&&(s.fontWeight===500||oldAppearance&&s.fontWeight===600)?700:[400,500,600,700].includes(s.fontWeight)?s.fontWeight:700,roundCaps:s.roundCaps!==false,track:oldAppearance||s.track!==false,shadow:oldAppearance||s.shadow!==false,glow:s.glow===true,adaptiveColors:preAdaptive||s.adaptiveColors!==false,warningAt,criticalAt,metric:['remaining','used'].includes(s.metric)?s.metric:'remaining',showFiveHour:s.showFiveHour!==false,showPeriodTags:s.showPeriodTags!==false,showPacing:s.showPacing!==false,widgetLayout:['row','column'].includes(s.widgetLayout)?s.widgetLayout:'row',tooltip:s.tooltip!==false,tooltipDelay:numberSetting('tooltipDelay'),tooltipFontSize:numberSetting('tooltipFontSize'),tooltipWidth:numberSetting('tooltipWidth')};
}
function resetAppearance(input){const previous=settings(input);return settings({...previous,appearanceVersion:6,diameter:50,theme:'dark',scale:1,ringWidth:5,numberScale:.34,decimals:1,backgroundOpacity:100,fontWeight:700,roundCaps:true,track:true,shadow:true,glow:false,adaptiveColors:true,warningAt:30,criticalAt:10,metric:'remaining',showFiveHour:true,showPeriodTags:true,showPacing:true,widgetLayout:'row',tooltip:true,tooltipDelay:250,tooltipFontSize:14,tooltipWidth:300,colorOverrides:{}});}
const BASE_SETTINGS_KEYS=['appearanceVersion','diameter','theme','language','scale','position','interval','collapsed','hidden','point','colorOverrides','ringWidth','numberScale','decimals','backgroundOpacity','fontWeight','roundCaps','track','shadow','adaptiveColors','tooltip','tooltipDelay','tooltipFontSize','tooltipWidth'];
const SETTINGS_KEYS=[...BASE_SETTINGS_KEYS,'glow','showFiveHour','showPeriodTags','showPacing','widgetLayout','warningAt','criticalAt','metric','badgeSource'];
const APPEARANCE_KEYS=['appearanceVersion','diameter','theme','scale','ringWidth','numberScale','decimals','backgroundOpacity','fontWeight','roundCaps','track','shadow','glow','adaptiveColors','warningAt','criticalAt','metric','showFiveHour','showPeriodTags','showPacing','widgetLayout','tooltip','tooltipDelay','tooltipFontSize','tooltipWidth','colorOverrides'];
function exportSettings(input,extensionVersion=''){
  const cfg=settings(input);
  return {format:'chatgpt-limit-live-settings',version:1,extensionVersion:String(extensionVersion).slice(0,32),exportedAt:new Date().toISOString(),settings:Object.fromEntries(SETTINGS_KEYS.map(key=>[key,cfg[key]]))};
}
function exportAppearance(input,extensionVersion='',saveState='saved'){
  const cfg=settings(input);
  return {format:'chatgpt-limit-live-appearance',version:1,scope:'appearance',extensionVersion:String(extensionVersion).slice(0,32),saveState:['idle','saving','saved','error'].includes(saveState)?saveState:'saved',exportedAt:new Date().toISOString(),units:{diameter:'px',ringWidth:'px',numberScale:'ratio',backgroundOpacity:'%',warningAt:'%',criticalAt:'%',tooltipDelay:'ms',tooltipFontSize:'px',tooltipWidth:'px'},appearance:Object.fromEntries(APPEARANCE_KEYS.map(key=>[key,cfg[key]]))};
}
function validateConfigFields(s,required,allowed,fail,version){
  const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
  if(!object(s)||![4,5,6].includes(s.appearanceVersion))fail();
  if(Object.keys(s).some(key=>!allowed.includes(key))||required.some(key=>!Object.prototype.hasOwnProperty.call(s,key)))fail();
  if(Object.prototype.hasOwnProperty.call(s,'language')&&!['en','ru','system'].includes(s.language))fail();
  if(Object.prototype.hasOwnProperty.call(s,'position')&&!['left','right'].includes(s.position))fail();
  if(!['dark','light','system'].includes(s.theme)||![.9,1,1.1].includes(s.scale)||![400,500,600,700].includes(s.fontWeight)||![0,1,2].includes(s.decimals))fail();
  // Continue rejecting corrupt v1 backups against their original domains.
  const legacy=s.appearanceVersion<6||/^1\./.test(String(version));
  for(const [key,spec] of Object.entries(NUMERIC_SPECS)){
    if(!Object.prototype.hasOwnProperty.call(s,key))continue;
    const [min,max]=numericLimits(key,s,legacy),scale=spec.scale||1;
    if(!valid(s[key])||s[key]<min/scale||s[key]>max/scale||spec.integer&&!Number.isSafeInteger(s[key]))fail();
  }
  for(const key of ['collapsed','hidden','roundCaps','track','shadow','glow','adaptiveColors','tooltip','showFiveHour','showPeriodTags','showPacing']){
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
  validateConfigFields(s,required,SETTINGS_KEYS,fail,data.extensionVersion);
  return settings({...s,appearanceVersion:6});
}
function importAppearance(text,currentCfg={}){
  const fail=()=>{throw Object.assign(new Error('Invalid appearance snapshot'),{code:'settingsImport'});};
  if(typeof text!=='string'||text.length>65536)fail();
  let data;try{data=JSON.parse(text)}catch{fail()}
  const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
  if(!object(data)||data.format!=='chatgpt-limit-live-appearance'||data.version!==1||!object(data.appearance))fail();
  const a=data.appearance;
  const optional=['glow','showPeriodTags','showPacing','warningAt','criticalAt','metric'];
  if(a.appearanceVersion<6)optional.push('showFiveHour','widgetLayout');
  const required=APPEARANCE_KEYS.filter(key=>!optional.includes(key));
  validateConfigFields(a,required,APPEARANCE_KEYS,fail,data.extensionVersion);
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
  const secondary=windows.find(w=>w!==primary&&w.kind==='fiveHour')||null;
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
// RGB values are portable settings. Paint them with equal channels while
// preserving the original values on import and export.
function gray(hex){
  const c=color(hex);
  if(!c)return '#808080';
  const rgb=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
  const channel=Math.round(255*(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]));
  return '#'+channel.toString(16).padStart(2,'0').repeat(3);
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
  const cleanRows=rows=>(Array.isArray(rows)?rows:[]).slice(0,2).filter(w=>valid(w?.remaining)&&w.remaining>=0&&w.remaining<=100).map(w=>({kind:['weekly','fiveHour','other','unknown'].includes(w.kind)?w.kind:'unknown',seconds:valid(w.seconds)&&w.seconds>0&&w.seconds<=Number.MAX_SAFE_INTEGER/1000?w.seconds:null,remaining:w.remaining,used:Math.round((100-w.remaining)*1e6)/1e6,resetAt:instant(w.resetAt),...(validRate(w.recentRate)?{recentRate:w.recentRate}:{}),...cleanTierRates(w)}));
  const windows=cleanRows(input.usage?.windows);
  const r=input.usage?.resets;
  const safeResets=resetCredits(resetWire(r));
  const usage=windows.length?{
    plan:plain(input.usage.plan,40),windows,...modelInfo(input.usage),
    additional:(Array.isArray(input.usage.additional)?input.usage.additional:[]).slice(0,12)
      .map(p=>({name:plain(p?.name),windows:cleanRows(p?.windows)})).filter(p=>p.windows.length),
    resets:safeResets
  }:null;
  return {status:statuses.includes(input.status)?input.status:'loading',usage,updatedAt:valid(input.updatedAt)&&input.updatedAt>0&&input.updatedAt<Date.now()+60000?input.updatedAt:0,interval:valid(input.interval)&&input.interval>=30&&input.interval<=MAX_INTERVAL?Math.round(input.interval):30};
}
function badge(state={},now=Date.now(),cfg={}) {
  const w=selectBadgeWindow(state,cfg);
  const stale=!!w&&(state.status!=='current'||!state.updatedAt||state.updatedAt>now+2000||now-state.updatedAt>Math.min(600000,Math.max((state.interval||30)*2500,90000))||state.usage.windows.some(row=>row.resetAt!==null&&row.resetAt<=now));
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
  invalidate(hint=null) {this.epoch++;this.hint=hint;this.key=null;this.busy=null;this.controller?.abort();this.emit({usage:null,status:'switching',updatedAt:0,profileKey:null});}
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
      if(this.key!==auth.key){this.key=auth.key;this.emit({usage:null,updatedAt:0,status:'loading',profileKey:null});}
      confirmed=true;
      const result=await this.io.usage(auth,controller.signal);
      if(!current())return;
      const latest=await this.io.session(controller.signal);
      if(!current())return;
      const after=identity(latest,this.hint);
      // A pinned workspace header can otherwise mask a mid-request change of
      // the underlying session's default account for this same signed-in user.
      if(after.key!==auth.key||this.hint&&session.account?.id!==latest.account?.id){
        this.invalidate();return;
      }
      const usage=result.normalized||normalize(result);
      // Defer all cache writes until the second session read verifies the
      // account. Never publish an old response into a new workspace.
      if(result.commit){
        try{await result.commit();}catch{/* Monitoring also works without storage. */}
        if(!current())return;
      }
      const updatedAt=result.updatedAt||Date.now();this.failures=0;
      this.emit({usage,updatedAt,status:'current',retryAt:0,code:null,profileKey:result.profileKey});
    } catch(error) {
      if(!current())return;
      this.failures++;
      const wait=Math.max(30000*Math.pow(2,Math.min(this.failures-1,4)),Math.min(Number(error.retryAfter)||0,86400000));
      const status=error.status===401?'signedOut':error.status===403?'forbidden':error.status===429?'limited':error.code==='schema'?'unsupported':error.code==='identity'?'identity':'offline';
      this.emit({usage:confirmed&&![401,403].includes(error.status)?this.state.usage:null,status,retryAt:Date.now()+wait,code:error.code||error.status||'network'});
    } finally {if(this.controller===controller)this.controller=null;}
  }
}
const api={shortcutCode,nextReset,redemption,POOL,ASTRA,INSTANT,MODELS,EFFORTS,tierForecast,tierRate,effortLevel,selectedContext,publicSnapshot,profileKind,fullCredit,fullDeadlines,observe,burnRate,advisor,modelInfo,expiryTone,DEFAULTS,NUMERIC_SPECS,numericLimits,effectiveDefault,normalize,settings,identity,Monitor,place,anchor,snapshot,badge,color,gray,contrast,resetAppearance,tooltipPlace,COLOR_KEYS,palette,resetCredits,resetWire,exportSettings,exportAppearance,importSettings,importAppearance,importSnapshot,pacing,pillGeometry,selectWindows,selectBadgeWindow,limitTone};root.LimitLiveCore=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
