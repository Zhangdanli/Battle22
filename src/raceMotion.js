'use strict';

// One recogniser per side. No need to see the knees, feet or resting wrists.
window.RaceMotion=class RaceMotion {
  constructor(){this.reset()}
  reset(){
    this.base=null;
    this.progress=0;
    this.last=-Infinity;
    this.up=this.down=false;
    this.lift=this.squat=null;
  }
  calibrate(f,time){
    const b=this.base;
    if(!b || Math.hypot(f.x-b.x,f.y-b.y)>.18*b.width || Math.abs(f.width-b.width)>.22*b.width){
      this.base={time,x:f.x,y:f.y,width:f.width,count:1};
      this.progress=0;
      return;
    }
    b.count++;
    for(const key of ['x','y','width'])b[key]+=(f[key]-b[key])/b.count;
    this.progress=Math.min(1,(time-b.time)/600);
  }
  read(f,time){
    const gap=time-this.last;
    if((!f && gap>180) || gap>400){
      if(this.progress<1)this.reset();
      this.up=this.down=false;
      this.lift=this.squat=null;
    }
    if(f && time>this.last){
      this.last=time;
      if(this.progress<1)this.calibrate(f,time);
      if(this.progress===1){
        // Keep the standing baseline fixed during play. Otherwise a long
        // crouch would gradually look like a return to standing.
        const drop=(this.base.y-f.y)/this.base.width;
        const squat=drop>(this.down ? .16 : .32);
        const lift=f.arms.some(h=>h.y>(this.up ? -.06 : .12));
        // Confirm both onset and release on two readings to reject spikes.
        if(lift===this.lift)this.up=lift;
        if(squat===this.squat)this.down=squat;
        this.lift=lift;
        this.squat=squat;
      }
    }
    return {present:time-this.last<=180,ready:this.progress===1,progress:this.progress,
      up:this.up,down:this.down};
  }
};
