'use strict';
const {chromium}=require('playwright');
// Chromium Headless Shell and full Chromium both support the isolated DOM
// fixtures. Slow CI machines can extend waits without changing assertions.
module.exports=function launch(){
  return chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||undefined,
    timeout:Math.max(Number(process.env.SMOKE_TIMEOUT_MS)||0,180000),
    args:['--disable-gpu','--disable-lcd-text']
  });
};
