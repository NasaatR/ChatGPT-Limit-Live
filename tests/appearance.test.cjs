const {test}=require('node:test');const assert=require('node:assert/strict');const C=require('../extension/core.js');
test('new default is a dark fifty-pixel circle',()=>{const s=C.settings({});assert.equal(s.diameter,50);assert.equal(s.theme,'dark');assert.equal(s.track,true);assert.equal(s.shadow,true)});
test('previous default migrates to fifty, while custom sizes survive',()=>{assert.equal(C.settings({diameter:148,theme:'system'}).diameter,50);assert.equal(C.settings({diameter:208,theme:'light'}).diameter,208);assert.equal(C.settings({appearanceVersion:2,diameter:148}).diameter,148)});
test('diameter accepts smaller and larger exact pixel values within domain limits',()=>{assert.equal(C.settings({diameter:24}).diameter,24);assert.equal(C.settings({diameter:48}).diameter,48);assert.equal(C.settings({diameter:320}).diameter,320);assert.equal(C.settings({diameter:91}).diameter,91);assert.equal(C.settings({diameter:500}).diameter,400)});
test('manual colors are allowlisted and invalid colors fall back safely',()=>{const s=C.settings({colors:{percent:'#ABC',ring:'red;display:none',background:'#123456',unexpected:'#ff0000'}});assert.equal(s.colors.percent,'#aabbcc');assert.equal(s.colors.background,'#123456');assert.ok(/^#[0-9a-f]{6}$/.test(s.colors.ring));assert.equal(s.colors.unexpected,undefined)});
test('geometry, typography and tooltip timing are bounded to genuine domain limits',()=>{const s=C.settings({ringWidth:90,numberScale:12,tooltipDelay:-1});assert.equal(s.ringWidth,5);assert.equal(s.numberScale,.34);assert.equal(s.tooltipDelay,250);const v=C.settings({diameter:120,ringWidth:8,numberScale:.4,tooltipDelay:500,decimals:2,track:true});assert.equal(v.ringWidth,8);assert.equal(v.decimals,2);assert.equal(v.track,true)});
test('out-of-rail numeric values are accepted up to true domain limits and preserve 0/false',()=>{
  const s=C.settings({diameter:220,ringWidth:18,numberScale:.6,backgroundOpacity:0,tooltipFontSize:26,tooltipWidth:520,tooltipDelay:3500,interval:900,roundCaps:false,showPacing:false});
  assert.equal(s.diameter,220);assert.equal(s.ringWidth,18);assert.equal(s.numberScale,.6);assert.equal(s.backgroundOpacity,0);
  assert.equal(s.tooltipFontSize,26);assert.equal(s.tooltipWidth,520);assert.equal(s.tooltipDelay,3500);assert.equal(s.interval,900);
  assert.equal(s.roundCaps,false);assert.equal(s.showPacing,false);
  assert.equal(C.effectiveDefault('ringWidth',{diameter:32}),4);
  assert.equal(C.effectiveDefault('diameter',{diameter:220}),50);
});
test('appearance reset preserves monitoring and placement settings',()=>{const a=C.settings({interval:120,hidden:true,point:{x:.2,y:.3},diameter:200,colors:{percent:'#ff00ff'},showPacing:false});const reset=C.resetAppearance(a);assert.equal(reset.interval,120);assert.equal(reset.hidden,true);assert.deepEqual(reset.point,{x:.2,y:.3});assert.equal(reset.diameter,50);assert.equal(reset.showPacing,true);assert.equal(reset.colors.percent,C.settings({}).colors.percent)});
test('tooltip positioning remains inside the viewport at all corners',()=>{for(const r of [{left:0,top:0,width:90,height:90},{left:710,top:510,width:90,height:90}]){const p=C.tooltipPlace(r,{width:280,height:180},{width:800,height:600});assert.ok(p.x>=12&&p.x+280<=788);assert.ok(p.y>=12&&p.y+180<=588)}});
test('contrast calculation identifies unreadable manual colors',()=>{assert.equal(C.contrast('#ffffff','#ffffff'),1);assert.ok(C.contrast('#ffffff','#000000')>20)});
test('v1.3 default migrates to fifty without resetting manual colors, theme or position',()=>{const s=C.settings({appearanceVersion:2,diameter:90,theme:'light',colorOverrides:{ring:'#123456'},point:{x:.3,y:.8}});assert.equal(s.diameter,50);assert.equal(s.theme,'light');assert.equal(s.colors.ring,'#123456');assert.equal(s.point.x,.3);assert.equal(C.settings({appearanceVersion:3,diameter:90}).diameter,90)});
test('new pixel bounds clamp extreme values and fit thick arcs to small circles',()=>{assert.equal(C.settings({diameter:12}).diameter,20);assert.equal(C.settings({diameter:500}).diameter,400);assert.equal(C.settings({diameter:32,ringWidth:12}).ringWidth,4)});
test('default dark and light palettes are pure neutral monochrome on all non-accent colors',()=>{
  const isNeutral=hex=>/^#([0-9a-f]{2})\1\1$/.test(hex);
  for(const theme of ['dark','light']){
    const p=C.palette(theme,theme==='dark');
    for(const key of ['percent','ring','background','pill','pillText','tooltip','tooltipText','tooltipBorder','track'])assert.ok(isNeutral(p[key]),`${theme}.${key}=${p[key]} should be pure monochrome`);
  }
});
test('color parser normalizes rgb() and hex formats while rejecting unsafe strings',()=>{
  assert.equal(C.color('rgb(18, 52, 86)'),'#123456');
  assert.equal(C.color('RGB(255 0 128)'),'#ff0080');
  assert.equal(C.color('#ABC'),'#aabbcc');
  for(const bad of ['rgb(256, 0, 0)','rgba(1,2,3,0.5)','red;display:none','rgb(-1,0,0)'])assert.equal(C.color(bad),null);
});
test('metric mode and alert thresholds preserve 0, enforce critical <= warning, and update badge & tone',()=>{
  const clamped=C.settings({warningAt:20,criticalAt:35,metric:'used'});
  assert.equal(clamped.metric,'used');assert.equal(clamped.warningAt,20);assert.equal(clamped.criticalAt,20);
  assert.equal(C.effectiveDefault('criticalAt',{warningAt:5}),5);
  const zero=C.settings({warningAt:0,criticalAt:0});
  assert.equal(zero.warningAt,0);assert.equal(zero.criticalAt,0);
  assert.equal(C.limitTone(5,zero),'normal');
  assert.equal(C.limitTone(38,{warningAt:40,criticalAt:15}),'warning');
  assert.equal(C.limitTone(14,{warningAt:40,criticalAt:15}),'critical');
  const st={status:'current',updatedAt:Date.now(),usage:{plan:'business',windows:[{kind:'weekly',seconds:604800,remaining:73.4,used:26.6,resetAt:Date.now()+86400000}],additional:[]}};
  const usedBadge=C.badge(st,Date.now(),{metric:'used',warningAt:40,criticalAt:15});
  assert.equal(usedBadge.text,'26%');assert.equal(usedBadge.color,'#333333');
  const warnUsed=C.badge({...st,usage:{...st.usage,windows:[{...st.usage.windows[0],remaining:35,used:65}]}},Date.now(),{metric:'used',warningAt:40,criticalAt:15});
  assert.equal(warnUsed.text,'65%');assert.equal(warnUsed.color,'#8a6117');
});
test('toolbar badgeSource selects weekly, fiveHour, or lowest window with safe fallback',()=>{
  const dual={status:'current',updatedAt:Date.now(),usage:{plan:'business',windows:[{kind:'weekly',seconds:604800,remaining:78,used:22,resetAt:Date.now()+86400000},{kind:'fiveHour',seconds:18000,remaining:9,used:91,resetAt:Date.now()+7200000}],additional:[]}};
  assert.equal(C.badge(dual,Date.now(),{badgeSource:'weekly'}).text,'78%');
  assert.equal(C.badge(dual,Date.now(),{badgeSource:'fiveHour'}).text,'9%');
  assert.equal(C.badge(dual,Date.now(),{badgeSource:'fiveHour'}).color,'#ad2944');
  assert.equal(C.badge(dual,Date.now(),{badgeSource:'lowest'}).text,'9%');
  assert.equal(C.badge(dual,Date.now(),{badgeSource:'lowest',metric:'used'}).text,'91%');
  const tied={status:'current',updatedAt:Date.now(),usage:{plan:'business',windows:[{kind:'weekly',seconds:604800,remaining:25,used:75,resetAt:Date.now()+86400000},{kind:'fiveHour',seconds:18000,remaining:25,used:75,resetAt:Date.now()+7200000}],additional:[]}};
  assert.equal(C.selectBadgeWindow(tied,{badgeSource:'lowest'}).kind,'fiveHour');
  const weeklyOnly={status:'current',updatedAt:Date.now(),usage:{plan:'business',windows:[{kind:'weekly',seconds:604800,remaining:64,used:36,resetAt:Date.now()+86400000}],additional:[]}};
  assert.equal(C.badge(weeklyOnly,Date.now(),{badgeSource:'fiveHour'}).text,'64%');
  assert.equal(C.badge(weeklyOnly,Date.now(),{badgeSource:'lowest'}).text,'64%');
});
