'use strict';

// Both lanes use exactly the same course. Distances are metres, times seconds.
window.RaceEngine=class RaceEngine {
  constructor(random=Math.random,players=2,length=800){
    this.length=length;
    this.actionWindow=1.12;
    this.airTime=1.24;
    this.time=0;
    this.events=[];
    this.course=[];
    this.players=Array.from({length:players},()=>({
      distance:0,score:0,next:0,cleared:0,stars:0,gems:0,ingots:0,finish:null,
      jump:0,duck:0,held:false,slideAt:-Infinity,slow:0,boost:0
    }));
    const pickups=at=>{
      // Place the more valuable items toward the end of a group. A premature
      // jump can miss the last pickup on the way to the next hurdle.
      const kinds=['star',random()<.5?'star':'gem',random()<.42?'ingot':'gem'];
      if(at===6)kinds.splice(1,2,'gem','ingot');
      kinds.forEach((kind,i)=>this.course.push({at:at+i*3,kind}));
    };
    const variants={jump:0,slide:0};
    let previous,repeat=0;
    for(let start=0;start<length;start+=400){
      pickups(start+6);
      let at=start+28;
      for(let i=0;i<15;i++){
        const other=previous==='jump'?'slide':'jump';
        const kind=(start===0&&i<4)||repeat===2||random()<.55?other:previous;
        repeat=previous===kind?repeat+1:1;
        previous=kind;
        this.course.push({at,kind,variant:variants[kind]++%3});
        pickups(at+8);
        at+=i<4?30:i<9?26:21;
      }
    }
  }
  get over(){return this.players.every(p=>p.finish!==null)}
  get winner(){
    if(!this.over||this.players.length===1)return null;
    const [a,b]=this.players;
    const delta=Math.round(a.finish*100)-Math.round(b.finish*100)||b.score-a.score;
    return delta===0?-1:delta<0?0:1;
  }
  pace(p){return 8+2*p.distance/this.length}
  speed(p){
    const factor=p.slow>0 ? .45 : p.boost>0 ? 1.22 : 1;
    return p.finish===null?this.pace(p)*factor:0;
  }
  upcoming(p){
    for(let k=p.next;k<this.course.length;k++){
      const item=this.course[k];
      if(item.kind!=='jump'&&item.kind!=='slide')continue;
      // Account for a boost or slowdown ending before the next hurdle.
      const remaining=item.at-p.distance,speed=this.speed(p);
      const altered=Math.min(remaining/speed,p.slow+p.boost);
      const eta=altered+(remaining-speed*altered)/this.pace(p);
      return {...item,eta};
    }
  }
  // A lift is edge-triggered. Squatting can be held, including on a touch
  // screen. A short tap still gives a useful slide.
  jump(i){
    const p=this.players[i];
    if(p.finish!==null||p.jump||p.held||p.slow>.67)return;
    p.duck=0;p.jump=this.airTime;
    this.events.push({i,kind:'jump'});
  }
  crouch(i,held){
    const p=this.players[i];
    if(p.finish!==null||held===p.held)return;
    p.held=held;
    if(!held)return;
    // A tap on the very first frame of the cue must last through the gate.
    p.duck=this.actionWindow+.05;p.slideAt=this.time;
    this.events.push({i,kind:'slide'});
  }
  height(p){
    const t=p.jump/this.airTime;
    return 4*t*(1-t);
  }
  collect(i,item){
    const p=this.players[i],height=this.height(p);
    if(item.kind!=='jump'&&item.kind!=='slide'){
      if(height>.52)return;
      const points=RaceEngine.points[item.kind];
      p.score+=points;
      p[item.kind+'s']++;
      this.events.push({i,kind:item.kind,points});
      return;
    }
    const jump=item.kind==='jump';
    const pass=jump?height>=.22:!p.jump&&p.duck>0;
    if(pass){
      // Reward the peak of a jump or a well-timed slide. Staying crouched
      // can clear a gate, but it won't keep earning speed boosts.
      const perfect=jump?height>=.83:this.time-p.slideAt<=.85;
      const points=perfect?50:30;
      p.cleared++;p.score+=points;
      if(perfect)p.boost=.85;
      this.events.push({i,kind:perfect?'perfect':'clear',points});
    }else{
      p.slow=1.05;p.jump=p.duck=p.boost=0;
      this.events.push({i,kind:'hit'});
    }
  }
  tick(dt){
    while(dt>0&&!this.over){
      const step=Math.min(dt,1/120);
      this.time+=step;dt-=step;
      for(let i=0;i<this.players.length;i++){
        const p=this.players[i];
        if(p.finish!==null)continue;
        const speed=this.speed(p);
        p.distance+=speed*step;
        p.jump=Math.max(0,p.jump-step);
        p.duck=p.held?Math.max(p.duck-step,.12):Math.max(0,p.duck-step);
        p.slow=Math.max(0,p.slow-step);
        p.boost=Math.max(0,p.boost-step);
        const item=this.course[p.next];
        if(item&&p.distance>=item.at){
          this.collect(i,item);p.next++;
        }
        if(p.distance>=this.length){
          // Interpolate within the frame so two close finishes stay fair.
          p.finish=this.time-(p.distance-this.length)/speed;
          p.distance=this.length;
          p.jump=p.duck=p.boost=p.slow=0;
          this.events.push({i,kind:'finish'});
        }
      }
    }
  }
};
window.RaceEngine.points=Object.freeze({star:10,gem:30,ingot:50});
