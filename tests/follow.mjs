// Feed mirrored synthetic landmarks through the same recogniser and follow filters as the camera.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const source=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8');
const sandbox={window:{TutuVision:true}};
runInNewContext(source('motion').replace('window.Motion = {play,stop};','window.Motion = {gestures};'),sandbox);
const follow=runInNewContext(source('follow')+';Follow',sandbox);
let now=0;
const observe=sandbox.window.Motion.gestures(()=>{},null,(frame,guard)=>follow.read(frame,guard,now));
const close=(a,b,d=.04)=>assert.ok(Math.abs(a-b)<d,a+' expected '+b);
for(const width of [.14,.22,.27]){
  follow.reset();
  now+=1200;
  function sample({dx=0,dy=0,roll=0,missing=0,guard=false}={},n=23){
    for(let i=0;i<n;i++){
      const p=[],s=Math.sin(roll),c=Math.cos(roll);
      const joint=(x,y,z=0)=>({x:.5-width*(dx+x*c-y*s),y:.45-width*(dy+y*c+x*s)/.75,z:-z*width});
      for(const [j,k] of [[11,-1],[12,1]]){
        p[j]=joint(k*.5,0);p[j+2]=joint(k*.81,-.12,.23);
        if(missing!==k)p[j+4]=guard?joint(k*.1,-.28,.42):joint(k*.87,k*.41,.27);
      }
      now+=45;observe(p,.75,now);follow.tick(now,.045)
    }
  }
  sample();
  const pose=follow.rig(follow.live,1,0);
  close(pose.weight,1);close(pose.arms[0].x,-.37);close(pose.arms[1].ey,-.12);
  close(pose.arms[1].ex,.31);close(pose.arms[1].ez,.23);close(pose.arms[0].y,-.41);
  const motion={dx:.6,dy:-.48,roll:-.24};
  sample(motion);
  close(follow.live.shift,.744);close(follow.live.tilt,.564);close(follow.live.crouch,.638);
  const reversed=follow.rig(follow.live,-1,0);
  close(reversed.tilt,-.564);close(reversed.arms.find(h=>h.side===-1).y,.41);
  close(reversed.arms.find(h=>h.side===-1).x,-.37);
  close(follow.rig(follow.live,1,1).weight,0);
  assert.ok(follow.calibrate(now));sample({...motion,missing:-1});
  close(follow.live.shift,0);close(follow.live.crouch,0);close(follow.live.tilt,0);
  close(follow.live.arms[0].weight,0);close(follow.live.arms[1].weight,1);
  sample({guard:true});assert.ok(follow.guarding(now));sample();assert.ok(!follow.guarding(now));
  for(let j=0;j<16;j++)follow.tick(now+=45,.045);
  close(follow.live.weight,0);
  now+=500;assert.equal(follow.tick(now,.03),null);assert.equal(follow.calibrate(now),false);
  sample(motion);close(follow.live.shift,0);
  follow.enabled=false;assert.equal(follow.tick(now,.05),null);
  follow.enabled=true;assert.equal(follow.tick(now,.05),null);
  sample();close(follow.live.weight,1)
}
console.log('Body and elbow mapping, mirroring, movement, calibration, action priority, dropout and toggles passed at 3 scales.');
