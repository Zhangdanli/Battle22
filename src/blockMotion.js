'use strict';

// All distances use shoulder widths. A hand can steer or turn independently
// of the other hand. Only a deliberate closing of both hands commits a piece.
window.BlockMotion=class BlockMotion{
  constructor(){this.sensitivity=1;this.reset()}
  reset(){
    this.ready=false;this.base=null;this.progress=0;
    this.release();
  }
  release(){
    this.last=null;
    this.direction=this.pending=this.shift=0;
    this.turnLocked=this.closed=false;
    this.turnAt=this.closeAt=this.lastOpen=this.missingSince=null;
    this.open=false;
  }
  nextPiece(){
    // Keep the turn and clap latches, but don't require a fresh neutral pose.
    this.repeatAt=(this.last||0)+250;
    this.turnAt=this.closeAt=null;
  }
  calibrate(f){
    const b=this.base;
    if(!b||Math.abs(f.x-b.x)>.13*b.width||Math.abs(f.roll-b.roll)>.11||
       Math.abs(f.width-b.width)>.2*b.width){
      this.base={time:f.time,x:f.x,width:f.width,roll:f.roll,lean:f.lean,count:1};
      this.progress=0;
      return;
    }
    b.count++;
    for(const key of ['x','width','roll','lean']){
      if(f[key]!=null)b[key]=b[key]==null?f[key]:b[key]+(f[key]-b[key])/b.count;
    }
    this.progress=Math.min(1,(f.time-b.time)/480);
    this.ready=this.progress===1;
  }
  // Wait for two readings, with separate thresholds for starting and stopping.
  steer(amount,t){
    this.shift=Math.max(-1,Math.min(1,amount*.55));
    if(this.direction*amount<.57)this.direction=0;
    if(this.direction){
      if(t<this.repeatAt)return [];
      this.repeatAt=t+(Math.abs(amount)>1.6?126:171);
    }else{
      const dir=Math.abs(amount)>=1?Math.sign(amount):0;
      if(!dir||dir!==this.pending){
        this.pending=dir;
        return [];
      }
      this.direction=dir;this.pending=0;
      this.repeatAt=t+305;
    }
    return [this.direction<0?'left':'right'];
  }
  read(f){
    const t=f.time;
    if(this.last!=null){
      if(t<=this.last)return [];
      if(t-this.last>360)this.release();
    }
    this.last=t;
    if(!this.ready)this.calibrate(f);
    const s=this.sensitivity,arms=f.arms;
    if(!arms.length){
      this.missingSince??=t;
      if(t-this.missingSince>=220)this.turnLocked=false;
    }else this.missingSince=null;
    const both=arms.length===2&&arms.every(h=>!h.estimated);
    const gap=both?arms[0].x+arms[1].x:Infinity;
    const near=both&&gap<.49+(s-1)*.22&&gap>-.45&&
      Math.abs(arms[0].y-arms[1].y)<.45&&arms.every(h=>h.y> -1.12&&h.y<.24);
    // If a resting wrist is out of frame, a single clearly open hand is enough
    // to prepare a clap. Both hands are still required for the actual drop.
    if((both&&gap>.69)||(!both&&!this.closed&&arms.some(h=>!h.estimated&&h.x>.53))){
      this.open=true;this.closed=false;this.lastOpen=t;
    }
    if(near){
      this.steer(0,t);
      this.turnAt=null;
      // A fast inward sweep is enough. Slower claps need a second sample.
      if(this.ready&&this.open&&(this.closeAt!=null||(t-this.lastOpen<180&&gap<.32))){
        this.closed=true;this.open=false;
        return ['drop'];
      }
      this.closeAt=t;
      return [];
    }
    this.closeAt=null;
    // Freeze between the clap and release so one slow hand cannot cause a turn.
    if(this.closed&&both)return this.steer(0,t);
    const threshold=.05-(s-1)*.24;
    const up=arms.some(h=>h.y>threshold&&(h.x<.91||h.y>.41));
    if(up){
      this.steer(0,t);
      if(this.ready&&!this.turnLocked&&this.turnAt!=null){
        this.turnLocked=true;
        return ['rotate'];
      }
      this.turnAt=t;
      return [];
    }
    this.turnAt=null;
    if(arms.length&&arms.every(h=>h.y<-.1))this.turnLocked=false;
    if(!this.ready)return [];

    // Use the projected elbow if a fully extended wrist goes out of the frame.
    const reach=side=>{
      const wrist=arms.find(h=>h.side===side);
      const elbow=f.elbows?.find(h=>h.side===side);
      if(wrist&&!wrist.estimated&&wrist.y> -1.02)
        return Math.max(0,(wrist.x-.56)/.28);
      if(elbow&&elbow.y>-.48&&elbow.y<.14)return Math.max(0,(elbow.x-.58)/.29);
      return 0;
    };
    const l=reach(-1),r=reach(1);
    if(Math.max(l,r)*s>.58&&Math.abs(l-r)>.44){
      const side=r>l?r:-l;
      return this.steer(side*s,t);
    }
    const b=this.base;
    const dx=(f.x-b.x)/(f.width*.15),tilt=(b.roll-f.roll)/.112;
    const lean=b.lean!=null&&f.lean!=null?(f.lean-b.lean)/.19:0;
    const strongest=[dx,tilt,lean].reduce((a,b)=>Math.abs(a)>Math.abs(b)?a:b);
    return this.steer(strongest*s,t);
  }
};
