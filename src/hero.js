// TUTU / T-07. Joint coordinates are relative to the centre of the stance.
(() => {
  'use strict';
  const paths = new Map();
  const shape = d => {
    if (typeof d !== 'string') return d;
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  };
  const ink='#040b1d', joint='#12213b', steel='#7e97b9', ice='#eafaff', white='#fff';
  const finishes=[
    { blue:'#1a5dcd', edge:'#86caff', cobalt:'#0e3183', gold:'#ffbf46',
      jet:'#09ebff', lit:'#affbff', aura:'#008cff70',
      plate:['#72c1ff','#185bd3','#153284','#09163e'], trim:['#fffddd','#ffde53','#ff990b','#9b4710'],
      silk:['#ff703d','#da2432','#970c29','#410b29'] },
    { blue:'#e62b20', edge:'#ffaf8e', cobalt:'#8e0f18', gold:'#ff922f',
      jet:'#ff9417', lit:'#fff6a5', aura:'#ff301483',
      plate:['#ff9c68','#f22817','#a20f0c','#3e0822'], trim:['#ffe2c2','#ff9426','#ff5a08','#922010'],
      silk:['#ffe253','#ff8300','#d0250c','#4c0b19'] },
    { blue:'#7849e5', edge:'#d2b8ff', cobalt:'#432787', gold:'#c4eaff',
      jet:'#c087ff', lit:'#f1e2ff', aura:'#8828ff9a',
      plate:['#d3a3ff','#6639cf','#352375','#100a2a'], trim:['#ffffff','#c5edff','#6688ab','#24325a'],
      silk:['#d2faff','#986bff','#4b1fc5','#1a123e'] },
    { blue:'#0e6554', edge:'#a0ffe5', cobalt:'#103c39', gold:'#ebae61',
      jet:'#56ffc1',lit:'#cbffe9',aura:'#29fca981',
      plate:['#84d8c2','#147460','#104b3e','#061c24'],trim:['#fff2c4','#eeaf63','#ac5c26','#432313'] },
    { blue:'#fff7e3', edge:'#fffff6', cobalt:'#836732', gold:'#efaf23',
      jet:'#ffda63',lit:'#fffbe5',aura:'#ffa92a8c',
      plate:['#ffffff','#fff7d8','#a2b0bf','#3f506a'],trim:['#fffbd8','#ffd763','#b87817','#593608'] },
    { blue:'#284051', edge:'#99d4e3', cobalt:'#154953', gold:'#86aaba',
      jet:'#22ffe3',lit:'#ccfff6',aura:'#20ffd174',
      plate:['#557084','#21364b','#101b2a','#050819'],trim:['#dcfffc','#698b9f','#263c54','#091d2c'] }
  ];
  const clamp = v => Math.min(1,Math.max(0,v));

  window.drawHero = function drawHero(c,pose={}) {
    const {time:t=0,kind=0,shoot=0,hit=0,charge=0,super:ult=0,
      air=0,punch=0,win=0} = pose;
    const red=kind===1, violet=kind===2, bastion=kind===3, falcon=kind===4, diver=kind===5;
    const {blue,edge,cobalt,gold,jet,lit,aura,plate,trim,silk}=finishes[kind]||finishes[0];
    // Priority blending keeps overlapping moves from dislocating joints.
    const guard=(pose.guard||0)*(1-punch)*(1-win);
    const dash=(pose.dash||0)*(1-punch)*(1-guard)*(1-win);
    const fire = Math.max(shoot,ult), burst = Math.max(fire,charge), run = dash+punch;
    const breath = Math.sin(t*3.1)*(1-run)*(1-air);
    const follow=pose.follow, tracking=clamp(follow?.weight||0);
    const lean=tracking*Math.max(-1,Math.min(1,follow?.tilt||0));
    const bend=tracking*clamp(follow?.crouch||0);
    const h = -106 + breath*1.8 + guard*7 + dash*9 - air*9 - win*6 + 25*bend;
    // Input coordinates use shoulder widths and a Y-up camera frame. Project
    // a reach towards the camera along the fighter's forward axis as well.
    function followArm(side,sx,sy,bx,by,wx,wy,gun=false) {
      if (!tracking) return;
      const arm=follow.arms?.find(a=>a.side===side);
      if (!arm || !Number.isFinite(arm.x) || !Number.isFinite(arm.y)) return;
      const weight=tracking*clamp(arm.weight??1);
      if(!weight)return;
      const dx=80*arm.x+66*(arm.z||0),dy=-80*arm.y;
      const reach=gun?144:118;
      const factor=Math.min(1,reach/(Math.hypot(dx,dy)||1));
      const u=dx*factor,v=dy*factor;
      // Missing elbows bend out and down from the shoulder. When measured,
      // keep their screen projection and cap unusually long limb segments.
      let ex,ey;
      if(Number.isFinite(arm.ex)&&Number.isFinite(arm.ey)){
        ex=80*arm.ex+66*(arm.ez||0);ey=-80*arm.ey;
      }else{
        const slack=Math.sqrt(Math.max(0,1-(u*u+v*v)/(reach*reach)));
        ex=.44*u+side*slack*38;
        ey=.44*v+slack*25;
      }
      const upper=Math.min(1,69/(Math.hypot(ex,ey)||1));
      ex*=upper;ey*=upper;
      const lower=Math.min(1,(gun?94:70)/(Math.hypot(u-ex,v-ey)||1));
      return {weight,bx:bx+(sx+ex-bx)*weight,by:by+(sy+ey-by)*weight,
        wx:wx+(sx+ex+(u-ex)*lower-wx)*weight,wy:wy+(sy+ey+(v-ey)*lower-wy)*weight};
    }
    c.save();
    c.lineJoin='round'; c.lineCap='round';
    function part(x,y,r,fn,sx=1,sy=1) {
      c.save(); c.translate(x,y); if (r) c.rotate(r); c.scale(sx,sy); fn(); c.restore();
    }
    function g(x,y,u,v,...colors) {
      const a=c.createLinearGradient(x,y,u,v);
      colors.forEach((col,i)=>a.addColorStop(i/(colors.length-1),col));
      return a;
    }
    function p(d,f,s,w=1.35) {
      const q=shape(d);
      if (f) {c.fillStyle=f; c.fill(q);}
      if (s) {c.strokeStyle=s;c.lineWidth=w;c.stroke(q);}
    }
    const panel=(d,col,w=2.2)=>p(d,col,ink,w);
    const l=(d,s=edge,w=1.3)=>p(d,null,s,w);
    function disc(x,y,r,f,s,w=1) {
      const a=new Path2D(); a.arc(x,y,r,0,6.28319); p(a,f,s,w);
    }
    function light(d,col=jet,w=2) {
      l(d,col+'38',w+4);
      l(d,col,w);
      l(d,white,w*.43);
    }
    function glow(x,y,r,a=1) {
      const gl=c.createRadialGradient(x,y,0,x,y,r);
      gl.addColorStop(0,lit); gl.addColorStop(.17,jet); gl.addColorStop(.5,aura); gl.addColorStop(1,'#007bff00');
      c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha*=clamp(a); disc(x,y,r,gl); c.restore();
    }
    const alloy=(a,b)=>red ? g(0,a,0,b,'#c8d4e3','#556078','#313543','#090e1b') : g(0,a,0,b,white,'#b8ddff','#6485ad','#253d65');
    const paint=(a,b)=>g(0,a,0,b,...plate);
    const black=(a,b)=>g(0,a,0,b,'#486499','#192b51','#070f25');
    const brass=(a,b)=>g(-9,a,10,b,...trim);
    // Segmented pistons between freely positioned joints.
    function beam(ax,ay,bx,by,fn) {
      const len=Math.hypot(bx-ax,by-ay);
      part(ax,ay,Math.atan2(ay-by,ax-bx)+Math.PI/2,fn,1,len/60);
    }
    function hinge(r) {
      disc(0,0,r,alloy(-r,r),ink,2);
      disc(0,0,r*.78,joint,ink,1.5);
      disc(0,0,r*.48,cobalt,jet,1.5);
      disc(0,0,r*.26,ice);
    }
    function thigh() {
      panel('M-17 -7L14 -7 17 27 12 63 -15 63 -18 23Z',black(-10,55));
      panel('M-19 10L-6 4 19 12 20 35 9 51 -14 44Z',g(-16,17,18,37,'#243957','#5879a6','#193669','#0b1f40'));
      p('M-19 10L-7 6 -3 42 -14 38Z',alloy(8,43));
      p('M3 6L20 11 19 37 8 29Z',paint(5,35));
      light('M-13 16L-10 32');
      l('M3 10L9 29 16 33',edge);
      l('M-12 49L9 55',steel,2);
    }
    function shin() {
      panel('M-13 -10L11 -9 17 62 -17 61Z',black(-9,58));
      panel('M-22 5L-8 -5 19 4 24 28 18 54 -14 57 -24 28Z',paint(-2,53));
      p('M-22 6L-5 14 -11 27 -13 55 -20 49 -24 23Z',alloy(3,49));
      p('M-4 16L11 8 20 22 15 42 -12 51 -9 31Z',g(-10,13,16,50,edge,blue,cobalt));
      p('M14 11L22 16 25 44 14 52 17 33Z',alloy(16,50));
      l('M-21 11L-4 17 11 10 20 22',ice);
      l('M-6 38L9 31 M-7 43L9 36',joint,2);
      light('M-5 28L6 23');
      panel('M-16 47L16 41 21 50 16 58 -14 61 -19 55Z',brass(40,61),1.7);
      l('M-16 49L14 43 19 49',white);
      p('M-14 60L-17 51 -8 48 -7 58Z',joint);
    }
    function boot() {
      panel('M-20 -31L0 -37 17 -30 22 -22 43 -16 50 -7 48 -1 -20 -1 -24 -12Z',paint(-34,-4));
      p('M1 -28L15 -27 25 -19 46 -13 32 -12 16 -16Z',alloy(-26,-11));
      panel('M-21 -25L-8 -20 -4 -9 -20 -6 -24 -13Z',alloy(-25,-6),1.5);
      p('M-7 -20L16 -22 24 -15 15 -9 -3 -9Z',ink);
      light('M2 -15L13 -16');
      panel('M-22 -10L-7 -7 48 -8 50 -3 45 0 -21 0Z',black(-12,1),1.6);
      l('M-4 -7L35 -8',edge);
      l('M29 -17L42 -14 47 -10',ice,1.7);
    }
    function leg(side,kx,ky,fx,fy,angle) {
      const sx=side*16;
      kx+=side*17*bend;ky-=12*bend;
      beam(sx,h,kx,ky,thigh);
      part(fx,fy,angle,boot);
      beam(kx,ky,fx,fy-21,shin);
      if(falcon)part(fx,fy,angle,()=>{
        panel('M16 -18L40 -10 66 -2 22 -6Z',brass(-19,0));
        panel('M-23 -21L-36 -71 -14 -53 -9 -20Z',alloy(-71,-22));
      });
      if(bastion)part(fx,fy,angle,()=>{
        for(let i=0;i<3;i++)part(11+i*14,0,0,()=>panel('M0 -11L9 -12 15 0 1 -1Z',brass(-12,1)));
      });
      part(kx,ky,-.19*side,()=>{
        hinge(17);
        panel('M-12 -11L-2 -23 14 -18 21 -1 13 13 -4 18 -15 7Z',alloy(-20,15));
        p('M-2 -22L13 -17 18 -3 0 -8 -11 -11Z',ice);
        p('M0 -8L18 -3 13 11 0 14Z',steel);
        p('M-14 4L-2 -6 0 14 -4 16Z',cobalt);
        light('M3 -15L10 -12');
      });
    }
    // The upper body leans independently of the feet.
    const x=5+21*punch+39*dash-15*hit-4*fire-6*charge-4*win+32*lean+6*bend;
    const y=h-76+3*breath+5*guard+24*dash+7*punch-6*air+5*lean*lean+6*bend;
    // Each suit carries a different rig. Anchors are in the original fighter
    // coordinates; plasma launchers and the ring continue to track the torso.
    const aux=[], heavy=kind===0, close=clamp(Math.max(punch,pose.melee||0))*(1-fire);
    const recoil=pose.recoil||0;
    function rack(dx,dy,a,k=1) {
      part(dx,dy,a,()=>{
        panel('M-48 -25L-7 -29 30 -24 36 -19 36 19 26 24 -37 18 -47 10Z',alloy(-30,25),3);
        panel('M-48 -23L-21 -16 -20 20 -41 14 -48 7Z',paint(-24,20));
        l('M-44 -20L-26 -15 -26 13',ice,1.7);
        for(let i=0;i<4;i++)part(-43+i*5,-12+i*1.4,0,()=>l('M0 0L0 19',ink,2.4));
        panel('M-19 -18L-13 -24 30 -23 37 -17 37 17 31 23 -16 20 -20 14Z',black(-22,23));
        p('M-13 -17L31 -17 34 -13 34 13 30 18 -13 15Z',ink);
        l('M-30 -24L-2 -27 21 -25',gold,2.7);
        for(let i=0;i<6;i++){
          const u=-8+i%3*17,v=i<3?-9:8;
          disc(u,v,6.8,'#160815',steel,1.1);disc(u,v,4.8,'#f73e00');
          disc(u,v,2.6,'#5a0c05');disc(u-1,v-1,1.6,'#ffdf8a');
        }
      },k,k);
      aux.push({x:dx+10*k*Math.cos(a),y:dy+10*k*Math.sin(a)});
    }
    // Rear armour modules pivot from the same thorax as the tracked arms.
    function hex(size,mat,core){
      part(0,0,0,()=>{
        panel('M0 -24L21 -12 21 12 0 24 -21 12 -21 -12Z',brass(-23,22),1.6);
        panel('M0 -20L18 -10 18 10 0 20 -18 10 -18 -10Z',mat,1.5);
        p('M0 -17L15 -8 0 -3 -14 -7Z',edge+'63');
        if(core) {
          p('M0 -9L8 -5 8 5 0 9 -8 5 -8 -5Z',jet);
          p('M0 -5L4 -2 4 2 0 5 -4 2 -4 -2Z',white);
        }
      },size/24,size/24);
    }
    function bulwark(){
      disc(0,0,105,brass(-106,103),ink,4);
      disc(0,0,98,black(-98,96),ice,2);
      for(let i=0;i<6;i++)part(0,0,i*Math.PI/3,()=>{
        panel('M-14 -99L0 -116 11 -100Z',brass(-116,-99));
        part(0,-65,0,()=>hex(37,paint(-39,39),true));
      });
      hex(43,black(-35,29),false);hex(29,paint(-31,26),true);
      glow(0,0,26,.69+guard*.23);
    }
    if(bastion) {
      part(x-63-19*run,y-8,.02*breath+.15*lean,bulwark,.89,1.05);
      for(const dir of [-1,1])aux.push({x:x+dir*61,y:y-13});
    }else if(falcon) {
      for(const dir of [1,-1]){
        const u=x+dir*78-20,v=y-29+9*breath+8*dir*lean;
        part(u,v,.09*breath-.18*run,()=>{
          panel('M-104 5L-62 -15 -3 -14 10 -4 4 17 -64 7Z',alloy(-17,14));
          for(let i=0;i<5;i++)part(-4,0,(-.34+.29*i)+.08*breath+.16*burst,()=>{
            panel('M-15 -15L47 -15 138 0 72 11 8 12Z',alloy(-15,14),2.5);
            p('M0 -10L54 -12 126 0 60 -1 10 6Z',brass(-12,8));
            p('M12 1L110 2 56 7Z',ink);
            light('M19 -2L52 -8 113 -1',jet,2.3);
          },1-i*.06,1);
          disc(0,0,22,brass(-23,23),ink,2);
          disc(0,0,16,ink,white,2);
          disc(0,0,11,steel,jet,2);
          disc(0,0,5,jet);
          glow(0,0,19,.6);
        },dir*(dir<0?1:.8),1);
        aux.push({x:u,y:v});
      }
    }else if(diver) {
      // Four independent chains of interlocked titanium collars, following
      // a moving control point and an animated spear tip.
      for(let i=0;i<4;i++){
        const phase=t*(2.1+i*.24)+i*1.57, high=i<2, dir=i%2?1:-1;
        const ox=x-22+dir*6,oy=y+(high?-9:9);
        const tx=x+(high?(dir<0?-192:54):(dir<0?-199:155))+12*Math.cos(phase)+fire*26;
        const ty=y+(high?(dir<0?-36:-133):(dir<0?61:99))+16*Math.sin(phase)-49*fire;
        const cx=x+(high?(dir<0?-132:-84):(dir<0?-94:89))+14*Math.sin(phase);
        const cy=y+(high?-215:172)+16*Math.cos(phase);
        let px=ox,py=oy,theta=0;
        for(let j=1;j<=12;j++){
          const a=j/12,b=1-a;
          const nx=ox*b*b+2*a*b*cx+tx*a*a,ny=oy*b*b+2*a*b*cy+ty*a*a;
          theta=Math.atan2(ny-py,nx-px);
          part(px,py,theta,()=>{
            panel('M-2 -10L16 -9 21 -6 21 7 15 9 -2 10Z',black(-10,9),1.4);
            p('M1 -10L5 -9 5 9 1 10Z',alloy(-9,9));
            light('M1 -8L1 8',jet,1.1);
            l('M6 -6L16 -6',steel,1.5);
          },Math.hypot(nx-px,ny-py)/18,1-a*.3);
          px=nx;py=ny;
        }
        part(tx,ty,theta,()=>{
          panel('M-8 -8L9 -14 22 -5 34 0 23 7 8 14 -9 7 4 0Z',alloy(-15,15));
          panel('M-4 -4L12 -9 26 -2 17 9 3 5Z',black(-10,8),1.2);
          disc(12,0,6,white,jet,2);glow(12,0,20,.78+burst*.18);
        });
        if(high)aux.push({x:tx+12*Math.cos(theta),y:ty+12*Math.sin(theta)});
      }
    }else if(heavy){
      const fold=.48+.49*run-.16*fire;
      for(const d of [-1,1])part(x-35+d*26,y-20,.20*d-fold,()=>{
        panel('M-16 4L-18 -52 -11 -60 -12 -137 10 -137 11 -58 19 -50 17 4Z',black(-115,0),3);
        panel('M-13 -97L-14 -136 13 -136 13 -97Z',paint(-135,-97));
        panel('M-12 -128L-10 -144 9 -144 12 -128Z',alloy(-145,-129));
        p('M-9 -144L8 -144 8 -141 -9 -141Z',ink);
        panel('M-14 -95L12 -95 12 -88 -14 -88Z',brass(-95,-88));
        light('M-6 -121L-6 -105',jet,3);
        l('M6 -87L6 -63',ice,2);
        panel('M-18 2L-18 -44 -10 -53 17 -51 19 -19 11 3Z',paint(-53,3));
      },1,.97+.04*d-.09*recoil);
      rack(x+75,y-41+5*run+13*lean,-.06+.23*lean,.84);
    } else if(red){
      part(x-29,y-3,.96+.17*dash-.09*breath,()=>{
        panel('M-11 5L-9 -75 9 -75 11 7Z',black(-78,4));
        for(let i=0;i<6;i++)part(0,-66+i*9,0,()=>l('M-7 1L6 -2',blue,4));
        panel('M-9 -76L9 -76 9 -69 -9 -69Z',brass(-78,-69));
        panel('M-22 -10L23 -10 21 -3 -23 -3Z',brass(-13,-4));
        panel('M-11 -4L12 -4 10 115 3 174 -9 128Z',black(0,165));
        p('M-8 7L6 7 6 127 1 156 -4 125Z',paint(0,160));
        l('M-6 7L-4 127 1 160',edge,1.7);
        for(const offset of [97,134])part(0,offset,0,()=>panel('M-9 0L10 0 10 5 -9 5Z',brass(0,5)));
      });
    } else {
      const ox=x-55-7*charge,oy=y-4+5*Math.sin(2*t),radius=112+burst*9;
      part(ox,oy,.08*t,()=>{
        disc(0,0,radius,null,ink,15);
        disc(0,0,radius,null,alloy(-radius,radius),11);
        disc(0,0,radius+5,null,jet,3);
        c.setLineDash([36,8]);disc(0,0,radius-10,null,ice,2);
        c.setLineDash([18,12]);disc(0,0,radius-38,null,jet,2.5);c.setLineDash([]);
        for(let i=0;i<8;i++)part(0,0,i*Math.PI/4,()=>part(radius,0,0,()=>{
          panel('M-15 -5L-3 -13 22 -1 -3 13 -15 6Z',paint(-14,13));
          panel('M4 -5L24 0 5 6Z',alloy(-7,7));
          disc(-3,0,7,jet,ink,2.2);
          light('M-15 0L-28 0',jet,2.6);
        }));
      },.90,1);
      for(let i=0;i<4;i++){
        const a=.58+Math.PI*(i>>1)+(i%2)*(Math.PI-1.16)+Math.sin(t*1.7)*.12;
        const u=ox+Math.cos(a)*(radius+39),v=oy+Math.sin(a)*(radius+54);
        const yaw=.68*Math.cos(t*2.65+i*.4)*(1-fire)-.32*Math.sin(a);
        part(u,v,yaw,()=>{
          panel('M-49 -23L-7 -14 11 -9 41 0 7 8 -17 14 -54 21 -31 0Z',black(-16,19),3);
          panel('M-46 -22L-10 -14 21 -5 -12 -4Z M-48 19L-16 7 21 6 -14 12Z',alloy(-19,20));
          panel('M-17 0L1 -15 16 0 1 15Z',paint(-16,16));
          p('M-11 0L0 -10 10 0 0 10Z',jet);p('M-7 0L0 -6 6 0 0 6Z',ice);
          light('M13 0L36 0',jet,2.4);
          glow(0,0,22+12*burst,.53+.32*fire);
        },.77,.77);
        aux.push({x:u+28*Math.cos(yaw),y:v+28*Math.sin(yaw)});
      }
    }
    if(violet) {
      const hover=22+5*Math.sin(t*3.1);
      leg(1,62+19*run,h-3-24*air,71+12*run,-hover-24-20*air,.24-.5*air);
      leg(-1,-46-4*run,h+34-10*air,-82-11*run,-hover-12*air,.38-.36*air);
      for(const [u,v] of [[-82-11*run,-hover-12*air],[71+12*run,-hover-24-20*air]]){
        part(u,v,.26,()=>{
          p('M-11 -8L0 25 10 -8Z',g(0,-6,0,26,ice,jet,'#8b59ff00'));
          glow(0,1,23,.65);
        });
      }
    }else {
      leg(1,57+8*run+7*air-6*win,h+26-39*air+8*guard,76+9*run-10*air-11*win,-2-38*air,.38*air);
      leg(-1,-55-8*run+15*win+3*air,h+39-10*air-3*run,-104-14*run+34*win+6*air,-16*air,-.03-.52*air);
    }
    part(0,h,0,()=>{
      panel('M-36 -17L-18 -29 24 -24 39 -8 20 16 -1 19 -32 7Z',black(-30,12));
      panel('M-32 -17L-8 -11 -14 9 -42 16 -40 -7Z',paint(-18,18));
      p('M-31 -16L-12 -10 -15 -4 -39 -8Z',alloy(-16,-4));
      panel('M22 -16L38 -12 45 9 23 5Z',cobalt);
      panel('M-6 -14L25 -16 23 3 10 12 -5 3Z',alloy(-14,12));
      panel('M2 -10L18 -12 15 -2 8 3 2 0Z',brass(-11,2),1.3);
    });
    // Helmet scarf, two separate wind-driven pennants.
    function scarf(dx,dy,width,k) {
      const flow=t*5+k, lift=Math.sin(flow)*9;
      part(dx,dy,-.16+.18*run+.16*air+.22*hit+.045*Math.sin(flow),()=>{
        const back=new Path2D();
        back.moveTo(2,0); back.bezierCurveTo(-65,6,-68,-61+lift,-165,-22-lift);
        back.lineTo(-123,-20-lift); back.lineTo(-153,2-lift);
        back.bezierCurveTo(-74,-31+lift,-63,46,6,24); back.closePath();
        p(back,g(-97,-39,-109,22,...silk),ink,2.2);
        const fold=new Path2D();
        fold.moveTo(1,10);fold.bezierCurveTo(-71,22,-74,-52+lift,-161,-22-lift);
        fold.bezierCurveTo(-65,-62+lift,-67,12,1,1);fold.closePath();
        p(fold,silk[0]);
        const seam = new Path2D();
        seam.moveTo(-86,-17+lift*.55); seam.lineTo(-98,-18+lift*.46); seam.lineTo(-115,-10+lift*.2);
        l(seam,violet?lit:'#ffc469',1.8);
      },1+run*.18,width);
    }
    if(red){
      scarf(x-23,y-26,.72,2.1);
      scarf(x-19,y-36,1,0);
    }
    function bicep() {
      panel('M-14 -6L14 -8 17 39 14 61 -15 61 -17 34Z',black(-10,60));
      panel('M-18 12L19 9 17 33 10 44 -16 37Z',alloy(9,42));
      p('M-17 19L-3 25 -4 37 -16 35Z',blue);
      l('M-11 48L10 50 M-11 55L10 57',steel,2);
    }
    function shoulder() {
      if(bastion) {
        panel('M-53 -9L-34 -33 13 -35 34 -17 31 15 7 26 -42 16Z',paint(-39,26),3);
        p('M-48 -7L-30 -26 12 -32 25 -22 -4 -20Z',edge);
        panel('M-44 -12L-64 -42 -34 -26 -24 -17Z',brass(-38,-7));
        part(-11,-1,0,()=>hex(26,black(-22,20),true));return;
      }
      if(falcon) {
        panel('M-51 -25L-20 -26 18 -23 37 7 11 12 -10 21 -23 3Z',alloy(-27,22));
        p('M-48 -24L-23 -17 11 13 -18 2Z',brass(-23,16));
        l('M-29 -21L12 -17 27 -3',white,2.4);return;
      }
      if(diver){
        disc(0,0,31,alloy(-33,34),ink,3);
        disc(0,0,27,black(-26,27),ink,3);
        disc(0,0,20,ink,jet,3.4);part(0,0,0,()=>hinge(14));return;
      }
      if(red) {
        // Twin rear-facing vanes and a layered flared pauldron.
        panel('M14 -14L-57 -53 -35 -14 -62 -27 -32 8Z',paint(-51,2));
        p('M-53 -49L-10 -23 -3 -14 -38 -33Z',brass(-49,-15));
        l('M-52 -48L-13 -26',ice);
        light('M-50 -21L-32 -8');
        panel('M-52 14L-26 -20 -2 -31 20 -27 34 -7 31 14 -6 10 -24 22Z',paint(-33,22));
        p('M-50 12L-25 -18 -6 -14 24 5 -17 -2Z',black(-19,10));
        p('M-25 -19L-3 -29 18 -25 30 -10 7 -19 -9 -13Z',edge);
        l('M-35 -5L-22 -19 -6 -14 22 5',ice);
        light('M-39 7L-21 -10 -12 -8 M-26 11L-18 3',jet,2.4);
        p('M12 -14L29 -5 29 9 18 0Z',brass(-14,9));
        return;
      }
      if(violet){
        // Prism array with a hovering induction ring.
        panel('M-25 3L-49 -24 -27 -17 -29 -47 0 -22 19 -40 18 0Z',brass(-47,-2));
        p('M-26 -41L-7 -23 -18 -14Z M-43 -19L-25 -10 -28 -4Z',cobalt);
        panel('M-40 13L-23 -17 -3 -29 19 -24 32 3 9 18 -23 23Z',paint(-24,18));
        p('M-40 11L-16 -18 -20 5 -7 20 -26 24Z',alloy(-15,19));
        p('M1 -22L17 -22 27 -3 25 9 16 -7Z',alloy(-16,12));
        part(-1,0,0,()=>{
          panel('M0 -19L18 -1 2 19 -18 -1Z',ink);
          p('M0 -13L11 -2 2 11 -10 -1Z',jet);
          light('M0 -7L1 4');
          glow(0,-1,21,.75);
        });
        light('M-31 16L-27 10 M-24 17L-21 12',lit);
        return;
      }
      panel('M-34 5L-20 -22 5 -30 23 -22 32 0 14 22 -19 26 -39 18Z',paint(-30,23));
      p('M-32 2L-20 -21 5 -28 22 -21 4 -16 -21 -10Z',ice);
      p('M-31 2L-20 -9 5 -16 21 -19 2 -5 -27 9Z',blue);
      p('M-38 17L-31 6 -5 -6 10 10 -16 23Z',black(-2,24));
      p('M-32 9L-7 -2 -5 4 -28 15Z',brass(-1,15));
      l('M-34 5L-7 -7 3 -5 18 -17',edge);
      light('M-16 16L-5 12');
      p('M11 10L25 -9 30 0 16 18Z',alloy(-8,17));
    }
    function cannon() {
      if(falcon){
        panel('M-92 -18L-50 -24 -21 -13 5 -6 11 0 -3 9 -46 19 -83 14Z',alloy(-25,18),2.7);
        panel('M-48 -15L-4 -9 19 0 -11 8 -37 6Z',black(-15,11));
        p('M-76 -22L-55 -25 -48 18 -67 16Z',brass(-23,19));
        for(const side of [-1,1])part(0,0,0,()=>{
          panel('M-67 -12L-45 -20 31 -9 -20 -7Z',brass(-19,-4));
          light('M-45 -17L21 -10',jet,1.4);
        },1,side);
        glow(1,0,18+15*fire,.76);return;
      }
      if(diver){
        panel('M-94 -17L-50 -22 -17 -17 -14 17 -49 22 -92 16Z',black(-20,22));
        for(let i=0;i<6;i++)part(-87+i*9,0,0,()=>{
          panel('M-1 -21L4 -23 4 22 -1 21Z',i===2?jet:alloy(-22,22),1.5);
        });
        for(const d of [-1,1])part(0,0,0,()=>{
          panel('M-52 -9L-45 -26 11 -27 26 -17 -25 -11Z',alloy(-27,-10));
          light('M-39 -20L15 -22',jet,4.7);
        },1,d);
        panel('M-37 -11L-11 -16 6 0 -13 15 -35 11Z',black(-15,15));
        p('M-19 -10L-3 0 -19 10 -32 0Z',jet);glow(-6,0,27+19*fire,.82);return;
      }
      panel('M-85 -15L-66 -27 -32 -29 -5 -21 0 18 -38 28 -68 24 -85 13Z',black(-30,26));
      panel('M-91 -11L-80 -20 -65 -24 -65 21 -81 18 -91 10Z',alloy(-23,22));
      panel('M-81 -24L-63 -30 -54 -25 -55 23 -67 29 -82 22Z',brass(-31,26));
      p('M-80 -12L-59 -16 -61 16 -80 11Z',ink);
      panel('M-67 -25L-50 -34 -17 -33 -6 -22 -6 21 -23 32 -53 30 -71 17 -72 -13Z',paint(-33,33));
      p('M-66 -23L-48 -32 -20 -31 -12 -25 -49 -26 -70 -15Z',ice);
      p('M-70 14L-65 -10 -45 -19 -9 -17 -11 15 -49 16Z',black(-20,17));
      p('M-62 -11L-37 -23 -19 -20 -21 -10 -51 -6 -63 -1Z',cobalt);
      p('M-70 12L-54 6 -19 6 -21 13 -43 16Z',blue);
      l('M-68 -10L-47 -19 -18 -18 M-70 14L-49 18 -20 15',edge,1.6);
      light('M-58 0L-47 -4 -24 -4',jet,4+burst*2);
      light('M-49 23L-29 23',jet,2);
      for (let i=0;i<3;i++) part(i*8-49,-25,0,()=>l('M0 0L3 -4',joint,2.5));
      panel('M-25 -28L-14 -29 -2 -23 0 22 -15 28 -28 23 -31 -2Z',brass(-30,28));
      p('M-26 -26L-11 -29 -2 -22 -26 -18Z',ice);
      p('M-29 -8L-11 -9 -11 10 -29 8Z',gold);
      part(-4,0,0,()=>{
        disc(0,0,25,alloy(-26,25),ink,2.4);
        disc(0,0,20,ink,jet,2);
        disc(0,0,14+burst*5,cobalt,jet,2);
        disc(0,0,7+burst*8,white,jet,3);
      },.43,1);
      if(red) {
        // Two sharp forks bracket the plasma muzzle.
        for (const sy of [-1,1]) part(0,0,0,()=>{
          panel('M-77 12L-31 17 20 24 -14 35 -45 38 -68 29Z',paint(34,12));
          p('M-42 20L18 24 -21 32 -57 30Z',brass(18,31));
          l('M-57 29L-20 33 16 25',white,1.5);
          light('M-71 17L-57 22 -46 22',jet);
        },1,sy);
      } else if (violet) {
        for(let i=0;i<3;i++) part(-63+i*17,0,0,()=>{
          panel('M-8 -29L-1 -40 5 -38 -3 -16 -3 14 6 34 0 40 -9 27 -14 6 -13 -13Z',alloy(-34,35));
          p('M-6 -28L-11 4 -4 24 -6 1Z',ink);
          light('M-5 -29L-10 -10 -10 9 -6 21',jet,2.2);
        });
        part(7,0,0,()=>{
          disc(0,0,29,null,jet,4);
          disc(0,0,29,null,white,1.5);
        },.38,1);
      }
      glow(-1,0,16+burst*26,.55+burst*.4);
      if (burst>.04) {
        c.save(); c.globalAlpha*=clamp(burst);
        glow(-37,-4,25,.42);
        l('M-14 0L12 0 M-3 -19L-3 19',white,2.5);
        c.restore();
      }
    }
    let gunX=175+(-13+7*win-28*guard-29*hit-27*dash-54*punch+32*lean)*(1-fire);
    let gunY=-150+(31-23*charge-33*guard+23*hit+22*dash+46*punch-20*air+31*bend+9*lean)*(1-fire);
    let gunR=(.29+.13*breath-.29*charge-.71*guard+.34*hit+.22*dash+.25*punch-.22*air)*(1-fire);
    let ex=close>.5?x+63:gunX-86*Math.cos(gunR),ey=close>.5?y+41:gunY-86*Math.sin(gunR);
    const rightY=y-6+10*lean;
    const right=followArm(1,x+26,rightY,ex,ey,close>.5?x+100-13*punch:gunX,close>.5?y-8-15*guard:gunY,close<=.5);
    if(right){
      ex=right.bx;ey=right.by;gunX=right.wx;gunY=right.wy;
      gunR=Math.atan2(gunY-ey,gunX-ex);
    }
    beam(x+26,rightY,ex,ey,bicep);
    part(x+34,rightY+1,.57+.22*lean,shoulder,-.88,.91);
    function drawWeapon(){
      part(ex,ey,0,()=>hinge(15));
      if(close>.5){
        const wx=right?gunX:x+100-13*punch,wy=right?gunY:y-8-15*guard;
        beam(ex,ey,wx,wy,forearm);
        part(wx,wy,right?gunR-Math.PI/2:-2.35,glove);
      }else{
        let scale=heavy?1.18:1;
        if(right)scale+=(Math.max(.56,Math.hypot(gunX-ex,gunY-ey)/86)-scale)*right.weight;
        part(gunX,gunY,gunR,cannon,scale,heavy?1.25:bastion?1.17:red?.75:.86);
      }
    }
    const crossing=right&&gunX<x+45;
    if(!crossing)drawWeapon();
    beam(0,h-2,x,y,()=>{
      panel('M-19 -4L20 -6 30 51 -34 48Z',black(-5,48));
      for(let i=0;i<3;i++) part(0,4+i*10,0,()=>{
        panel('M-23 -3L10 2 23 -2 21 5 9 10 -23 5Z',alloy(-6,10),1.5);
        p('M-22 -3L-5 0 1 7 -22 4Z',cobalt);
      });
    });
    const headX=x+2+run*11-7*hit+16*lean;
    const headY=y-73+breath*.5+guard*3+4*lean*lean;
    beam(x,y-22,headX,headY+15,()=>{
      panel('M-19 0L20 0 18 60 -18 60Z',black(0,57));
      l('M-14 19L14 19 M-14 30L14 30',steel,1.7);
    });
    part(x,y,punch*.16+dash*.32-hit*.13+.24*lean,()=>{
      panel('M-50 -13L-16 -32 28 -30 50 -13 45 19 20 45 -15 44 -39 20Z',black(-30,44));
      panel('M-43 -15L-16 -26 31 -24 47 -14 38 9 14 27 -24 17Z',paint(-21,31));
      p('M-25 15L3 20 16 32 31 20 21 39 -7 39Z',cobalt);
      p('M-38 -17L-23 -24 13 2 41 -20 49 -10 17 20 4 17Z',alloy(-18,19));
      p('M-26 -15L11 6 39 -16 15 11Z',ice);
      part(15,13,.14,()=>{
        if (bastion){
          hex(24,black(-22,22),true);
        } else if(falcon){
          panel('M-30 -14L-5 -1 0 -18 14 -3 32 -16 5 21 -5 18Z',brass(-18,20));
          p('M-4 -7L7 -1 1 8 -8 0Z',white);
        } else if (red) {
          panel('M-24 -12L1 -7 20 -13 4 17 -5 16Z',brass(-11,16));
          p('M-14 -5L11 -5 0 11Z',ink);
          light('M-7 -2L5 -2 0 7Z');
        } else if(violet){
          panel('M0 -18L22 0 0 19 -21 0Z',alloy(-17,16));
          p('M0 -14L15 0 0 14 -14 0Z',ink);
          light('M2 -10L-6 1 4 1 -1 9');
        } else {
          disc(0,0,17,brass(-16,14),ink,1.6);
          disc(0,0,14,ink,steel,1);
          disc(0,0,10,cobalt,jet,2);
          disc(0,0,6,white);
        }
        glow(0,0,23,.58+burst*.3);
      },.86,1);
      panel('M-33 -29L-10 -40 39 -33 35 -19 13 -6 -20 -16Z',g(0,-35,0,-7,...(red?silk:plate)));
      l('M-18 -23L11 -14 32 -21',red?silk[0]:ice,2);
    });
    function helmet() {
      if(bastion){
        panel('M-45 -19L-29 -45 10 -47 38 -34 49 -8 43 32 21 44 -24 37 -44 12Z',paint(-49,43),3);
        panel('M-18 -13L39 -18 52 -7 51 8 18 16 -9 9Z',black(-18,18));
        light('M-7 -3L32 -6 49 -4',jet,5);
        panel('M9 12L43 7 46 33 25 41 5 31Z',brass(5,37));
        for(let i=0;i<4;i++)part(14+8*i,14-1.5*i,0,()=>l('M0 0L0 15',ink,3));
        panel('M-37 -24L-14 -39 35 -30 54 -13 25 -9 -25 -11Z',paint(-37,-8));
        l('M-20 -15L19 -16 43 -13',ice,1.8);
        for(const s of [-1,1])part(9+s*36,-19,.32*s,()=>{
          panel('M-11 4L-16 -13 -4 -46 3 -19 13 -4 4 8Z',brass(-45,6));
          l('M-4 -36L-9 -13 -6 1',white,1.7);
        });
        part(-29,7,0,()=>hex(19,black(-17,17),true));
        glow(32,-4,28,.52+.36*fire);return;
      }
      if(falcon){
        panel('M-42 -4L-36 -25 -10 -41 26 -32 43 -17 41 12 22 41 -11 33 -28 15Z',black(-39,40),2.6);
        panel('M-30 -8L-49 -41 -59 -78 -27 -45 -7 -26Z',brass(-76,-11));
        panel('M-42 -7L-44 -39 -18 -51 23 -39 45 -19 48 0 15 -12Z',alloy(-55,5));
        p('M-40 -36L-16 -47 19 -37 39 -18 -5 -28Z',white);
        panel('M-41 -22L21 -14 45 0 37 11 -2 0 -38 -1Z',ink);
        light('M-15 -11L24 -3 34 -4',jet,4);
        panel('M31 -15L55 -3 49 24 36 35 36 11 26 4Z',brass(-11,36));
        p('M34 -8L50 -2 40 11Z',white);
        panel('M-9 15L-71 -30 -48 4 -25 24 2 33Z',alloy(-30,34));
        p('M-61 -17L-27 8 0 20 -31 15Z',brass(-14,18));
        glow(26,-3,24,.58+.22*fire);return;
      }
      if(diver) {
        disc(-4,-3,49,alloy(-50,46),ink,3);
        disc(-2,-3,44,black(-48,42),ice);
        part(17,0,0,()=>{
          disc(0,0,43,alloy(-43,43),ink,3);
          disc(0,0,37,ink,jet,3);
          disc(4,0,31,paint(-33,33),steel,2.6);
          disc(9,0,25,g(0,-23,8,24,'#22bfa9','#08293b',ink),ink,3);
          disc(13,0,15,null,jet,2.5);disc(15,0,9,white,lit,1);
          glow(12,0,36,.62+.30*fire);
          l('M-12 -14Q0 -27 18 -18',ice,3);
        },.86,1);
        part(-27,0,0,()=>hinge(21));
        for(let i=0;i<5;i++)part(-20-i*3,21+6*i,-.48,()=>{
          panel('M-6 -4L6 -4 7 6 -7 6Z',black(-3,6));l('M-6 0L5 0',steel,2.2);
        });
        return;
      }
      // Far temple antenna.
      if(red){
        panel('M28 -19L48 -35 48 -61 57 -50 58 -30 40 -6Z',brass(-56,-13));
        p('M48 -57L54 -45 52 -29 36 -17 48 -33Z',ice);
      } else if(violet) {
        panel('M25 -18L33 -55 43 -31 53 -45 49 -17 35 -6Z',alloy(-56,-9));
        p('M29 -14L34 -45 41 -27Z',blue);
      } else {
        panel('M26 -14L26 -44 47 -40 50 -10Z',alloy(-45,-12));
        panel('M31 -43L35 -64 39 -63 38 -40Z',paint(-64,-38));
      }
      // Crown.
      panel('M-42 -3L-37 -24 -19 -40 4 -46 26 -41 42 -26 48 -5 44 24 33 39 18 44 -18 38 -39 20Z',black(-42,36),3);
      panel('M-40 -9L-36 -24 -17 -40 6 -45 29 -39 42 -24 45 -12 15 4 -30 -1Z',paint(-45,2),1.6);
      p('M-37 -24L-18 -40 6 -45 17 -42 -4 -38 -22 -28Z',ice);
      p('M-17 -32L4 -41 26 -39 37 -28 18 -32 -7 -25Z',blue);
      l('M-34 -15L-21 -28 -7 -34 13 -39',edge,1.5);
      p('M0 -39L11 -44 31 -38 36 -29 29 -22 21 -34Z',cobalt);
      p('M10 -44L18 -44 34 -38 39 -30 34 -28 28 -36Z',alloy(-44,-25));
      l('M-26 -30L-12 -27 -2 -32',ink,1.2);
      // Carbon faceplate and segmented lower jaw.
      panel('M-25 -10L5 -15 34 -4 48 -18 50 6 42 24 32 43 10 41 -21 26Z',g(-5,-7,10,35,'#07122a','#112b47','#071023'),2.4);
      panel('M-4 9L20 15 34 9 43 13 40 30 31 41 12 37 -2 27Z',black(8,38),1.5);
      p('M7 17L20 21 33 13 43 16 41 21 34 19 20 27Z',alloy(11,29));
      p('M34 17L42 18 40 30 30 40 28 26Z',alloy(17,39));
      l('M12 25L20 30 24 28 M13 30L20 35 24 33',steel,1.4);
      l('M32 25L37 22',edge);
      panel('M-23 -7L-10 -14 -6 12 12 24 17 40 -5 36 -21 25Z',alloy(-14,39),1.6);
      p('M-10 8L-6 13 11 24 16 38 -3 30Z',ice);
      p('M-22 12L-15 12 -8 21 -8 28 -21 25Z',cobalt);
      p('M-10 14L4 24 5 31 -3 27Z',joint);
      light('M-6 19L2 25',jet,1.5);
      // Visor, illuminated eye inserts and ridge.
      const eyeColor=hit>.4?'#ff5855':ult>.1?'#ffd430':jet;
      p('M-5 -10L32 1 48 -13 47 1 36 12 19 13 1 6Z',g(4,-7,3,11,ink,cobalt,joint));
      p('M-4 -7L28 3 32 9 18 10 4 4Z',eyeColor);
      p('M36 4L47 -9 45 1 38 8 35 8Z',eyeColor);
      p('M1 -4L27 4 29 7 19 7 7 2Z M38 4L45 -4 43 2 38 6Z',white);
      if (hit<.4) {
        glow(16,3,22,.42+burst*.19);
        glow(41,2,12,.43+burst*.2);
      }
      panel('M-24 -14L-3 -21 30 -7 43 -21 49 -16 46 -10 34 4 26 1 -6 -11 -20 -5Z',alloy(-20,2),1.7);
      p('M-20 -13L-4 -18 32 -4 45 -17 32 0 -6 -13Z',ice);
      panel('M-8 -21L15 -26 28 -21 40 -26 32 -6 25 -4Z',paint(-27,-3),1.8);
      p('M13 -24L28 -20 37 -22 31 -8Z',edge);
      if (red) {
        // Helmet with an ember crest and swept-back, forked horns.
        panel('M-17 -16L-45 -28 -62 -62 -31 -39 0 -35 23 -16Z',paint(-61,-17));
        p('M-57 -56L-38 -32 -7 -24 -31 -37Z',brass(-52,-22));
        l('M-58 -57L-31 -38 -13 -37',ice);
        panel('M-32 -43L-40 -72 -16 -50 18 -42 36 -24 26 -10 9 -26Z',paint(-65,-13));
        p('M-36 -66L-10 -44 13 -38 27 -21 3 -33 -23 -43Z',brass(-56,-26));
        l('M-33 -63L-14 -47 14 -39',lit);
        panel('M-10 -28L16 -26 33 -12 -3 -19Z',brass(-28,-10));
        light('M13 -34L25 -23');
        p('M1 22L25 32 33 19 30 42 9 40Z',paint(23,42));
        light('M11 30L23 36 28 32',jet,1.3);
      } else if(violet) {
        // Tall split crystalline crest, with angular sensor wings.
        panel('M-33 -21L-59 -51 -19 -38 -19 -68 9 -44 18 -75 37 -34 29 -10Z',alloy(-69,-10));
        p('M-51 -46L-23 -36 21 -19 -17 -23Z M-15 -59L6 -40 16 -29 -8 -37Z M18 -67L32 -31 21 -25Z',cobalt);
        l('M-19 -65L8 -41 18 -71',ice,2);
        panel('M-22 -24L0 -35 20 -30 34 -18 27 -8Z',paint(-37,-11));
        panel('M4 -29L20 -52 31 -26 23 -13Z',cobalt,1.7);
        p('M12 -29L20 -44 26 -26 22 -20Z',jet);
        glow(20,-29,20,.5);
        light('M19 -36L21 -26');
      } else {
        panel('M-44 -11L-44 -41 -29 -54 23 -51 43 -39 49 -17 30 -11 -18 -19Z',alloy(-50,-14));
        panel('M-27 -49L-18 -61 11 -58 25 -50 30 -19 -11 -16Z',paint(-60,-17));
        l('M-14 -46L15 -45',ice,3);
        panel('M-40 -40L-15 -44 -9 -19 -37 -19Z',paint(-44,-17));
        panel('M-11 -33L51 -28 55 -5 36 14 18 14 -5 6Z',black(-31,3),2.7);
        p('M-6 -22L49 -18 49 -5 33 10 2 2Z',cobalt);
        light('M1 -9L28 -2 46 -8',jet,5);
        panel('M-29 -48L-27 -69 -22 -69 -23 -47Z',paint(-66,-47));
      }
      // Temple turbine, guard and aerial details.
      panel('M-44 -12L-29 -23 -11 -15 -8 12 -22 28 -40 24 -48 14Z',paint(-23,26),1.8);
      p('M-44 -12L-28 -21 -22 -17 -40 -6Z',ice);
      panel('M-43 -8L-54 -15 -47 9 -34 19 -30 0Z',alloy(-15,18),1.5);
      part(-26,3,-.15,()=>{
        disc(0,0,19,alloy(-19,15),ink,1.8);
        disc(0,0,16,brass(-16,15),ink,1.3);
        disc(0,0,12,ink);
        disc(0,0,8,cobalt,jet,1.4);
        disc(0,0,4,ice);
        glow(-1,-1,12,.4);
      },.82,1);
      if(red){
        panel('M-12 -2L-31 -10 -58 -29 -47 -3 -31 13 -13 8Z',paint(-23,11),1.5);
        light('M-48 -16L-32 1 -21 3');
      } else if(violet){
        panel('M-23 0L-66 -22 -53 1 -68 -2 -35 15Z',alloy(-18,18),1.6);
        light('M-55 -13L-36 2',jet);
      }
      p('M-38 23L-30 24 -20 19 -17 23 -32 30Z',blue);
      l('M-43 -6L-39 -11 M-46 -9L-44 -12',jet,1.4);
      if (burst>.1 || win>.1) {
        c.save(); c.globalAlpha*=clamp(Math.max(burst,win)*.65);
        glow(23,-22,23);
        l('M-11 0L58 1',lit,1.2);
        c.restore();
      }
    }
    if(crossing)drawWeapon();
    part(headX,headY,.032*breath+.16*run-.19*hit+.07*guard-.10*win-.045*fire+.13*lean,helmet,.81,.83);
    function glove() {
      panel('M-15 -3L16 -4 23 12 16 26 -8 29 -20 18Z',black(-4,24));
      for (let i=0;i<4;i++) part(-15+i*9,6-Math.abs(i-1.5)*1.7,.04*(i-2),()=>{
        panel('M-4 2L-2 -1 4 0 5 10 2 17 -4 15Z',alloy(0,15),1.1);
        p('M-3 1L2 0 3 6 -3 7Z',ice);
        l('M-3 10L3 9',joint,1);
      });
      panel('M14 1L22 3 22 14 17 17 11 14 9 9Z',alloy(0,16),1.6);
      p('M-12 -3L13 -7 18 0 13 6 -12 7 -19 3Z',paint(-8,6));
      light('M-9 2L10 0',jet,1.5);
    }
    function forearm() {
      panel('M-15 -5L15 -5 20 47 13 60 -16 60 -23 18Z',black(-4,55));
      panel('M-21 -8L8 -5 24 11 19 45 -14 54 -27 28Z',paint(-8,55));
      p('M-20 -7L8 -4 22 11 0 7 -17 15Z',alloy(-8,22));
      p('M-21 -5L-14 10 -21 31 -33 -18Z',brass(-9,33));
      l('M-31 -13L-23 8 -19 13',ice);
      p('M-17 17L1 10 21 14 15 32 -10 42Z',black(7,42));
      p('M1 13L17 16 13 29 5 32Z',blue);
      light('M-10 20L-6 32 0 29');
      l('M-16 17L0 10 20 13',edge,1.6);
      panel('M-17 45L20 36 17 54 -13 60 -19 56Z',brass(41,59),1.5);
      l('M-15 46L18 38',ice);
      p('M-15 50L9 45 7 53 -12 56Z',cobalt);
      if(red){
        panel('M-19 11L-38 -28 -36 21 -46 9 -29 61 -14 68 -20 45Z',paint(-27,58));
        l('M-37 -20L-31 19 -21 40',gold,2);
        light('M-41 21L-28 55',jet);
      }
    }
    // Shoulder, elbow, wrist and knuckle paths blend between the actions.
    const aX=x-42+punch*55+guard*23;
    const aY=y-4+punch*12+guard*17-10*lean;
    let bX=aX-43-10*dash+123*punch+80*guard+17*win;
    let bY=aY+43+6*breath-40*punch-4*guard-90*win;
    let fX=bX+22-71*dash+36*punch+8*guard-31*win+air*17;
    let fY=bY+34+3*breath-40*punch-92*guard-81*win+6*dash-16*air;
    const left=followArm(-1,aX,aY,bX,bY,fX,fY);
    if(left){bX=left.bx;bY=left.by;fX=left.wx;fY=left.wy;}
    beam(aX,aY,bX,bY,bicep);
    if (red){
      // The forearm blade telescopes into the gauntlet in melee stance.
      part(bX,bY,-.16+.10*breath+.22*dash+.2*guard,()=>{
        panel('M7 11L-45 6 -152 -21 -82 -22 -15 -16 18 -7Z',paint(-24,10));
        p('M-151 -21L-72 -20 -21 -12 2 -2 -40 2Z',brass(-23,4));
        light('M-142 -20L-55 -7 -13 -5',jet,4);
        l('M-151 -21L-43 5',lit,1.5);
        glow(-61,-9,24,.44);
      },1-.77*close-.23*guard,.82);
    }
    part(aX,aY,-.2+.04*breath-.15*guard+.82*punch-.52*win,shoulder);
    if(heavy)rack(x-69,y-42+5*run-13*lean,.12+.05*breath+.23*lean);
    part(bX,bY,0,()=>hinge(14));
    const fa=Math.atan2(fY-bY,fX-bX)-Math.PI/2;
    part(fX,fY,fa-.16*(1-punch),glove);
    beam(bX,bY,fX,fY,forearm);
    if (bastion){
      part(bX*.52+fX*.48,bY*.52+fY*.48,.17*breath+.23*punch,bulwark,.45+.12*guard,.51+.22*guard);
    }
    if (punch>.04) glow(fX+24,fY,45,punch*.57);
    if (guard>.04) glow(fX+9,fY,38,guard*.42);
    c.restore();
    return {muzzle:{x:gunX,y:gunY},fist:{x:fX+20*Math.cos(fa+Math.PI/2),y:fY+20*Math.sin(fa+Math.PI/2)},aux};
  };
})();
