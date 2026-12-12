'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../extension/core.js');
const NOW=Date.parse('2026-12-12T10:00:00.000Z'),M=60000,H=60*M;
function allowance(kind,remaining=50,recentRate=2,remainingHours=kind==='weekly'?84:3){
  return {kind,seconds:kind==='weekly'?604800:18000,remaining,used:100-remaining,
    recentRate,resetAt:NOW+remainingHours*H};
}
const week=(...args)=>allowance('weekly',...args);
const five=(...args)=>allowance('fiveHour',...args);
const credit=(delta,type='full')=>({type,status:'available',use_by:delta===null?null:NOW+delta});
function current(windows,items=[credit(12*H)]){
  return {status:'current',updatedAt:NOW,usage:{windows,
    resets:C.resetCredits({available_count:items.length,items},NOW)}};
}

test('Personal plans for the first 5h shortage while a Work profile uses only its own weekly window',()=>{
  const personal=current([week(40,20),five(20,40)]);
  const work=current([week(40,20)]);
  const frozen=JSON.stringify([personal,work]);
  const a=C.redemption(personal,NOW),b=C.redemption(work,NOW);
  assert.deepEqual(a,{deadline:NOW+12*H,reason:'shortfall',kind:'fiveHour',endsAt:NOW+30*M,
    scope:'full',windowStart:NOW+15*M,windowEnd:NOW+25*M,due:false,tone:'urgent'});
  assert.equal(b.kind,'weekly');
  assert.equal(b.windowStart,NOW+105*M);
  assert.equal(b.windowEnd,NOW+115*M);
  assert.deepEqual(C.advisor(work,NOW),b);
  assert.equal(JSON.stringify([personal,work]),frozen);
});

test('the planning window stays anchored to the sample and advances to now without moving the ETA',()=>{
  const state=current([week(16,60)]);
  const before=C.redemption(state,NOW+M-1);
  assert.equal(before.due,false);
  assert.equal(before.windowStart,NOW+M);
  const due=C.redemption(state,NOW+M);
  assert.equal(due.due,true);
  assert.equal(due.endsAt,NOW+16*M);
  assert.equal(due.windowEnd,NOW+11*M);
  const later=C.redemption(state,NOW+M+7);
  assert.equal(later.windowStart,NOW+M+7);
  assert.equal(later.windowEnd,due.windowEnd);
  assert.equal(later.endsAt,due.endsAt);
  assert.equal(C.redemption(state,NOW+90001),null);
});

test('depletion and a last chance under five minutes are immediate, with no grace period after expiry',()=>{
  for(const [w,reason] of [[week(0),'depleted'],[week(1,60),'shortfall'],[week(90,1),'expiresFirst']]){
    const state=current([w],[credit(3*M)]);
    const a=C.redemption(state,NOW);
    assert.deepEqual([a.reason,a.due,a.windowStart,a.windowEnd],[reason,true,NOW,NOW]);
    assert.ok(a.windowEnd<a.deadline);
  }
  const state=current([week(65,1)],[credit(9)]);
  assert.equal(C.redemption(state,NOW+8).windowEnd,NOW+8);
  assert.equal(C.redemption(state,NOW+9),null);
  assert.equal(C.nextReset(state.usage,NOW+9).deadline,NOW+9);
});

test('an earlier expiry wins over a later forecast and equality never counts as a shortage',()=>{
  for(const horizon of [H,2*H]){
    const state=current([week(30,15)],[credit(horizon)]);
    const a=C.redemption(state,NOW);
    assert.equal(a.reason,'expiresFirst');
    assert.equal(a.endsAt,null);
    assert.equal(a.kind,null);
    assert.equal(a.windowStart,NOW+horizon-15*M);
    assert.equal(a.windowEnd,NOW+horizon-5*M);
  }
});

test('a natural refresh, flat sample or elapsed predicted ETA does not suggest spending a reset',()=>{
  for(const [w,reason] of [[week(60,30,2),'refresh'],[five(70,1,1),'refresh'],[week(60,0),'review'],
    [week(100,0),'review'],[{...week(),resetAt:null},'review'],[week(1,120),'review']]){
    const a=C.redemption(current([w]),NOW+M);
    assert.deepEqual([a.reason,a.windowStart,a.windowEnd,a.due],[reason,null,null,false]);
  }
});

test('profile clocks roll forward through available, unknown and expired deadlines without mutating the list',()=>{
  const state=current([week(),five()],[credit(-H),credit(8*H),credit(null),credit(2*H),credit(-2*H)]);
  assert.deepEqual(C.nextReset(state.usage,NOW),{scope:'full',deadline:NOW+2*H});
  assert.deepEqual(C.nextReset(state.usage,NOW+2*H),{scope:'full',deadline:NOW+8*H});
  assert.deepEqual(C.nextReset(state.usage,NOW+8*H),{scope:'full',deadline:null});
  const expired=current([week()],[credit(-2*H),credit(-H),credit(-3*H)]);
  assert.deepEqual(C.nextReset(expired.usage,NOW),{scope:'full',deadline:NOW-H});
  assert.equal(C.redemption(expired,NOW),null);
  assert.deepEqual(C.fullDeadlines(state.usage.resets),[NOW-2*H,NOW-H,NOW+2*H,NOW+8*H]);
});

test('partial resets never imply an absent 5h meter and cannot resolve another exhausted window',()=>{
  const partial={...credit(5*M,'five_hour_only'),title:'Full reset'};
  const list=[partial,credit(2*H,'weekly_only'),credit(24*H)];
  const work=current([week(10,10)],list);
  const personal=current([week(10,10),five(2,60)],list);
  assert.deepEqual(C.nextReset(work.usage,NOW),{scope:'weekly',deadline:NOW+2*H});
  const w=C.redemption(work,NOW);
  assert.deepEqual([w.scope,w.kind,w.endsAt],['weekly','weekly',NOW+H]);
  assert.equal(C.advisor(work,NOW).deadline,NOW+24*H);
  const p=C.redemption(personal,NOW);
  assert.deepEqual([p.scope,p.kind,p.endsAt],['fiveHour','fiveHour',NOW+2*M]);
  assert.equal(C.nextReset(current([week()],[partial]).usage,NOW),null);
  const blocked=C.redemption(current([week(0),five(0)],[partial]),NOW);
  assert.deepEqual([blocked.reason,blocked.due,blocked.windowStart],['review',false,null]);
});

test('partial eligibility and expiry survive both serialization paths without identifiers or user labels',()=>{
  const raw={combined_pool:{weekly:{remaining_percent:30,reset_at:NOW+12*H}},
    saved_resets:{available_count:1,items:[{...credit(H,'weekly'),id:'private',title:'private'}]}};
  const usage=C.normalize(raw,NOW);
  const clean=C.publicSnapshot({status:'current',updatedAt:Date.now(),usage});
  const next=C.nextReset(clean.usage,NOW);
  assert.deepEqual(next,{scope:'weekly',deadline:NOW+H});
  assert.deepEqual(C.resetCredits(C.resetWire(clean.usage.resets),NOW),usage.resets);
  assert.doesNotMatch(JSON.stringify(clean),/private/);
});

test('normalization prioritizes a future use-by value over a lagging expired item when the count shrinks',()=>{
  const items=[credit(-H),credit(H),credit(3*H),credit(null)];
  const raw={rate_limit:{weekly:{remaining_percent:30,reset_at:NOW+12*H}},
    saved_resets:{available_count:1,items}};
  const usage=C.normalize(raw,NOW);
  assert.deepEqual(C.fullDeadlines(usage.resets),[NOW+H]);
  assert.deepEqual(C.nextReset(usage,NOW),{scope:'full',deadline:NOW+H});
  assert.equal(items[0].use_by,NOW-H);
});

test('malformed, offline, expired and unsupported readings cannot suggest redemption',()=>{
  const state=current([week()]);
  for(const s of [null,{}, {...state,status:'switching'},{...state,status:'offline'},
    {...state,updatedAt:NOW+2001},{...state,updatedAt:NaN},{...state,updatedAt:'1'},
    ...[[],[null],new Array(1),[{kind:'other',remaining:1}],[week(-1)],[week(101)],
      [week(1,1,0)],[week(1,1,169)],[week(1,1,NaN)]].map(w=>current(w)),
    ...[null,{}, {...state.usage.resets,available:-1},{...state.usage.resets,available:'1'},
      {...state.usage.resets,detailsKnown:false},{...state.usage.resets,details:[null]}]
      .map(resets=>({...state,usage:{...state.usage,resets}}))
  ])assert.equal(C.redemption(s,NOW),null);
  for(const now of [NaN,Infinity,-1,null])assert.equal(C.redemption(state,now),null);
});

test('advisory urgency changes at strict 48h and 24h thresholds on the same captured sample',()=>{
  const state=current([week()],[credit(48*H)]);
  assert.equal(C.nextReset(state.usage,NOW).deadline,NOW+48*H);
  assert.equal(C.redemption(state,NOW),null);
  assert.equal(C.redemption(state,NOW+1).tone,'soon');
  const tomorrow=current([week()],[credit(24*H)]);
  assert.equal(C.redemption(tomorrow,NOW).tone,'soon');
  assert.equal(C.redemption(tomorrow,NOW+1).tone,'urgent');
});

test('the selected effort guides timing only for matching model and speed observations',()=>{
  const row={...week(20,1),tierContext:{model:C.ASTRA,speed:'fast'},tierRates:{high:2,max:0,ultra:20}};
  const state=current([row]);
  Object.assign(state.usage,{model:C.ASTRA,speed:'fast',effort:'ultra'});
  assert.equal(C.redemption(state,NOW).endsAt,NOW+H);
  state.usage.effort='high';
  assert.equal(C.redemption(state,NOW).endsAt,NOW+10*H);
  state.usage.effort='max';
  assert.equal(C.redemption(state,NOW).reason,'review');
  state.usage.effort='ultra';
  state.usage.speed='standard';
  assert.equal(C.redemption(state,NOW).reason,'expiresFirst');
  assert.equal(row.recentRate,1);
});

test('windows respect the absolute cutoff across short, long, depleted, and unmeasurable cases',()=>{
  for(const delta of [1,M,5*M,5*M+1,15*M-1,15*M,15*M+1,H,47*H]){
    for(const rate of [0,.001,4,70,1200]){
      for(const left of [0,.001,3,50,100]){
        const state=current([week(left,rate),five(left,rate)],[credit(delta)]);
        const a=C.redemption(state,NOW);
        if(a.windowStart===null){
          assert.ok(['review','refresh'].includes(a.reason));
          assert.equal(a.windowEnd,null);
          assert.equal(a.due,false);
        }else{
          assert.ok(a.windowStart>=NOW);
          assert.ok(a.windowStart<=a.windowEnd);
          assert.ok(a.windowEnd<a.deadline);
          if(a.reason==='shortfall')assert.ok(a.windowEnd<a.endsAt);
          assert.equal(a.due,a.windowStart===NOW);
        }
      }
    }
  }
});
