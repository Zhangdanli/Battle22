'use strict';
// Choreograph the actors and lens in world space. A new move blends out the
// previous take without changing input timing or the simulated hit boxes.
const DuelView=(()=>{
  const ease=(a,b,u)=>{const t=clamp((u-a)/(b-a));return t*t*(3-2*t)};
  const pulse=(a,b,c,u)=>ease(a,b,u)*(1-ease(b,c,u));
  function compose(b,t,h,m){
    const p=h.pose,f=h.face,v=m.pose,u=p.ultTime;
    const at=(a,d)=>ease(a,d,u),beat=(a,d,e)=>pulse(a,d,e,u);
    const kind=p.kind,link=p.follow?.weight||0;
    const cast=at(0,.34)*(1-at(1.38,2.1));
    const near=p.melee,forward=p.punch,roll=b.formation.arc;
    const recoil=p.recoil,step=Math.sin(t*1.9),weight=1-link;
    const weave=weight*near*Math.sin(4.7*t+.6)*.14;
    const turn=roll*(b.shift?.cross?1:0);
    const amount=(reduced?0:1);
    // Actual distance from the lens changes on a flank or a lunging attack.
    h.z=amount*(32*step*weight+54*near+turn*174+51*p.dash+32*forward-30*recoil);
    m.z=amount*(-48*Math.sin(1.34*t+.4)-42*near-88*turn+110*v.lunge+53*v.leap);
    h.yaw+=f*amount*(weave+weight*.12*step+.29*p.dash-.16*p.guard+.17*recoil-.18*p.hit+.40*roll);
    m.yaw+=f*amount*(.15*Math.sin(1.13*t+2.1)-.26*v.wind+.13*v.fire+.26*v.hit-.29*v.lunge);
    const shock=pulse(0,.06,.43,v.hitAge);
    const back=pulse(0,.07,.49,p.hitAge);
    h.x+=f*(8*forward-13*recoil-14*back);
    m.x+=f*shock*(near?19:12);
    m.roll=-f*.065*shock;h.roll=f*.052*back;
    let arc=0,pitch=0,dolly=0,slide=0;
    if(cast&&amount){
      const open=at(.30,.62);
      const advance=1-Math.max(near,p.dash);
      if(kind===0){
        const kick=beat(.51,.57,.73)+beat(.72,.76,.93)+beat(.93,1,1.33);
        h.x-=f*27*kick;h.z+=58*cast;
        m.x+=f*23*kick;m.roll-=f*.083*kick;
        arc=.21-.35*open;pitch=-.08;dolly=82;slide=-f*47*(1-open)
      }else if(kind===1){
        // Two real passes: in front of the opponent, then through the rear lane.
        const first=at(.23,.57),second=at(.67,.98),returning=at(1.15,1.54);
        const across=first-second,run=at(.14,.41)*(1-returning);
        h.x+=((m.x-h.x+f*132)*across+f*(156*second*(1-returning)-43*beat(.01,.21,.34)))*advance;
        h.y-=98*beat(.18,.44,.67)+58*beat(.66,.86,1.14);
        h.z+=advance*(242*beat(.15,.45,.68)-181*beat(.64,.85,1.05)+62*run);
        h.yaw+=f*TAU*across;h.roll-=f*.28*beat(.27,.48,.69);
        m.y-=53*beat(.48,.77,1.28);
        arc=-.20+.37*first-.34*second;pitch=.075;
        slide=f*189*run*advance;dolly=187*run;
      }else if(kind===2){
        h.y-=65*cast;h.z-=64*cast;h.yaw+=.46*f*cast;
        m.y-=29*shock;m.roll+=.09*f*shock;
        arc=-.22+.39*at(.32,1.46);pitch=.14*open-.04;dolly=-50
      }else if(kind===3){
        const heave=beat(.91,1.11,1.62);
        h.x+=f*52*beat(.19,.58,1.43)*advance;h.z+=68*cast;
        m.y-=122*heave;m.z-=117*heave;m.roll-=.31*f*heave;
        arc=.25-.36*at(.38,1.15);pitch=-.12+.18*heave;dolly=60
      }else if(kind===4){
        const sky=at(.15,.56)*(1-at(.71,1.04)),dive=at(.71,1.04)*(1-at(1.11,1.63));
        h.y-=114*sky;h.z-=220*sky-128*dive;
        h.x+=((m.x-h.x)*.64*dive+f*65*sky)*advance;
        h.roll=f*(.2*sky-.65*beat(.68,.91,1.21));h.yaw-=.4*sky*f;
        m.roll-=.18*shock*f;arc=-.28+.46*open;pitch=.18-.27*open;
        slide=114*f*dive;dolly=109*dive-80*sky
      }else{
        const draw=at(.26,1.04)*(1-at(1.21,1.63));
        m.x-=f*147*draw*advance;m.y-=76*draw;
        m.z-=180*draw;m.yaw+=.56*f*Math.sin(u*6)*draw;m.roll+=.17*f*draw;
        h.y-=43*cast;h.z+=87*cast;
        arc=.31*Math.sin(3.7*u);pitch=.155;dolly=112;slide=-f*43*draw
      }
    }
    const lift=clamp(p.air+turn);
    const yaw=amount*(.079*Math.sin(.77*t)+.045*Math.cos(t*1.33)+f*(arc*cast+.132*near+.07*roll));
    const elevation=amount*(.025+.029*Math.cos(.85*t)+pitch*cast+.063*near);
    const zoom=amount*(near*(132-92*lift)+dolly*cast+35*shock);
    return {yaw,elevation,zoom,slide:slide*cast*amount,kind,u,cast,near};
  }
  function plate(cam){
    const plate=document.getElementById('arena');
    if(!plate)return;
    if(!cam||reduced){if(plate.style.transform)plate.style.transform='';return}
    const k=1.043+.00029*Math.max(cam.zoom,0);
    plate.style.transform='translate('+Math.round(cam.yaw*68-cam.slide*.1)+'px,'+
      Math.round(-66*cam.elevation)+'px) scale('+k.toFixed(3)+')'
  }
  function grade(cam){
    const n=cam.cast;
    if(n<=0)return;
    const tint=['#00337d','#690c07','#45137d','#014331','#ac5f06','#002c55'][cam.kind];
    c.save();c.globalAlpha=.84*n;
    const g=c.createRadialGradient(720,344,70,720,344,832);
    g.addColorStop(0,tint+'72');g.addColorStop(.6,tint+'ca');g.addColorStop(1,'#000319');
    rect(-100,-100,1640,1010,g);c.restore()
  }
  return {compose,plate,grade};
})();
