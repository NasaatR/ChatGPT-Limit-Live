'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const C=require('../extension/core.js');
const now=Date.parse('2026-12-12T11:00:00Z'),H=3600000;
const script=new vm.Script(fs.readFileSync(require.resolve('../extension/ui.js'),'utf8'));
class Clock extends Date{static now(){return now;}}
function ui(lang='en'){
  const ctx=vm.createContext({LimitLiveCore:C,navigator:{language:lang},Intl,Date:Clock});
  script.runInContext(ctx);ctx.LimitLiveUI.setLanguage(lang);return ctx.LimitLiveUI;
}
function session(){
  const usage=C.normalize({plan:'plus',model:C.ASTRA,speed:'fast',effort:'dot-5',
    unified_pool:{weekly:{remaining_percent:48,reset_at:now+23*H},five_hour:{remaining_percent:12,reset_at:now+3*H}},
    saved_resets:{available_count:1,items:[{type:'full',status:'available',use_by:now+12*H}]}},now);
  for(const w of usage.windows)Object.assign(w,{tierRates:{high:6,max:12,ultra:24},tierContext:{model:C.ASTRA,speed:'fast'}});
  return {status:'current',updatedAt:now,usage};
}
test('hovered icons only scale and reduced motion disables hover transforms and animation',()=>{
  const u=ui();
  assert.match(u.svg('gear'),/data-gear-icon="true"/);
  assert.doesNotMatch(u.svg('copy'),/data-gear-icon/);
  assert.match(u.styles,/button:hover[^{}]+>svg[^{}]*\{transform:scale\(1\.09\)\}/);
  assert.doesNotMatch(u.styles,/:hover[^{}]*\{[^}]*\b(?:rotate|skew|translate)\b/i);
  assert.match(u.styles,/@media\(prefers-reduced-motion:reduce\)[^@]+button>svg[^@]+transform:none!important/);
  const coloredEdges=u.styles.match(/(?:border(?:-\w+)*|outline):[^;{}]*var\(--(?:accent-|ring-color|identity)|\[aria-invalid=true\]\{[^}]*--accent-/g);
  assert.equal(coloredEdges,null);
});
test('profile deadlines take accent priority, stale readings never raise low-allowance alerts',()=>{
  const u=ui(),state=session(),row={connected:true,state,kind:'work'};
  const cards=()=>u.profilesHTML([row],{},false,now);
  assert.match(cards(),/profile-card" data-accent="critical"/);
  assert.match(cards(),/profile-window" data-tone="warning"/);
  state.usage.resets=null;
  assert.match(cards(),/profile-card" data-accent="warning"/);
  state.updatedAt-=600000;
  assert.match(cards(),/profile-card" data-accent="normal"/);
  assert.doesNotMatch(u.meters(state.usage,{},state),/alert-mark|data-adaptive="true"/);
  assert.doesNotMatch(u.tooltipHTML(state),/alert-mark/);
});
test('all five visible dot counts and named effort labels in popup, HUD, accessible orbs and copy',()=>{
  for(const lang of ['ru','en'])for(const [i,level] of C.EFFORTS.entries()){
    const s=session(),u=ui(lang),name=level[0].toUpperCase()+level.slice(1);
    s.usage.effort=level;
    for(const text of [u.effortBadges(s.usage,true),u.poolHTML(s.usage,false,s,{}),u.tooltipHTML(s)]){
      assert.equal((text.match(/class="on"/g)||[]).length,i+1);
      assert.equal((text.match(/<i[ >]/g)||[]).length,5);
      assert.ok(text.includes(name));
      assert.ok(text.includes('data-speed="fast"'));
    }
    assert.ok(u.orbModel(s).title.includes(name));
    assert.ok(u.formatStatusSummary(s).includes(C.ASTRA+' · '+name+' · Fast 1.5x'));
  }
});
test('unknown metadata and an Instant selection do not generate badges or rates',()=>{
  const u=ui();
  for(const meta of [{effort:'<script>',speed:'user@domain',model:'<b>Other</b>'},{model:'Instant',speed:'fast',effort:'Ultra'}]){
    assert.equal(u.effortBadges(meta,true),'');
    assert.doesNotMatch(u.poolHTML(meta),/script|user@|1.5x|Ultra|tier-estimate/);
  }
  assert.doesNotMatch(u.effortBadges({speed:'ultrafast'}),/1.5x|data-effort/);
});
test('the first limiting period determines the displayed per-effort rates and runtime',()=>{
  for(const lang of ['ru','en']){
    const s=session(),u=ui(lang);
    const rows=u.tierRows(s);
    assert.deepEqual(Array.from(rows,r=>r.kind),['fiveHour','fiveHour','fiveHour']);
    assert.deepEqual(Array.from(rows,r=>r.rate.split(' ')[0]),['6','12','24']);
    assert.deepEqual(Array.from(rows,r=>r.hours),[2,1,.5]);
    assert.deepEqual(Array.from(rows,r=>r.tone),['caution','caution','critical']);
    assert.match(u.tierHTML(s),/aria-current="true"/);
    assert.match(u.tierHTML(s),/≈30/);
    assert.match(u.meters(s.usage,{},s),/Ultra · 24/);
    assert.match(u.formatStatusSummary(s),/Ultra · ≈30/);
    assert.match(u.adviceText(s),lang==='ru'?/Лучшее время/:/Best time to redeem/);
  }
});
test('measurement gaps, flat use, pending refresh and exhausted quota have different labels',()=>{
  const s=session(),u=ui();
  const w=s.usage.windows[1];
  delete w.tierRates.high;
  w.tierRates.ultra=0;
  s.usage.windows[0].tierRates.ultra=0;
  assert.equal(u.tierRows(s)[0].eta,'—');
  assert.equal(u.tierRows(s)[2].eta,'—');
  assert.match(u.tierHTML(s),/5 min/);
  w.remaining=0;
  assert.ok(u.tierRows(s).every(row=>row.source==='empty'&&row.eta==='0 min'));
  w.resetAt=now;
  assert.equal(u.tierHTML(s),'');
  assert.doesNotMatch(u.poolHTML(s.usage,false,s),/effort-chip|speed-chip/);
});
test('natural refresh and disabled pacing do not claim a false depletion ETA',()=>{
  const s=session(),u=ui();
  for(const w of s.usage.windows)w.resetAt=now+H/4;
  assert.ok(u.tierRows(s).every(r=>r.eta==='≥15m'&&r.tone==='healthy'));
  assert.doesNotMatch(u.adviceText(s),/Best time/);
  assert.equal(u.tierHTML(s,{showPacing:false}),'');
  assert.doesNotMatch(u.formatStatusSummary(s,{showPacing:false}),/pp\/h|Best time/);
});
test('profile clocks and partial-credit advice stay attached to their own account',()=>{
  const s=session(),work=session(),u=ui('ru');
  work.usage.windows.pop();work.usage.plan='work';
  work.usage.resets.details=[{title:'Weekly reset',expiresAt:now+2*H}];
  const profiles=[{state:s,kind:'personal',active:true,connected:true},{state:work,kind:'work',connected:false}];
  const html=u.profilesHTML(profiles);
  const [personal,office]=html.split('<section').slice(1);
  assert.match(personal,/data-profile="personal"/);assert.match(personal,/Применить/);
  assert.match(office,/data-profile="work"/);assert.match(office,/Недельный сброс/);
  assert.doesNotMatch(office,/Применить|5 часов|Полный сброс/);
  assert.equal((html.match(/data-clock=/g)||[]).length,2);
  assert.doesNotMatch(u.profilesHTML(profiles,{showPacing:false}),/redeem-time/);
  assert.match(u.resetsHTML(work.usage.resets,false,work),/Недельный сброс/);
  assert.doesNotMatch(u.resetsHTML(work.usage.resets,false,work),/Полный сброс/);
});
test('expired or stale snapshots suppress action windows in all surfaces',()=>{
  const u=ui(),s=session();
  for(const state of [{...s,status:'offline'},{...s,updatedAt:now-H}]){
    assert.doesNotMatch(u.tooltipHTML(state),/reset-advice|tier-estimate|effort-chip/);
    assert.equal(u.adviceText(state),'');
  }
  s.usage.resets.details[0].expiresAt=now;
  assert.equal(u.adviceText(s),'');
});
test('neutral chrome and semantic accents stay separate for user colors and disabled alerts',()=>{
  const u=ui();
  for(const theme of ['system','light','dark']){
    const overrides={ring:'#539cec',background:'#ff5500',tooltip:'#556600',percent:'#aa9933',critical:'#ff1122'};
    const cfg=C.settings({theme,colorOverrides:overrides}),paint=u.paintColors(cfg);
    for(const [k,v] of Object.entries(overrides))
      assert.equal(paint[k],['ring','critical'].includes(k)?v:C.gray(v));
    assert.deepEqual(cfg.colorOverrides,overrides);
    const fixed=C.settings({theme,adaptiveColors:false});
    assert.equal(u.paintColors(fixed).ring,u.effectiveColors(fixed).ring);
    assert.match(u.meters(session().usage,fixed),/data-adaptive="false"/);
    assert.doesNotMatch(u.styles,/grayscale\(/);
  }
});

