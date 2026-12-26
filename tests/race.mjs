// node tests/race.mjs [--browser] [--offline]
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRequire} from 'node:module';
const sandbox={window:{}};
runInNewContext(readFileSync(new URL('../src/raceEngine.js',import.meta.url),'utf8'),sandbox);
const {RaceEngine}=sandbox.window;
const pickups={star:10,gem:30,ingot:50};
const defaults=new RaceEngine();
assert.equal(defaults.length,800);
assert.equal(defaults.players.length,2);

// Use a single item on a short approach to test each scoring rule without
// depending on the random course layout or a previous speed boost.
function approach(item,move,lead=.6){
  const game=new RaceEngine(()=>.95,1,400);
  const p=game.players[0];
  game.course=[{at:10,...item}];
  if(item.kind in pickups)assert.ok(!game.upcoming(p));
  else assert.equal(game.upcoming(p).kind,item.kind);
  game.tick(1.25-lead);
  if(move==='jump')game.jump(0);
  if(move==='slide')game.crouch(0,true);
  game.tick(lead+.04);
  assert.equal(p.next,1);
  return p;
}
for(const [kind,points] of Object.entries(pickups)){
  const p=approach({kind});
  assert.equal(p.score,points);
  assert.equal(p[kind+'s'],1);
  assert.equal(p.stars+p.gems+p.ingots,1);
  assert.equal(approach({kind},'slide').score,points);
  assert.equal(approach({kind},'jump').score,0);
}
for(const kind of ['jump','slide'])for(const variant of [0,1,2]){
  const item={kind,variant};
  const perfect=approach(item,kind);
  assert.equal(perfect.score,50);
  assert.ok(perfect.boost>0);
  const early=approach(item,kind,1.05);
  assert.equal(early.score,30);
  assert.equal(early.boost,0);
  const hit=approach(item,kind==='jump'?'slide':'jump');
  assert.equal(hit.score,0);
  assert.ok(hit.slow>0);
}

function race(at,frame,players=2,length=400){
  const game=new RaceEngine(()=>.95,players,length);
  assert.equal(game.length,length);
  assert.equal(game.players.length,players);
  const obstacles=game.course.filter(item=>item.kind==='jump'||item.kind==='slide');
  const rewards=game.course.filter(item=>item.kind in pickups);
  const value=rewards.reduce((sum,item)=>sum+pickups[item.kind],0);
  assert.equal(obstacles.length+rewards.length,game.course.length);
  assert.deepEqual(Array.from(rewards.slice(0,3),item=>item.kind),['star','gem','ingot']);
  for(let start=0;start<length;start+=400){
    assert.equal(obstacles.filter(item=>item.at>=start&&item.at<start+400).length,15);
    const items=rewards.filter(item=>item.at>=start&&item.at<start+400);
    assert.equal(items.length,48);
    assert.equal(items[0].kind,'star');
    assert.deepEqual(Array.from(items.slice(0,3),item=>item.at-start),[6,9,12]);
  }
  for(const kind of ['jump','slide']){
    const variants=obstacles.filter(item=>item.kind===kind).map(item=>item.variant);
    assert.deepEqual([...new Set(variants)].sort(),[0,1,2]);
  }
  assert.ok(game.course.every(({at},i)=>at>0&&at<length&&(!i||game.course[i-1].at<at)));
  const [a,b]=game.players;
  let last=null;
  while(!game.over&&game.time<length/4){
    const next=game.upcoming(a);
    if(next&&next.eta<=at&&next.at!==last){
      last=next.at;
      if(next.kind==='jump')game.jump(0);
      else{assert.equal(next.kind,'slide');game.crouch(0,true);game.crouch(0,false)}
    }
    game.tick(frame);
  }
  assert.ok(game.over);
  assert.equal(game.winner,b?0:null);
  assert.equal(a.cleared,obstacles.length);
  assert.equal(a.distance,length);
  assert.ok(a.finish>0&&a.finish<=game.time);
  if(b){
    assert.ok(a.finish<b.finish);
    assert.equal(b.distance,length);
    assert.equal(b.cleared,0);
    assert.equal(b.score,value);
    for(const kind of Object.keys(pickups))
      assert.equal(b[kind+'s'],rewards.filter(item=>item.kind===kind).length);
  }
  assert.equal(game.events.filter(e=>e.kind==='finish').length,players);
  assert.equal(game.events.filter(e=>e.kind==='hit').length,b?obstacles.length:0);
  const clears=game.events.filter(e=>e.i===0&&(e.kind==='perfect'||e.kind==='clear'));
  const bonuses=clears.reduce((total,e)=>total+(e.kind==='perfect'?50:30),0);
  assert.equal(clears.length,a.cleared);
  assert.equal(a.score,10*a.stars+30*a.gems+50*a.ingots+bonuses);
  if(at===.6)assert.equal(a.score,value+obstacles.length*50);
  const end=game.time;
  game.tick(20);game.jump(0);game.crouch(0,true);
  assert.equal(game.time,end);
  assert.equal(a.jump+a.duck,0);
  return a;
}
for(const frame of [.085,1/30,1/60,1/120]){
  const early=race(defaults.actionWindow,frame);
  const precise=race(.6,frame);
  assert.ok(early.finish>precise.finish&&early.score<precise.score);
}
for(const length of [400,800,1200]){
  const solo=race(.6,1/60,1,length);
  const duo=race(.6,1/60,2,length);
  assert.equal(solo.score,duo.score);
  assert.equal(solo.finish,duo.finish);
}
{
  const game=new RaceEngine(Math.random,2,400);
  game.crouch(1,true);game.jump(0);game.tick(.7);
  assert.ok(game.height(game.players[0])>.9);
  assert.equal(game.players[1].jump,0);
  assert.ok(game.players[1].duck>0);
  assert.equal(game.winner,null);
  game.crouch(1,false);
  game.tick(65);
  assert.equal(game.players[0].finish,game.players[1].finish);
  assert.equal(game.winner,1); // First runner jumped over a ground star.
  const tie=new RaceEngine(Math.random,2,400);tie.tick(65);assert.equal(tie.winner,-1);
}
console.log('Solo and versus races at 400/800/1200 m, pickups, obstacle variants, timing, ties and finish passed.');

if(process.argv.includes('--browser')){
  const {chromium}=createRequire(import.meta.url)('playwright');
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-unsafe-swiftshader']});
  const file=process.argv.includes('--offline')?'../../图图大作战.html':'../index.html';
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    page.setDefaultTimeout(8500);
    await page.goto(new URL(file,import.meta.url).href);
    const click=sel=>page.locator(sel).click();
    const state=name=>page.waitForSelector('#race[data-state='+name+']');
    const key=k=>page.keyboard.press(k);
    const first='#raceButtons button:first-child',last='#raceButtons button:last-child';
    const switchMode=async()=>{
      await page.locator('#raceButtons').getByRole('button',{name:'切换模式'}).click();
      await state('ready');
      assert.ok(await page.evaluate(()=>!window.feed));
    };
    async function selected(players,length){
      for(const [group,field,value] of [['raceMode','players',players],['raceLength','length',length]]){
        const choice=page.locator('#'+group+' button[aria-pressed=true]');
        assert.equal(await choice.count(),1);
        assert.equal(await choice.getAttribute('data-'+field),String(value));
      }
    }
    async function hud(players,length){
      assert.equal((await page.textContent('#raceClock small')).replace(/\s/g,''),length+'米');
      assert.ok(await page.isVisible('#race .raceLane.blue'));
      for(const cls of ['raceLane','racePad'])
        assert.equal(await page.isVisible('#race .'+cls+'.orange'),players===2);
    }
    await click('#settings');await click('[data-id=race]');await state('ready');
    await selected(2,800);
    await click('#raceLength [data-length="400"]');await selected(2,400);
    await page.evaluate(()=>{
      const pose=(i,action)=>action==='lost'?null:{
        time:t,x:i===null ? .5 : i ? .75 : .25,y:action==='down'?-.42:-.3,width:.15,
        arms:[{side:1,y:action==='up' ? .55 : -.5}]
      };
      let t=0;
      window.raceActions=['idle','idle'];
      Motion.stop=()=>{clearInterval(window.feed);window.feed=null};
      Motion.play=async({onPair,onPose})=>{
        window.inputMode=onPair?'pair':'solo';
        window.feed=setInterval(()=>{
          t+=50;
          if(onPair)onPair(window.raceActions.map((a,i)=>pose(i,a)),t);
          else if(window.raceActions[0]!=='lost')onPose(pose(null,window.raceActions[0]));
        },50);
      };
      // Speed only the race clock when checking finishes and replay.
      const tick=RaceEngine.prototype.tick;
      window.raceSpeed=1;
      RaceEngine.prototype.tick=function(dt){tick.call(this,dt*window.raceSpeed)};
    });
    const speed=n=>page.evaluate(n=>window.raceSpeed=n,n);
    const set=(...actions)=>page.evaluate(a=>window.raceActions=a,actions);
    const pressed=(...expected)=>page.waitForFunction(actions=>{
      const pads=[...document.querySelectorAll('#race .racePad')].filter(p=>p.offsetWidth);
      return pads.length===actions.length&&pads.every((el,i)=>
        (el.querySelector('.pressed')?.dataset.move||null)===actions[i]);
    },expected);
    await click(first);await state('align');
    assert.equal(await page.evaluate(()=>window.inputMode),'pair');
    assert.ok(await page.evaluate(()=>racePreview.getBoundingClientRect().bottom<raceAlign.getBoundingClientRect().top));
    await state('playing');await hud(2,400);
    await set('up','down');await pressed('jump','slide');
    await set('idle','idle');await pressed(null,null);
    await set('down','up');await pressed('slide','jump');
    await set('lost','idle');await state('paused');
    await click('#raceButtons button:nth-child(2)');await state('count');
    assert.ok(await page.evaluate(()=>!window.feed));
    await state('playing');
    await key('w');await page.tap('#race .orange [data-move=slide]');await pressed('jump','slide');
    await key('p');await state('paused');
    await click('#raceHelp');await state('help');await key('Escape');await state('paused');
    await key('Escape');await state('count');
    await speed(75);await state('over');await speed(1);
    assert.equal(await page.locator('#raceResults div').count(),2);
    await click(first);await state('count');
    assert.equal(await page.locator('#race .blue strong').textContent(),'0');
    await key('p');await state('paused');await switchMode();

    // A centred single sample is sufficient. No partner or second finish is needed.
    await click('#raceMode [data-players="1"]');
    await click('#raceLength [data-length="1200"]');await selected(1,1200);
    await set('idle');await click(first);await state('align');
    assert.equal(await page.evaluate(()=>window.inputMode),'solo');
    assert.ok(await page.isHidden('#raceAlign .orange'));
    await state('playing');await hud(1,1200);
    await set('up');await pressed('jump');
    await set('idle');await pressed(null);
    await set('down');await pressed('slide');
    await set('lost');await state('paused');await switchMode();
    await selected(1,1200);
    await click(last);await state('playing');await hud(1,1200);
    for(const [jump,slide] of [['ArrowUp','ArrowDown'],['w','s']]){
      await key(jump);await pressed('jump');await pressed(null);
      await key(slide);await pressed('slide');
    }
    await speed(100);await state('over');await speed(1);
    assert.equal(await page.locator('#raceResults div').count(),1);
    await switchMode();await selected(1,1200);
    await click('#raceBack');
    assert.ok(await page.isVisible('#home'));
    await page.reload();
    assert.equal(await page.textContent('#currentGame'),'体感跑酷');
    await click('#manual');await state('help');await key('Escape');await state('ready');
    await selected(1,1200);
    await click('#raceMode [data-players="2"]');await click('#raceLength [data-length="800"]');
    await selected(2,800);
    await page.evaluate(()=>{Motion.play=async()=>{throw Error('相机不可用')}});
    await click(first);await state('ready');assert.ok(await page.isVisible('#toast'));
    await click(last);await state('count');await hud(2,800);
    await click('#raceBack');await state('exit');await click(last);await click('#settings');await click('[data-id=blocks]');
    assert.ok(await page.isVisible('#blockSheet'));
    assert.deepEqual(errors,[]);
    console.log(file,'Mode selection, saved preferences, solo and paired gestures, fallback, replay and camera cleanup passed.');
  }finally{await browser.close()}
}
