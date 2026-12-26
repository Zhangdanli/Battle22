// node tests/simulate.mjs — deterministic, no DOM or camera required.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';

const source = readFileSync(new URL('../src/battle.js',import.meta.url),'utf8');
const math = Object.create(Math);
let seed;
math.random = () => (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32;
const {Match,pick,attacks,matchClock} = runInNewContext(
  source+';({Match,pick,attacks,matchClock})',{Math:math,SFX:{play(){},music(){}}}
);
function start({diff=1,mech=0,foe=0,camera=false}={}) {
  Object.assign(pick,{diff,mech,foe});
  seed=0xB007+100*diff+10*mech+foe;
  return new Match(camera);
}
const dt=1/30;
function near(a,b){assert.ok(Math.abs(a-b)<1e-6,`${a} ≠ ${b}`)}
function tick(m,held=false) {
  m.step(dt,held);
  assert.ok(m.energy>=0 && m.energy<=1 && m.hp>=0 && m.hp<=m.maxHP && m.boss>=0 && m.boss<=m.maxBoss);
  assert.equal(m.phase,m.t<20?0:m.t<40?1:m.t<60?2:3);
  assert.equal(m.duel,m.t>=60);
  assert.equal(m.rage,m.t>=40);
  if(!m.done)assert.ok(m.hp>0 && m.boss>0);
}
assert.equal(matchClock(-5),'00:00');
assert.equal(matchClock(59.999),'00:59');
assert.equal(matchClock(60),'01:00');
assert.equal(matchClock(610),'10:10');

// Force a breach in each direction one tick before 01:00. Reset the two
// bars on the transition and verify both the sign and cap of the lead bonus.
for(const lead of [-9,-2,0,2,9]){
  const m=start();
  assert.equal(m.gesture('shoot'),false);
  assert.equal(m.use('charge'),false);
  m.t=60-1.5*dt;
  m.enterPhase(2);
  m.next=61;
  m.finish(true);
  assert.ok(!m.done);
  for(let i=0;i<1+Math.max(0,lead);i++){
    m.damage(m.boss+200);
    assert.equal(m.boss,m.maxBoss);
  }
  for(let i=0;i<1+Math.max(0,-lead);i++){
    m.hp=1;
    m.warn();m.impact();
    assert.equal(m.hp,m.maxHP);
  }
  assert.ok(!m.done);
  assert.equal(m.breaks[0]-m.breaks[1],lead);
  tick(m);
  assert.ok(!m.duel && !m.done);
  m.boss=m.hp=1;
  const totals=[...m.breaks];
  tick(m);
  assert.ok(m.duel && !m.done);
  assert.equal(m.attack,null);
  assert.deepEqual([...m.breaks],totals);
  const hpBonus=7*Math.min(6,Math.max(0,lead)), foeBonus=7*Math.min(6,Math.max(0,-lead));
  assert.deepEqual([...m.surge],[hpBonus,foeBonus]);
  assert.equal(m.hp,Math.round(m.hero.hp*(1+hpBonus/100)));
  assert.equal(m.boss,Math.round(m.enemy.hp*(1+foeBonus/100)));
  if(lead>=0)m.damage(m.boss);
  else {m.hp=1;m.warn();m.impact()}
  assert.ok(m.done);
  assert.equal(m.win,lead>=0);
  assert.deepEqual([...m.breaks],totals);
  const end=m.end;
  m.step(dt,true);
  assert.equal(m.end,end);
  assert.equal(m.use('shoot'),false);
}

// Check the exact warning, damage and defensive windows for all enemy moves.
const seen=new Set();
for(const foe of [0,1,2,3,4,5])for(const diff of [0,1,2])for(const camera of [false,true]){
  const m=start({foe,diff,camera});
  m.t=0;
  for(const key of m.enemy.moves){
    m.hp=m.maxHP;
    m.warn();
    seen.add(key);
    const [title,answer,raw,span]=attacks[key],a=m.attack;
    assert.equal(a.key,key);
    assert.equal(a.title,title);
    assert.equal(a.answer,answer);
    near(a.end-a.start,span/m.mode.speed/(camera ? .84 : 1));
    m.t=a.end;
    m.impact();
    assert.equal(m.maxHP-m.hp,Math.ceil(raw*m.mode.damage));
    assert.ok(a.fired && !a.solved);
  }
}
assert.equal(seen.size,31);
assert.equal(seen.size,Object.keys(attacks).length);
for(const [camera,age,success,perfect] of [
  [false,.2,true,true],[false,.55,true,false],[false,1.2,false,false],[true,1.2,true,false]
]){
  const m=start({camera});
  m.t=0;m.warn();
  m.t=m.attack.end-age;
  m.use('shield');m.t+=age;m.impact();
  assert.equal(m.defenses,+success);
  assert.equal(m.parries,+perfect);
  assert.equal(m.maxBoss-m.boss,perfect?36:0);
  assert.equal(m.hp===m.maxHP,success);
}
// Ordinary dodges retaliate only in the second phase. Warning length and
// energy gain change at 00:40.
for(const phase of [0,1,2,3]){
  const m=start();
  m.t=phase*20;
  m.enterPhase(phase);
  m.warn();
  const {key,answer,span}=m.attack;
  near(span,attacks[key][3]/(phase>=2 ? 1.13 : 1));
  // Keep the test independent of the randomly chosen response, including
  // melee interrupts, which always count as a perfect counter.
  const before=m.en;
  m.defend(answer,false);
  assert.equal(m.maxBoss-m.boss,phase===1?22:0);
  assert.equal(m.en-before,phase>=2?17:12);
}
{
  const m=start({camera:true});
  m.t=0;
  assert.equal(m.gesture('super'),'shoot'); // empty reactor fallback
  for(let i=0;i<30;i++)tick(m);
  assert.ok(m.shotN>=2 && m.hits===m.shotN);
  const n=m.shotN;
  tick(m);
  assert.equal(m.shotN,n);
  assert.equal(m.gesture('dash',{side:1}),'dash');
  assert.equal(m.dir,1);
  m.energyUp(100);
  assert.equal(m.gesture('super'),'super');
  m.step(1,false);
  assert.equal(m.gesture('jump'),false);
  assert.equal(m.buffer,'jump');
  for(let i=0;i<10;i++)tick(m);
  assert.ok(m.age('jump')<.1 && !m.buffer);
}

// Drive the real gesture interface at two different cadences. Only the
// keyboard profiles use held fire. Prevent the simulator from emitting several
// incompatible body gestures in a single frame.
function simulate(options,policy) {
  const m=start(options);
  let handled,prevAnswer,observed,nextInput=0,nextShot=0,duelBreaks;
  const warns=[0,0,0,0];
  function input(key) {
    nextInput=m.t+(m.camera ? .24 : 0);
    if(m.camera)m.gesture(key,{side:m.seq%2?1:-1});
    else m.use(key);
  }
  // A bound for a stuck test, never a gameplay deadline.
  while(!m.done && m.t<360){
    const a=m.attack;
    if(a && a!==observed){
      assert.ok(m.enemy.moves.includes(a.key));
      if(m.phase>0)assert.notEqual(a.answer,prevAnswer);
      assert.ok(a.span>.85 && a.span<2.8);
      if(!m.duel)assert.ok(a.end<60);
      warns[m.phase]++;
      observed=a;
      prevAnswer=a.answer;
    }
    if(policy.react && m.t>=nextInput){
      const remaining=a&&!a.fired?a.end-m.t:Infinity;
      if(a && a!==handled && remaining<=.47){
        input(a.answer);handled=a;
      }else if(m.energy>=1 && remaining>1.6)input('super');
      else if(m.camera && m.t>=nextShot && remaining>.63){
        input('shoot');
        nextShot=m.t+policy.period;
      }
    }
    const hp=m.hp,wasFired=a?.fired;
    tick(m,!!policy.held);
    if(policy.idle && a && !wasFired && a.fired){
      assert.ok(a.cue);
      const dmg=Math.ceil(a.hit*m.mode.damage*(m.rage?1.15:1));
      assert.equal(m.hp,hp<=dmg&&!m.duel?m.maxHP:Math.max(0,hp-dmg));
    }
    if(m.duel && !duelBreaks)duelBreaks=[...m.breaks];
  }
  const label=JSON.stringify({options,policy,t:m.t});
  assert.ok(m.done && m.end>60,label);
  assert.ok(warns.every(n=>n>0),label);
  assert.deepEqual([...m.breaks],duelBreaks);
  assert.equal(m.hp===0,!m.win,label);
  assert.equal(m.boss===0,m.win,label);
  if(policy.idle)assert.ok(!m.win && !m.hits && !m.breaks[0] && m.breaks[1]>0,label);
  if(policy.react)assert.ok(m.win && m.breaks[0]>0 && m.defenses>0 && m.ults>0,label);
  return m;
}

const profiles={
  idle:{idle:true}, held:{held:true}, keyboard:{held:true,react:true},
  motion:{react:true,period:1.15},slowMotion:{react:true,period:2.15}
};
for(const [name,policy] of Object.entries(profiles)){
  const ends=[];
  let wins=0;
  for(const diff of [0,1,2])for(const mech of [0,1,2,3,4,5])for(const foe of [0,1,2,3,4,5]){
    const m=simulate({diff,mech,foe,camera:!!policy.period},policy);
    ends.push(m.end);
    wins+=Number(m.win);
  }
  if(name==='held')assert.ok(wins<20);
  console.log(`${name}: ${wins}/108 wins, ${Math.min(...ends).toFixed(1)}–${Math.max(...ends).toFixed(1)}s`);
}

// Keep the duel alive using non-perfect blocks, jumps and dodges on a boss
// without melee interrupts. No HP edits, disabled attacks or time skips.
{
  const m=start({foe:1,diff:2});
  let handled;
  while(m.t<810 && !m.done){
    const a=m.attack;
    if(a && !a.fired && a!==handled && a.end-m.t<.48){
      assert.ok(m.use(a.answer));handled=a;
    }
    tick(m);
  }
  assert.ok(!m.done && m.t>60+600 && m.defenses>250 && !m.parries);
  assert.equal(m.hp,m.maxHP);
  assert.equal(m.boss,m.maxBoss);
  while(m.t<850 && !m.done)tick(m);
  assert.ok(m.done && !m.win && m.end>810);
  console.log('No timeout after 750s of active sudden death. Stopping defense correctly ends the match.');
}

// Rapid inputs should create one contact per discrete strike, not replace
// queued contacts or acquire the shot cooldown, even during the entry dash.
{
  const m=start({camera:true});
  m.t=0;
  const styles=['hook','upper','straight','down','diagonal'];
  for(let n=0;n<20;n++){
    const direction=styles[n%5], side=n%2?1:-1;
    const key=['straight','diagonal'].includes(direction)?'shoot':'punch';
    assert.equal(m.gesture(key,{direction,side}),'punch');
    assert.equal(m.tech,direction);
    assert.equal(m.hand,Number(side>0));
    assert.equal(m.cd.punch,undefined);
    m.step(.025,false);
  }
  for(let i=0;i<10;i++)tick(m);
  assert.equal(m.punchHits,20);
  assert.equal(m.fists.length,0);
  assert.equal(m.close,true);
  assert.equal(m.gesture('dash',{side:1}),'dash');
  for(let i=0;i<15;i++)tick(m);
  assert.ok(m.pos.sign===-1&&m.pos.x>m.pos.bossX);
  m.gesture('charge');
  assert.ok(!m.close);
  console.log('All 20 rapid strikes connected. Five fist paths, two hands, flank and disengage passed.');
}

// Signature abilities must activate on the right contact, not on every shot.
for(const mech of [0,1,2]){
  const m=start({mech});
  m.t=0;m.next=30;
  const key=mech===1?'punch':'shoot',trigger=mech===0?4:3;
  const power=[5,8,9][mech],type=['barrage','slash','arc'][mech];
  let last=m.boss;
  for(let i=1;i<=trigger;i++){
    assert.ok(m.use(key));
    for(let j=0;j<12;j++)tick(m);
    assert.equal(last-m.boss,(mech===1?m.hero.blade:m.hero.shot)+(i===trigger?power:0));
    assert.equal(m.fx.some(f=>f.type===type),i===trigger);
    last=m.boss;
  }
}
for(const hold of [true,false]){
  const m=start({camera:true,mech:2});
  m.t=0;m.warn();m.gesture('shield');m.guardHeld=hold;
  m.t=m.attack.end;m.impact();assert.equal(m.hp===m.maxHP,hold);
}
for(const move of [true,false]){
  const m=start({camera:true,foe:1});
  m.follow={weight:1,shift:0,step:0};
  m.t=0;m.warn();const x=m.pos.x;
  m.follow.shift=move?.86:.15;
  assert.ok(m.pos.x>x);
  m.t=m.attack.end;m.impact();assert.equal(m.hp===m.maxHP,move);
  m.setRange(true);m.t+=.5;
  m.setRange(true,true);m.t+=.5;
  assert.ok(m.pos.sign===-1&&m.pos.x>m.pos.bossX);
}
console.log('Three passives, sustained shield, physical sidestep and mirrored flank passed.');

// The three newer frames reward blocking, airborne fire and sustained hits.
{
  const m=start({mech:3});
  m.hp-=12;m.t=1;m.warn();m.t=m.attack.end-.5;
  assert.ok(m.use('shield'));m.t=m.attack.end;m.impact();
  assert.equal(m.hp,m.maxHP-6);
  assert.equal(m.boss,m.maxBoss-20);
  assert.ok(m.fx.some(f=>f.type==='rampart'));
}
for(const airborne of [false,true]){
  const m=start({mech:4});m.t=1;m.next=90;
  if(airborne){assert.ok(m.use('jump'));m.t+=.24}
  assert.ok(m.use('shoot'));assert.equal(m.shots[0].feather,airborne);
  for(let i=0;i<10;i++)tick(m);
  assert.equal(m.maxBoss-m.boss,airborne?Math.round(m.hero.shot*1.5+8):m.hero.shot);
}
{
  const m=start({mech:5});m.t=1;m.next=90;
  m.hp-=4;const en=m.en;
  for(let i=1;i<=8;i++){
    m.damage(1);
    assert.equal(m.en,en+7*Math.floor(i/4));
    assert.equal(m.hp,Math.min(m.maxHP,m.maxHP-4+3*Math.floor(i/4)));
  }
}
console.log('Shield reflection, aerial feathers and four-hit siphon OK');

// Damage belongs to the timed contacts. The cumulative figure only replaces
// the previous ultimate label, and a melee input is never blocked by the cast.
for(let mech=0;mech<6;mech++){
  const m=start({mech,foe:5});
  m.t=7;m.next=99;m.en=m.hero.cost;m.hp-=26;
  assert.ok(m.use('super'));
  const at=[];let hits=0;
  for(let j=0;j<65;j++){
    tick(m);
    if(m.hits!==hits){at.push(m.t-7);hits=m.hits}
    assert.ok(m.fx.filter(f=>f.type==='word'&&f.combo).length<=1)
  }
  assert.equal(at.length,[3,3,4,1,4,5][mech]);
  assert.equal(m.maxBoss-m.boss,[125,136,113,132,124,118][mech]);
  assert.equal(m.hp,m.maxHP-26+(mech===3?12:mech===5?3:0));
  assert.equal(m.cast,null);
  assert.ok(at[0]>.45&&at.at(-1)<1.29);
  m.en=m.hero.cost;assert.ok(m.use('super'));assert.ok(m.use('punch'));
}
console.log('Six different ultimates, multi-hit totals, healing and uninterrupted punch input OK');
