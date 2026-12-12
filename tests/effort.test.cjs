'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../extension/core.js');
const T=1700000000000,MIN=60000,H=60*MIN;
const high={model:C.ASTRA,speed:'fast',effort:'high'};
const week=(remaining=80,resetAt=T+36*H)=>({kind:'weekly',seconds:604800,remaining,resetAt});
const short=(remaining=65,resetAt=T+3*H)=>({kind:'fiveHour',seconds:18000,remaining,resetAt});
function state(windows,updatedAt=T,context=high){
  return {status:'current',updatedAt,usage:{...context,windows,additional:[]}};
}
const series=(rows,context=high)=>{
  let history={},s;
  for(const [minutes,effort,left,shortLeft,cut=false] of rows){
    const windows=[week(left)];
    if(shortLeft!=null)windows.push(short(shortLeft));
    s=state(windows,T+minutes*MIN,{...context,effort});
    history=C.observe(windows,s.updatedAt,history,s.usage,cut);
  }
  return {history,s};
};
const forecast=s=>C.tierForecast(s,s.updatedAt);

test('all five tiers accept exact selected labels, ordinal metadata and native dot controls',()=>{
  assert.deepEqual(C.EFFORTS,['low','medium','high','max','ultra']);
  const ru=['Низкое','Среднее','Высокое','Максимальный','Ультра'];
  C.EFFORTS.forEach((tier,i)=>{
    for(const input of [tier.toUpperCase(),ru[i],i+1,'Dot-'+(i+1),{level:i+1},{value:tier},{dots:i+1},tier+' (Dot-'+(i+1)+')']){
      assert.equal(C.effortLevel(input),tier);
      assert.equal(C.modelInfo({reasoning_effort:input}).effort,tier);
    }
  });
  assert.equal(C.effortLevel('Light'),'low');
  assert.equal(C.effortLevel('effort: 5/5'),'ultra');
});
test('effort is never guessed from prompts, a plan, unrelated models, or arbitrary tier strings',()=>{
  for(const bad of [0,6,5.1,-1,{},[],true,NaN,null,undefined,'Dot-50','Ultra (Dot-4)','very high','max@secret','Ultrafast','high and max']){
    assert.equal(C.effortLevel(bad),'');
    assert.deepEqual(C.modelInfo({reasoning_effort:bad}),{});
  }
  assert.deepEqual(C.modelInfo({plan:'ultra',title:'max',name:'High',service_tier:'ultra',message:'Dot-5'}),{});
  assert.deepEqual(C.modelInfo({model:'gpt-6.3-astra-ultrafast'}),{model:C.ASTRA,speed:'ultrafast'});
});
test('Astra and Sol slug allowlist has sharp model and effort boundaries',()=>{
  for(const model of ['GPT-6.3 Astra','GPT-6.2 Astra','GPT-6.2 Sol','GPT-6 Astra','GPT-6.1 Sol']){
    const slug=model.toLowerCase().replace(' ','-')+'-ultra-fast-2026-12-01';
    const selection={model,effort:'ultra',speed:'fast'};
    assert.deepEqual(C.modelInfo({model_slug:slug}),selection);
    assert.deepEqual(C.modelInfo(selection),selection);
  }
  for(const model of ['GPT-6.31 Astra','gpt-6.2-sol-ultra-private','gpt-6.3-astra-maximal','gpt-6.3-astra-dot-6']){
    assert.deepEqual(C.modelInfo({model}),{});
  }
});
test('nested selected model, explicit speed, and reasoning survive usage and public snapshot projection',()=>{
  const weekly={remaining_percentage:66.75,reset_at:T+6*H};
  for(const descriptor of [
    {selected_model:{slug:'gpt-6.3-astra',effort_level:'Dot-5',speed:{multiplier:1.5}}},
    {model_context:{model:C.ASTRA,reasoning:{effort:'Ultra'},speed:'⚡ 1.5x speed'}},
    {active_model:C.ASTRA,thinking_effort:'Ultra',speed_multiplier:'1,5×'},
    {active_model:'gpt-6.3-astra-dot-5',speedMultiplier:'1.5x'},
    {current_model:{name:C.ASTRA,reasoningEffort:'Ultra',speed:{label:'1.5× Speed'}}}
  ]){
    const usage=C.normalize({unified_pool:{...descriptor,weekly}},T);
    const safe=C.publicSnapshot({status:'current',usage,updatedAt:T});
    assert.deepEqual(C.modelInfo(safe.usage),{model:C.ASTRA,speed:'fast',effort:'ultra'});
    assert.equal(safe.usage.windows[0].remaining,66.75);
    assert.deepEqual(C.publicSnapshot(safe),safe);
  }
});
test('overrides drop incompatible parent metadata without treating Ultra as a speed multiplier',()=>{
  assert.deepEqual(C.selectedContext(high,{model:'gpt-6.2-sol'}),{model:'GPT-6.2 Sol'});
  assert.deepEqual(C.selectedContext(high,{active_model:'unknown'}),{});
  assert.deepEqual(C.selectedContext(high,{active_model:'instant',speed:'fast',effort:'ultra'}),{model:'Instant'});
  assert.deepEqual(C.selectedContext(high,{reasoning_effort:'private',speed_multiplier:2}),{model:C.ASTRA});
  assert.deepEqual(C.selectedContext(high,{effort:'ultra'}),{...high,effort:'ultra'});
  assert.deepEqual(C.modelInfo({effort:'Ultra'}),{effort:'ultra'});
  assert.deepEqual(C.modelInfo({speed:'ultrafast'}),{speed:'ultrafast'});
});
test('only same-tier intervals contribute. Switch gaps do not count as consumption for either tier',()=>{
  const {s}=series([[0,'high',90],[5,'high',88],[6,'max',85],[11,'max',82],[12,'ultra',80],[17,'ultra',76]]);
  const rows=forecast(C.publicSnapshot(s));
  assert.deepEqual(rows.map(r=>[r.effort,r.rate,r.active]),[['high',24,false],['max',36,false],['ultra',48,true]]);
  for(const item of rows){
    assert.equal(item.source,'measured');
    assert.equal(item.kind,'weekly');
    assert.equal(item.beforeRefresh,true);
    assert.equal(item.endsAt,s.updatedAt+76*H/item.rate);
    assert.equal(item.hours,76/item.rate);
  }
  assert.equal(C.tierRate(s.usage.windows[0],s.usage),48);
  assert.equal(C.tierRate(s.usage.windows[0],s.usage,'high'),24);
  assert.equal(C.tierRate(s.usage.windows[0],s.usage,'low'),null);
});
test('time-weighted rates include flat samples, preserve all five tiers, and compare the requested three',()=>{
  const {s}=series([[0,'low',99],[5,'low',98],[6,'medium',97],[11,'medium',95],
    [12,'high',94],[17,'high',93],[18,'max',91],[23,'max',89],[24,'ultra',88],[29,'ultra',85],
    [30,'high',84],[40,'high',84],[41,'low',83]]);
  assert.deepEqual(s.usage.windows[0].tierRates,{low:12,medium:24,high:4,max:24,ultra:36});
  assert.deepEqual(forecast(s).map(r=>[r.active,r.rate]),[[false,4],[false,24],[false,36]]);
});
test('5h may constrain a personal account first, but a natural refresh before depletion is excluded',()=>{
  const {s}=series([[0,'high',25,45],[5,'high',24,40]]);
  const item=forecast(s)[0];
  assert.deepEqual([item.kind,item.rate,item.hours,item.beforeRefresh],['fiveHour',60,40/60,true]);
  s.usage.windows[1].resetAt=s.updatedAt+30*MIN;
  assert.equal(forecast(s)[0].kind,'weekly');
  s.usage.windows[0].resetAt=s.updatedAt+H;
  assert.equal(forecast(s)[0].beforeRefresh,false);
  delete s.usage.windows[1].tierRates;
  assert.equal(forecast(s)[0].source,'unknown');
});
test('elapsed time advances an absolute forecast without moving its exhaustion date',()=>{
  const {s}=series([[0,'high',90],[5,'high',85]]);
  const a=forecast(s)[0],b=C.tierForecast(s,s.updatedAt+MIN)[0];
  assert.equal(b.endsAt,a.endsAt);
  assert.equal(b.hours,(a.endsAt-s.updatedAt-MIN)/H);
});
test('a depleted balance affects all scenarios even with no rate. Flat or negligible evidence never invents an ETA',()=>{
  const {s}=series([[0,'high',55],[5,'high',55]]);
  assert.equal(C.tierRate(s.usage.windows[0],s.usage),0);
  assert.ok(forecast(s).every(r=>r.source==='unknown'&&r.hours===null));
  assert.ok(forecast(state([week(80),short(0)])).every(r=>r.source==='empty'&&r.kind==='fiveHour'&&r.hours===0));
  assert.ok(forecast(state([week(10)])).every(r=>r.source==='unknown'));
});
test('a tier estimate is suppressed on stale, malformed, missing effort or Instant state',()=>{
  const {s}=series([[0,'high',90],[5,'high',85]]);
  assert.deepEqual(C.tierForecast(s,s.updatedAt+2*MIN),[]);
  assert.deepEqual(C.tierForecast(s,s.updatedAt-3000),[]);
  assert.deepEqual(forecast({...s,status:'offline'}),[]);
  for(const context of [{},{...high,model:'Instant'}])assert.deepEqual(forecast(state([week()],T,context)),[]);
  for(const rows of [[week(5,T)],[],[null],[week(-1)],[week(101)],{},[week(),week(),week()]])
    assert.deepEqual(forecast(state(rows)),[]);
});
test('speed is a cohort label, not a billing factor, and model changes never inherit observations',()=>{
  for(const mode of ['fast','standard','ultrafast']){
    const ctx={...high,speed:mode};
    const {s,history}=series([[0,'high',91],[5,'high',90]],ctx);
    assert.equal(forecast(s)[0].rate,12);
    for(const context of [{...ctx,speed:mode==='fast'?'standard':'fast'},{...ctx,model:'GPT-6.2 Sol'}]){
      assert.equal(forecast(state(s.usage.windows,s.updatedAt,context))[0].source,'unknown');
      const w=week(89);
      C.observe([w],T+6*MIN,history,context);
      assert.equal(w.tierRates,undefined);
    }
  }
});
test('a sub-minute detour is never compressed into an apparent same-tier interval',()=>{
  const {s}=series([[0,'high',90],[.25,'max',85],[.5,'high',80],[5.5,'high',79]]);
  assert.deepEqual(s.usage.windows[0].tierRates,{high:12});
  const flagged=series([[0,'high',90],[5,'high',70,null,true],[10,'high',69]]);
  assert.deepEqual(flagged.s.usage.windows[0].tierRates,{high:12});
  const cached=week(69);
  const replay=C.observe([cached],T+10*MIN,flagged.history,high);
  assert.deepEqual(cached.tierRates,{high:12});
  assert.deepEqual(replay,flagged.history);
});
test('a replay cannot retroactively assign a cached reading to a new effort',()=>{
  const {history}=series([[0,'high',90],[5,'high',85]]);
  const replay=C.observe([week(85)],T+5*MIN,history,{...high,effort:'max'});
  assert.deepEqual(replay,history);
  const w=week(82);
  C.observe([w],T+10*MIN,replay,{...high,effort:'max'});
  assert.deepEqual(w.tierRates,{high:60});
});
test('short exposure, suspended tabs, reversals, refunds and changed deadlines invalidate attribution',()=>{
  const {history}=series([[0,'high',90]]);
  for(const [w,at] of [[week(89),T+5*MIN-1],[week(85),T+10*MIN+1],[week(89),T-1],
    [week(92),T+6*MIN],[week(82,T+30*H),T+6*MIN]]){
    C.observe([w],at,history,high);
    assert.equal(w.tierRates,undefined);
  }
  const exact=week(89);
  C.observe([exact],T+10*MIN,history,high);
  assert.equal(exact.tierRates.high,6);
  C.observe([exact],T+2*H,history,high);
  assert.equal(exact.tierRates,undefined);
});
test('legacy history continues to report aggregate pace without falsely attributing a tier',()=>{
  const legacy=C.observe([week(90)],T);
  const w=week(89);
  C.observe([w],T+5*MIN,legacy,high);
  assert.equal(w.recentRate,12);
  assert.equal(w.tierRates,undefined);
});
test('high-frequency updates keep a bounded moving hour for the active tier',()=>{
  let h={},w;
  for(let i=0;i<=780;i++){
    w=week(95-i/12);
    h=C.observe([w],T+5000*i,h,high);
    assert.ok(h.weekly.length<=62);
  }
  assert.equal(h.weekly[0][0],T+5*MIN);
  assert.equal(w.recentRate,60);
  assert.equal(w.tierRates.high,60);
});
test('public snapshots and cached observations strip unrecognized labels, nested values, histories and invalid rates',()=>{
  const {s}=series([[0,'high',90],[5,'high',85]]);
  const w=s.usage.windows[0];
  Object.assign(w.tierRates,{secret:42,ultra:Infinity,max:-1,medium:'private',low:1201});
  w.tierContext.account='private';w.history=['private'];
  const projected=C.publicSnapshot(s);
  assert.deepEqual(projected.usage.windows[0].tierRates,{high:60});
  assert.doesNotMatch(JSON.stringify(projected),/secret|private|history|account/);
  w.tierContext.model='private';
  assert.equal(C.publicSnapshot(s).usage.windows[0].tierRates,undefined);
  const history=C.observe([week(84)],T+5*MIN,{weekly:[[T,90,w.resetAt,'high','fast','private']]},high);
  assert.doesNotMatch(JSON.stringify(history),/private/);
});
