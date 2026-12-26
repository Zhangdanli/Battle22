// Synthetic camera landmarks run through both the shared sampler and the game.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8');
const sandbox={window:{TutuVision:true}};
runInNewContext(source('motion').replace('window.Motion = {play,stop};','window.Motion = {gestures};'),sandbox);
runInNewContext(source('blockMotion'),sandbox);
const {BlockMotion,Motion}=sandbox.window;

function simulation({dt=45,width=.2,angle=0,ratio=.75}={}){
  const motion=new BlockMotion(), events=[],delays=[];
  const observe=Motion.gestures(null,null,f=>{
    const actions=motion.read(f);
    if(actions.length)delays.push(f.time-start);
    events.push(...actions);
  });
  let now=0,start=0;
  function pose(ms,{x=0,roll=0,l=-.55,r=-.55,lx=.61,rx=.61,missing=0,elbow=false}={}){
    const points=[],c=Math.cos(angle+roll),s=Math.sin(angle+roll);
    const joint=(u,v)=>({x:.5-width*(x+c*u-s*v),y:.5-width*(c*v+s*u)/ratio});
    for(const [i,k,h] of [[11,-1,l],[12,1,r]]){
      points[i]=joint(k*.5,0);
      points[i+2]=elbow&&missing===k?joint(k*1.04,-.15):joint(k*.7,-.35);
      if(missing!==k)points[i+4]=joint(k*(k<0?lx:rx),h);
      points[i+12]=joint(k*.4,-1);
    }
    start=now;
    for(let t=0;t<ms;t+=dt)observe(points,ratio,now+=dt);
    assert.ok(Math.abs(motion.shift)<=1&&motion.progress>=0&&motion.progress<=1);
  }
  function lose(ms){now+=ms}
  function expect(...expected){
    assert.deepEqual(events.splice(0),expected);
    return delays.splice(0);
  }
  return {motion,pose,lose,expect,events,delays};
}

const clap={lx:.12,rx:.11,l:-.38,r:-.43};
for(const config of [{dt:45},{dt:64,width:.14,angle:-.12,ratio:9/16},{dt:82,width:.26,angle:.1}]){
  const {motion:m,pose,lose,expect,events,delays}=simulation(config);
  pose(300);assert.ok(!m.ready&&m.progress>0&&m.progress<1);
  pose(430);assert.equal(m.ready,true);
  for(let i=0;i<20;i++)pose(1,{x:.08*Math.sin(i),roll:.06*Math.cos(i)});
  pose(1,{x:.48});pose(450);expect();
  const arm={lx:1.1,l:-.2,missing:1};
  pose(255,arm);pose(320);
  const reach=expect('left')[0];
  pose(255,{rx:.96,r:.01});pose(320);expect('right');
  pose(255,{elbow:true,missing:1});pose(320);expect('right');
  pose(255,{x:.18});pose(320);expect('right');
  pose(255,{roll:.135});pose(320);expect('left');
  pose(1100,{rx:1.2});pose(330);assert.equal(m.direction,0);
  assert.ok(events.length>=5&&events.every(op=>op==='right'));
  events.length=delays.length=0;
  pose(730,{l:.16,missing:1});pose(390,{missing:1});
  const rotate=expect('rotate')[0];
  pose(250,{r:.25,missing:-1});pose(320);expect('rotate');
  pose(210,clap);m.nextPiece();pose(880,clap);pose(320);
  const drop=expect('drop')[0];
  pose(250,clap);pose(370);expect('drop');
  // Held or crossed hands must not drop the next piece after a lost signal.
  lose(650);pose(790,clap);pose(340);expect();
  m.nextPiece();pose(260,{x:.22});pose(370);expect('right');
  m.sensitivity=1.27;
  pose(240,{rx:.81});pose(380);expect('right');
  m.sensitivity=.78;
  pose(240,{rx:.81});pose(380);expect();
  m.reset();pose(340);pose(250,{x:.44});
  assert.ok(!m.ready);
  pose(720,{x:.44});assert.ok(m.ready&&Math.abs(m.shift)<.1);
  expect();
  console.log('Pose steps (ms)',config.dt,{reach,rotate,drop});
  assert.ok(Math.max(reach,rotate,drop)<=3*config.dt);
}
