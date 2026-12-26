// Optional browser integration test. Requires Playwright and Chrome.
// node tests/arcade.mjs [--offline]
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-unsafe-swiftshader']});
const file=process.argv.includes('--offline')?'../../图图大作战.html':'../index.html';
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  page.setDefaultTimeout(5000);
  await page.goto(new URL(file,import.meta.url).href);
  const click=selector=>page.locator(selector).click();
  const check=async state=>page.waitForFunction(s=>document.getElementById('blockSheet').dataset.state===s,state);
  const score=async()=>Number(await page.textContent('#blockScore'));
  const scene=async id=>page.isVisible('#'+id);
  const key=k=>page.keyboard.press(k);
  const back=async()=>{await click('#blockBack');await click('#sheetButtons button:last-child');assert.ok(await scene('home'))};
  assert.equal(await page.title(),'图图大作战');
  assert.ok(await scene('settings'));
  await click('#settings');await click('#optMusic');await key('Escape');
  await click('#play');assert.ok(await scene('select'));assert.ok(!await scene('settings'));
  await click('#launch');await key('p');assert.ok(await scene('break'));
  assert.ok(!await scene('settings'));await click('#retreat');await click('#back');
  await click('#settings');await click('[data-id=blocks]');await check('ready');assert.ok(!await scene('settings'));
  await page.evaluate(()=>{
    // Supply mirrored shoulder-space frames, without requesting the user's camera.
    window.mockCamera=()=>{Motion.play=async({onPose})=>{
      let t=0;
      window.intent='idle';
      Motion.stop=()=>{clearInterval(window.stream);window.stream=null};
      window.stream=setInterval(()=>{
        if(window.intent==='lost')return;
        const arms=[{side:-1,x:.58,y:-.56},{side:1,x:.58,y:-.55}];
        if(window.intent==='left'){arms[0].x=1.12;arms.pop()}
        if(window.intent==='rotate'){arms[0].y=.23;arms.pop()}
        if(window.intent==='drop')for(const h of arms)h.x=.12;
        onPose({time:t+=45,width:.2,x:.5,roll:0,arms});
      },45);
    }};
    window.mockCamera();
  });
  await click('#sheetButtons button:first-child');await check('playing');
  await click('#blockSensitivity button:last-child');
  assert.equal(await page.getAttribute('#blockSensitivity button:last-child','aria-pressed'),'true');
  const overlap=await page.evaluate(()=>['.nextPanel','.blockCoach'].some(sel=>
    document.querySelector(sel).getBoundingClientRect().bottom>=document.querySelector('.blockPad').getBoundingClientRect().top));
  assert.equal(overlap,false);
  assert.ok(!await scene('settings'));
  const intent=async name=>page.evaluate(name=>{window.intent=name},name);
  const action=async(name,label)=>{
    await intent(name);
    await page.waitForFunction(s=>document.getElementById('blockHint').textContent===s,label);
  };
  await action('left','左移');await intent('idle');await page.waitForTimeout(170);
  await action('rotate','已旋转');await intent('idle');await page.waitForTimeout(170);
  await action('drop','直落');const first=await score();assert.ok(first>0);
  await page.waitForTimeout(720);assert.equal(await score(),first);
  await intent('lost');await check('paused');
  await click('#blockCamera');assert.ok(!await page.evaluate(()=>window.stream));
  await click('#sheetButtons button:first-child');await check('playing');
  await page.tap('[data-op=drop]');assert.ok(await score()>first);
  const old=await score();await key('p');await key('Space');assert.equal(await score(),old);
  await key('Escape');await check('playing');
  for(let i=0;i<30&&await page.isHidden('#blockSheet');i++)await key('Space');
  await check('over');await click('#sheetButtons button:first-child');await check('playing');
  assert.equal(await score(),0);await back();
  await page.reload();assert.equal(await page.textContent('#currentGame'),'俄罗斯方块');
  await click('#manual');await check('help');await key('Escape');await check('ready');
  assert.ok(Number(await page.textContent('#blockBest'))>first);
  await page.evaluate(()=>{Motion.play=async()=>{throw Error('没有摄像头')}});
  await click('#blockCamera');await check('ready');assert.ok(await scene('toast'));
  await click('#sheetButtons button:last-child');await check('playing');await back();
  await click('#settings');await click('[data-id=mecha]');assert.ok(await scene('select'));
  assert.deepEqual(errors,[]);
  console.log(file,'OK: lobby, battle, simulated motion, input, lost camera, pause, retry, best, fallback and return');
}finally{await browser.close()}
