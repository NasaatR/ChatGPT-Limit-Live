'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const C=require('../extension/core.js');
const H=3600000,NOW=Date.parse('2026-12-12T10:00:00Z'),MIN=60000;
const week=(left=40,reset=NOW+84*H)=>({kind:'weekly',seconds:604800,remaining:left,used:100-left,resetAt:reset});
const short=(left=50,reset=NOW+2*H)=>({kind:'fiveHour',seconds:18000,remaining:left,used:100-left,resetAt:reset});
const credit=(delta=12*H)=>({full:true,title:'Full reset',expiresAt:NOW+delta});
function current(windows=[week()],list=[credit()]){
  return {status:'current',updatedAt:NOW,usage:{plan:'business',windows,additional:[],
    resets:{available:list.length,detailsKnown:true,details:list}}};
}
class Clock extends Date{static now(){return NOW;}}
const script=file=>fs.readFileSync(__dirname+'/../extension/'+file+'.js','utf8');
function ui(lang='en'){
  const ctx=vm.createContext({LimitLiveCore:C,navigator:{language:lang},Intl,Date:Clock});
  vm.runInContext(script('ui'),ctx);ctx.LimitLiveUI.setLanguage(lang);return ctx.LimitLiveUI;
}
const weekly={remaining_percentage:82.75,limit_window_minutes:10080,reset_at:NOW+24*H};
const counter={primary_window:{remaining_percent:17,limit_window_seconds:18000}};
test('2.4.0 matches the package and MV3 manifest and adds no network permissions',()=>{
  const manifest=require('../extension/manifest.json');
  assert.equal(manifest.version,'2.4.0');
  assert.equal(manifest.version,require('../package.json').version);
  assert.equal(manifest.host_permissions,undefined);
  assert.deepEqual(manifest.permissions,['storage','alarms','nativeMessaging']);
});
test('combined variants win over a separate meter and never inherit its 5h period',()=>{
  for(const payload of [{combined_pool:{weekly}},{rate_limits:{work_codex_excel:{windows:[weekly]}}},
    {usage_pools:[{products:['Codex','ChatGPT for Excel','ChatGPT Work'],windows:[weekly]}]},
    {pools:[{name:'Shared ChatGPT Work, Codex and Excel pool',weekly}]},
    {rate_limits:[{limit_id:'opaque',limit_name:'Excel / Work / Codex',rate_limit:{weekly}}]}]){
    const n=C.normalize({...payload,rate_limit:counter},NOW);
    assert.deepEqual(n.windows,[week(82.75,NOW+24*H)]);
    assert.deepEqual(n.additional,[]);
  }
});
test('reject inconsistent percentages and Chat-only or Instant-only counters',()=>{
  for(const raw of [
    {combined_pool:{weekly:{...weekly,used_percent:30}}},
    {shared_pool:{windows:[{...weekly,model:'instant'}]}},
    {rate_limit:{...counter,scope:'GPT-6.3 Instant'}},
    {rate_limit:{...counter,model_slug:'gpt-6-instant'}}]){
    assert.throws(()=>C.normalize(raw,NOW),{code:'schema'});
  }
});
test('model object and speed metadata are canonical, idempotent and do not rescale usage',()=>{
  for(const selection of [{active_model:{slug:'GPT-6.3-Astra',speed:{multiplier:1.5}}},
    {model:{name:C.ASTRA},speed:'1.5×'},{model_slug:'gpt-6.3-astra',speed_multiplier:'1.5x'},
    {model_context:{model:C.ASTRA,speed:1.5}}]){
    const n=C.normalize({combined_pool:{...selection,weekly}},NOW);
    assert.deepEqual(C.modelInfo(n),{model:C.ASTRA,speed:'fast'});
    assert.equal(n.windows[0].remaining,82.75);
    assert.match(ui().poolHTML(n),/Fast 1\.5x · Speed/);
    assert.match(ui('ru').poolHTML(n),/Скорость/);
  }
  assert.deepEqual(C.modelInfo({speed:'standard',speed_multiplier:1.5}),{speed:'standard'});
  assert.deepEqual(C.modelInfo({speed:'unknown',model:'gpt-6.31-astra'}),{});
  assert.deepEqual(C.modelInfo({model:'gpt-6.3-astra-ultrafast'}),{model:C.ASTRA,speed:'ultrafast'});
});
test('Instant context is distinct from an explicitly reported shared allowance',()=>{
  const n=C.normalize({model:C.ASTRA,speed:'fast',combined_pool:{weekly,active_model:'gpt-6-instant'},
    additional_rate_limits:[{name:'GPT-6.3 Instant',rate_limit:counter},{model:'instant',rate_limit:counter}]},NOW);
  assert.deepEqual(C.modelInfo(n),{model:'Instant'});
  assert.equal(n.additional.length,0);
  assert.match(ui().poolHTML(n),/0 shared usage/);
  assert.doesNotMatch(ui().poolHTML(n),/Astra|1\.5x/);
  assert.match(ui('ru').poolHTML(n),/лимита 0/);
  assert.equal(n.windows[0].remaining,82.75);
});
test('a use_by_timestamp is distinct from grant and refresh, weekly-only is not a full credit',()=>{
  const n=C.normalize({rate_limit:counter,saved_resets:{available_count:3,items:[
    {type:'full',status:'available',use_by_timestamp:NOW+H,expires_at:NOW+H*9},
    {type:'weekly',status:'available',use_by:NOW+1},
    {type:'full',status:'available',granted_at:NOW+H*2}
  ]}});
  assert.deepEqual(C.fullDeadlines(n.resets),[NOW+H]);
});
test('public storage projection retains quota values but never copies account, arbitrary labels or grant IDs',()=>{
  const s=current();
  Object.assign(s.usage,{plan:'test@example.invalid',email:'private',token:'secret',
    additional:[{name:'workspace-private',windows:[week()]}]});
  Object.assign(s.usage.resets.details[0],{title:'Secret Bearer field',id:'secret-credit'});
  const safe=C.publicSnapshot({...s,profileKey:'secret',accountSuffix:'secret'});
  assert.doesNotMatch(JSON.stringify(safe),/secret|private|@|bearer|profileKey|accountSuffix/i);
  assert.equal(safe.usage.resets.details[0].title,'Full reset');
  assert.equal(safe.usage.windows[0].remaining,40);
});
test('confirm identity before committing even a perfectly valid response',async()=>{
  let id=0,commits=0;
  const session=()=>({user:{id:String(id++)},account:{id:'workspace'},accessToken:'test-only'});
  const usage=()=>({normalized:current().usage,commit:()=>commits++});
  const m=new C.Monitor({session,usage});
  await m.refresh();assert.equal(commits,0);assert.equal(m.state.status,'switching');
  m.io.session=()=>({user:{id:'u'},account:{id:'test'},accessToken:'test-only'});
  await m.refresh();assert.equal(commits,1);assert.equal(m.state.status,'current');
  assert.equal('accountSuffix' in m.state,false);
});
test('measurement cadence preserves the oldest observation within an hour',()=>{
  let history={},row;
  for(let i=0;i<=720;i++){
    row=week(90-i/12);
    history=C.observe([row],NOW-H+i*5000,history);
  }
  assert.ok(history.weekly.length<=62);
  assert.equal(history.weekly[0][0],NOW-H);
  assert.equal(row.recentRate,60);
  const p=C.burnRate(row,NOW,NOW);
  assert.deepEqual([p.source,p.rate,p.hours,p.endsAt],['recent',60,.5,NOW+H/2]);
});
test('recent rate is window-specific and survives storage projection without history',()=>{
  const history=C.observe([week(80),short(95)],NOW-H/2);
  const rows=[week(70),short(70)];
  C.observe(rows,NOW,history);
  assert.deepEqual(rows.map(w=>w.recentRate),[20,50]);
  const clean=C.publicSnapshot({...current(rows),updatedAt:Date.now(),history});
  assert.equal(clean.usage.windows[0].recentRate,20);
  assert.ok(!JSON.stringify(clean).includes('history'));
});
test('window changes, refunds, time reversal, old history and short intervals reset the sample',()=>{
  const base=C.observe([week(50)],NOW-H/2);
  for(const [w,time] of [[week(60),NOW],[week(40,NOW+83*H),NOW],[week(),NOW+H],[week(),NOW-H],[week(),NOW-H/2+MIN]]){
    C.observe([w],time,base);assert.equal(w.recentRate,undefined);
  }
});
test('the fallback uses actual elapsed window time and never estimates a paid speed multiplier',()=>{
  const p=C.burnRate(week(20),NOW,NOW);
  assert.equal(p.source,'average');assert.equal(p.hours,21);assert.equal(p.beforeRefresh,true);
  assert.equal(C.burnRate(week(70),NOW,NOW).beforeRefresh,false);
  assert.equal(C.burnRate(short(0),NOW,NOW).hours,0);
  assert.equal(C.burnRate(week(20),NOW,NOW+MIN).endsAt,p.endsAt);
});
test('zero or insufficient samples and invalid dates cannot yield infinite or fabricated ETAs',()=>{
  for(const w of [week(100),week(99.9),short(5,NOW+5*H-MIN),week(40,NOW),week(40,null),
      week(40,NOW+180*H),{...week(),recentRate:0},{...week(),seconds:null},{...short(),kind:'unknown'}])
    assert.equal(C.burnRate(w,NOW,NOW),null);
  const s=current([short(54)]);
  assert.equal(C.advisor(s,NOW+2*MIN),null);
  assert.equal(C.advisor({...s,status:'offline'},NOW),null);
});
test('advisor selects the first predicted shortfall across both windows and only future full resets',()=>{
  const s=current([week(10),short(10)],[credit(-1),credit(20*H),credit(5*H),{title:'Weekly',expiresAt:NOW+1}]);
  const a=C.advisor(s,NOW);
  assert.deepEqual([a.reason,a.deadline,a.kind,a.endsAt],['shortfall',NOW+5*H,'fiveHour',NOW+H/3]);
  assert.equal(C.advisor(current([week(0)]),NOW).reason,'depleted');
  assert.equal(C.advisor(current([week(10)],[credit(23*H)]),NOW).kind,'weekly');
});
test('advisor distinguishes a natural refresh, early expiry, an uncertain ETA and exact boundaries',()=>{
  assert.equal(C.advisor(current([week(80,NOW+2*H)]),NOW).reason,'refresh');
  assert.equal(C.advisor(current([week(90)]),NOW).reason,'expiresFirst');
  assert.equal(C.advisor(current([week(100)]),NOW).reason,'review');
  assert.equal(C.advisor(current([week()],[credit(48*H-1)]),NOW).reason,'expiresFirst');
  for(const credits of [[],[credit(48*H)],[credit(0)],[credit(-1)],[credit(null)],[{title:'Weekly',expiresAt:NOW+1000}]]){
    assert.equal(C.advisor(current([week()],credits),NOW),null);
  }
});
test('forecast display honors suppression, used mode, both locales and stale states',()=>{
  const s=current([week(20)],[credit(23*H)]);
  for(const lang of ['en','ru']){
    const u=ui(lang);
    const meter=u.meters(s.usage,{metric:'used'},s);
    assert.match(meter,/80%/);assert.match(meter,/21 [hч]/);assert.match(meter,/burn-rate/);
    assert.match(u.tooltipHTML(s),/reset-advice/);
    assert.doesNotMatch(u.tooltipHTML(s,{showPacing:false}),/burn-rate|reset-advice/);
    assert.doesNotMatch(u.tooltipHTML({...s,status:'offline'}),/burn-rate|reset-advice/);
    assert.ok(u.formatStatusSummary(s).includes(u.adviceText(s)));
    assert.doesNotMatch(u.meters(s.usage,{showPacing:false},s),/pace-line/);
  }
});
test('live clock labels use days/months above 24h, live seconds below 24h, and cross thresholds cleanly',()=>{
  const u=ui(),ruUi=ui('ru'),node={dataset:{clock:NOW+24*H},textContent:'',closest:()=>({dataset:{expiry:'soon'}})};
  assert.equal(u.tickClocks({querySelectorAll:()=>[node]},NOW),false);assert.equal(node.textContent,'1d');
  assert.equal(u.tickClocks({querySelectorAll:()=>[node]},NOW+1),true);assert.equal(node.textContent,'1d');
  assert.equal(u.liveClock(NOW+24*H-1000,NOW),'23h 59m 59s');
  assert.equal(u.liveClock(NOW+360*H,NOW),'15d');assert.equal(ruUi.liveClock(NOW+360*H,NOW),'15д');
  assert.equal(u.liveClock(NOW+342*H,NOW),'14d 6h');assert.equal(ruUi.liveClock(NOW+342*H,NOW),'14д 6ч');
  assert.equal(u.liveClock(NOW+38*H,NOW),'1d 14h');assert.equal(ruUi.liveClock(NOW+38*H,NOW),'1д 14ч');
  assert.equal(u.liveClock(NOW+24*H+35*MIN,NOW),'1d 35m');
  assert.equal(u.liveClock(NOW+65*24*H,NOW),'2mo 5d');assert.equal(ruUi.liveClock(NOW+65*24*H,NOW),'2 мес 5д');
  assert.equal(u.liveClock(NOW+1,NOW),'0h 00m 01s');
  assert.equal(u.liveClock(NOW,NOW),'Expired');assert.equal(ruUi.liveClock(NOW,NOW),'Срок истёк');
});


test('alternate pool keys, workspace classification, and explicit speed factors take precedence',()=>{
  const n=C.normalize({rate_limits:{'Work + Codex + ChatGPT for Excel':{weekly}},workspace_type:'personal'},NOW);
  assert.equal(C.profileKind(n),'personal');
  assert.equal(n.windows.length,1);
  assert.equal(C.profileKind(C.normalize({rate_limit:counter,account_type:'business'})),'work');
  assert.equal(C.profileKind({windows:[week(),short()]}),'profile');
  assert.equal(C.modelInfo({speed:'1.5× Speed'}).speed,'fast');
  assert.equal(C.modelInfo({speed:'fast',speed_multiplier:2}).speed,undefined);
});
test('weekly-only account never implies a five-hour entitlement in reset cards, tooltips or copied text',()=>{
  const u=ui(),s=current();
  for(const text of [u.resetsHTML(s.usage.resets,false,s),u.tooltipHTML(s),u.formatStatusSummary(s)]){
    assert.match(text,/Full reset/);
    assert.doesNotMatch(text,/5 hr|5 hours|5h/);
  }
  assert.match(u.formatStatusSummary(s),/pp\/h/);
});
test('server count caps details and explicit partial kind overrides an ambiguous full title',()=>{
  const reset=C.resetCredits({available_count:1,items:[
    {type:'full',status:'available',use_by:NOW+H},
    {type:'weekly_only',status:'available',title:'Full reset',use_by:NOW+MIN}
  ]});
  assert.equal(reset.details.length,1);
  assert.equal(reset.details[0].title,'Weekly reset');
  assert.deepEqual(C.fullDeadlines(reset),[]);
});
test('a pinned workspace cannot mask a same-user session change between the two account checks',async()=>{
  let id=0,commits=0;
  const monitor=new C.Monitor({
    session:()=>({user:{id:'u'},account:{id:String(id++)},accessToken:'test-only'}),
    usage:()=>({normalized:current().usage,commit:()=>commits++})
  });
  monitor.invalidate('workspace');
  await monitor.refresh();
  assert.equal(commits,0);
  assert.equal(monitor.state.status,'switching');
  assert.equal(monitor.hint,null);
});
test('a selected Instant model overrides an older Astra slug, including for a tagged root pool',()=>{
  const n=C.normalize({scope:'work + codex + excel',plan_type:'chatgpt_plus',weekly,
    model_slug:'gpt-6.3-astra',selected_model:'instant',speed_mode:'fast'},NOW);
  assert.equal(C.profileKind(n),'personal');
  assert.deepEqual(C.modelInfo(n),{model:'Instant'});
  assert.equal(n.windows[0].remaining,82.75);
});
test('partial and generic reset titles localize cleanly in both English and Russian',()=>{
  const resets={available:3,detailsKnown:true,details:[
    {title:'Weekly reset',expiresAt:NOW+H},
    {title:'5-hour reset',expiresAt:NOW+2*H},
    {title:'Usage reset',expiresAt:NOW+3*H}
  ]};
  const en=ui('en').resetsHTML(resets,false,current([week(),short()],resets.details));
  assert.match(en,/Weekly reset/);assert.match(en,/5-hour reset/);assert.match(en,/Usage reset/);
  const ru=ui('ru').resetsHTML(resets,false,current([week(),short()],resets.details));
  assert.match(ru,/Недельный сброс/);assert.match(ru,/5-часовой сброс/);assert.match(ru,/Сброс лимита/);
  assert.doesNotMatch(ru,/Weekly reset|5-hour reset|Usage reset/);
});
