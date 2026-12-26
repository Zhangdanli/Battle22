'use strict';
// The camera supplies shoulder-relative joints at its own frame rate. Interpolate
// them at the display rate. No image or landmark history is needed here.
const Follow=(()=>{
  let enabled=true,base,latest,received=-Infinity,live,guardAt=-Infinity;
  const clampTo=(v,r=1)=>Math.max(-r,Math.min(v,r));
  function reset(){
    base=latest=live=null;
    guardAt=received=-Infinity;
  }
  function calibrate(now){
    if(!latest||now-received>270)return false;
    base={x:latest.x,y:latest.y,roll:latest.roll,lean:latest.lean};
    return true
  }
  function read(f,guard,now){
    if(now-received>1100)reset();
    latest=f;received=now;
    if(guard)guardAt=now;
    if(!base)calibrate(now)
  }
  const zone=(v,bound)=>Math.sign(v)*Math.max(0,Math.abs(v)-bound);
  function tick(now,dt){
    if(!latest||!base||!enabled)return null;
    const age=now-received;
    if(age>850){live=null;return null}
    if(!live)live={weight:0,shift:0,tilt:0,crouch:0,step:0,
      arms:[{side:-1,weight:0},{side:1,weight:0}]};
    const f=latest,blend=(v,end,tau)=>v+(end-v)*(1-Math.exp(-dt/tau));
    const ok=age<205;
    live.weight=blend(live.weight,ok?1:0,ok?.09:.14);
    const dx=(f.x-base.x)/f.width, drop=(base.y-f.y)/f.width;
    const tilt=base.roll-f.roll;
    const lean=base.lean!=null&&f.lean!=null?f.lean-base.lean:0;
    const last=live.shift;
    live.shift=blend(last,clampTo(zone(dx,.045)*1.34),.084);
    live.tilt=blend(live.tilt,clampTo(zone(2.6*tilt+.93*lean,.06)),.069);
    live.crouch=blend(live.crouch,Math.max(0,clampTo((drop-.105)*1.7)),.069);
    live.step=blend(live.step,Math.min(1,Math.abs(last-live.shift)/Math.max(.01,dt)*.52),.087);
    for(const arm of live.arms){
      const a=f.arms.find(h=>h.side===arm.side&&!h.estimated);
      arm.weight=blend(arm.weight,a?1:0,a?.055:.135);
      if(!a)continue;
      const goal={x:(a.x-.5)*a.side,y:a.y,z:a.z,ex:a.ex,ey:a.ey,ez:a.ez};
      for(const key in goal){
        if(!Number.isFinite(goal[key])){delete arm[key];continue}
        const dest=clampTo(goal[key],1.85);
        arm[key]=blend(arm[key]??dest,dest,.033);
      }
    }
    return live
  }
  function rig(frame,face,action){
    if(!frame||frame.weight<.01)return;
    const weight=frame.weight*(1-Math.min(1,Math.max(action,0)));
    const arms=frame.arms.filter(a=>Number.isFinite(a.x)&&a.weight>.008).map(a=>({
      ...a,side:face*a.side,x:face*a.x,ex:a.ex==null?undefined:face*a.ex
    }));
    return {weight,tilt:face*frame.tilt,crouch:frame.crouch,arms}
  }
  return {read,reset,calibrate,tick,rig,
    get live(){return enabled?live:null},
    get enabled(){return enabled},
    set enabled(value){enabled=!!value;live=null;base=null},
    guarding(now){return now-guardAt<190}}
})();
