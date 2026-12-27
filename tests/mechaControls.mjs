// Playwright + Chrome: node tests/mechaControls.mjs [--offline] [--cockpit]
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-unsafe-swiftshader']});
const file=process.argv.includes('--offline')?'../../图图大作战.html':'../index.html';
try{
  const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.goto(new URL(file,import.meta.url).href);
  const tap=id=>page.tap('#'+id);
  const key=k=>page.keyboard.press(k);
  // Skip the countdown and keep enemy attacks out of these input checks.
  const ready=()=>page.evaluate(()=>{match.t=0;match.next=99});
  await tap('play');
  const cockpit=process.argv.includes('--cockpit');
  if(cockpit){
    await page.waitForFunction(()=>Rigs.active);
    await tap('viewSelect');
    assert.equal(await page.getAttribute('#viewSelect','aria-pressed'),'true');
  }
  await tap('launch');
  if(cockpit){
    await page.evaluate(()=>{window.originalMatch=match});
    await tap('viewFight');
    assert.equal(await page.getAttribute('#viewFight','aria-pressed'),'false');
    await key('v');
    assert.equal(await page.getAttribute('#viewFight','aria-pressed'),'true');
    assert.ok(await page.evaluate(()=>match===window.originalMatch));
  }
  // Check the real hit targets, including the space reserved for the camera.
  async function checkLayout(width,height){
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>Math.abs(document.getElementById('fight').getBoundingClientRect().height-innerHeight)<1);
    const boxes=await page.evaluate(()=>[...document.querySelectorAll('.skill,#range,#viewFight:not([hidden]),#sensor:not([hidden])')].map(el=>{
      const r=el.getBoundingClientRect();
      const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return {id:el.id,hit:el.contains(hit),...r.toJSON()};
    }));
    for(const a of boxes){
      assert.ok(a.left>=0&&a.top>=0&&a.right<=width&&a.bottom<=height,a.id+' outside screen');
      if(a.id!=='sensor'){
        assert.ok(a.hit&&a.width>=48&&a.height>=48,a.id+' touch target '+JSON.stringify(a));
        const left=['shield','jump','dash','range'].includes(a.id);
        assert.ok(left?a.right<width/4:a.left>width*3/4,a.id+' on wrong side');
      }
      for(const b of boxes)if(a!==b)
        assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,a.id+' overlaps '+b.id);
    }
  }
  for(const [w,h] of [[1280,720],[1280,800],[1024,768]])await checkLayout(w,h);
  await ready();

  const cdp=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  async function point(selector,id){
    const {x,y,width,height}=await page.locator(selector).boundingBox();
    return {x:x+width/2,y:y+height/2,id};
  }
  async function checkReleased(){
    const counts=()=>page.evaluate(()=>[match.shotN,match.start.punch]);
    const last=await counts();
    await page.waitForFunction(t=>match.t>t+.5,await page.evaluate(()=>match.t));
    assert.deepEqual(await counts(),last,'attack repeated after release');
  }
  const shoot=await point('#shoot',1),jump=await point('#jump',2);
  await touch('touchStart',shoot);
  await touch('touchStart',shoot,jump);
  await page.waitForFunction(()=>match.start.jump>=0&&match.shotN>=2&&match.start.shoot>=match.start.jump);
  await touch('touchEnd');
  await checkReleased();
  await touch('touchStart',await point('#punch',1));
  await page.waitForFunction(()=>match.close&&match.punchHits>=2);
  await touch('touchCancel');
  await checkReleased();
  await tap('range');
  assert.equal(await page.evaluate(()=>match.close),false);
  await key('x');
  assert.equal(await page.evaluate(()=>match.close),true);
  await key('d');
  assert.equal(await page.evaluate(()=>match.facing),-1);

  // Android may deliver only key, including on release.
  await page.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'j'})));
  await page.waitForFunction(()=>!match.close&&hold.has('keyboard'));
  await page.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keyup',{key:'j'})));
  assert.equal(await page.evaluate(()=>hold.size),0);
  await checkReleased();

  // Use the normal camera callback without requesting a device.
  await key('p');
  await page.evaluate(()=>{Motion.play=async({onAction})=>{window.gestureInput=onAction}});
  await tap('stopCam');
  await tap('retry');
  await ready();
  assert.ok(await page.isVisible('#sensor'));
  await checkLayout(1024,768);
  await page.evaluate(()=>window.gestureInput('dash',{side:1}));
  assert.ok(await page.evaluate(()=>match.start.dash>=0&&match.dir===1));
  await page.waitForFunction(()=>match.age('dash')>.65);
  await key('l');
  assert.ok(await page.evaluate(()=>match.start.charge>=0));
  await page.waitForFunction(()=>!match.charging);
  await key('j');
  await key('ArrowUp+k');
  await key('a');
  await key('w');
  assert.ok(await page.evaluate(()=>match.shotN>0&&match.tech==='upper'&&match.start.shield>=0&&match.start.jump>=0));
  await page.evaluate(()=>{match.en=match.hero.cost});
  await key('i');
  assert.equal(await page.evaluate(()=>match.ults),1);
  await key('p');
  await tap('retreat');
  assert.equal(await page.locator('#select').evaluate(el=>el.offsetHeight),810);
  if(cockpit){
    await page.reload();await tap('play');
    assert.equal(await page.getAttribute('#viewSelect','aria-pressed'),'true');
  }
  assert.deepEqual(errors,[]);
  console.log(file,'OK: two-finger attack and jump, hold, release, cancel, range, simulated motion and keyboard');
}finally{await browser.close()}
