(() => {
  'use strict';

  // Artwork is in a 200-unit space, with the origin at the feet. Keep the
  // silhouettes as paths so the same characters stay sharp on the cover.
  const paths=new Map();
  function shape(d){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    return paths.get(d);
  }
  const sides=[-1,1];
  window.drawRacer=function drawRacer(g,i,x,y,height,phase,{jump=0,duck=0,hit=0,front=false}={}){
    const fox=i===1;
    const edge=fox?'#9f352b':'#21518f',ink=fox?'#57232b':'#112f57';
    const jersey=fox?['#ff9650','#ff4326','#db2332','#a31a31']:['#48dbff','#188dff','#195ae3','#183482'];
    const scarf=fox?['#fffaa6','#ffd32c','#ff8b15']:['#b4ffff','#1ce4f5','#0096d6'];
    const pearl=['#fff','#fff','#e4f6ff','#accaf3'];
    const fur=fox?['#fff3a5','#ffc14d','#ff8124','#ed4621']:pearl;
    const swing=Math.sin(phase),bounce=Math.cos(2*phase),wave=Math.sin(phase*.86);
    const run=front?0:(1-jump)*(1-duck)*(1-hit);
    const bob=front?1.4*wave:-run*(1+bounce)*2;
    const hip=bob+19*duck,neck=hip+duck*19;
    const tilt=(front ? (fox?1:-1)*(.055+.023*wave) : .058*swing*run)+(fox?-1:1)*.34*hit;
    const sideShift=front?0:3.5*run*swing;
    function gradient(p,colors){
      colors.forEach((color,n)=>p.addColorStop(n/(colors.length-1),color));
      return p;
    }
    const fade=(y,h,colors)=>gradient(g.createLinearGradient(0,y,0,y+h),colors);
    const round=(x,y,r,colors)=>gradient(g.createRadialGradient(x-.33*r,y-.55*r,0,x,y,r),colors);
    function paint(p,fill,stroke,w=2.4){
      if(fill){g.fillStyle=fill;g.fill(p)}
      if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
    }
    function oval(x,y,a,b,...color){
      const p=new Path2D();
      p.ellipse(x,y,a,b,0,0,2*Math.PI);
      paint(p,...color);
    }
    const path=(d,...color)=>paint(shape(d),...color);
    function segment(ax,ay,bx,by,width,color){
      g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);
      g.lineWidth=width;g.strokeStyle=color;g.stroke();
    }
    function at(x,y,rotation=0,sx=1,sy=1){
      g.save();g.translate(x,y);g.rotate(rotation);g.scale(sx,sy);
    }

    function shoe(kick){
      path('M-14 1Q-14 -14 -9 -15Q-3 -19 8 -15L12 -10Q22 -7 19 3Q18 10 0 10Q-16 10 -14 1Z',
        round(1,-7,17,jersey),edge);
      path('M-12 -9Q-3 -5 10 -13L10 -10Q4 -4 -12 -5Z','#ffffffa0');
      path('M-12 -4L-6 -2L-3 -5L1 -3L-1 1L-11 1Z',scarf[1]);
      if(front){
        path('M-8 -1Q-4 -13 11 -10C17 -10 22 -5 19 1L12 4L-6 4Z',fade(-10,14,pearl),'#0001',1);
        path('M-6 -11L1 -8M-8 -8L-2 -5',null,'#fff',2);
      }
      // The sole turns to face the viewer as the heel kicks back.
      at(0,5-kick*5,0,1,.41+kick*.76);
      path('M-14 0Q-15 -10 0 -10C16 -10 21 -6 19 3Q15 10 0 10Q-14 10 -14 0Z',fade(-9,19,pearl),edge,2);
      path('M-11 2Q-14 -6 -3 -6L-1 6Q-8 7 -11 2ZM2 -6Q18 -7 16 1Q14 6 4 6Z',fade(-6,12,[jersey[2],jersey[3]]));
      if(kick>.24)path('M-8 -2L-5 0L-8 2M6 -2L9 0L6 2',null,scarf[1],1.8);
      g.restore();
    }

    function leg(s){
      const stride=s*swing*run;
      const kick=Math.max(0,stride);
      const tuck=(fox?1:-1)===s?jump:0;
      const fx=front?20:16+7*kick+9*jump+14*duck+9*hit;
      const fy=front?-10:-10+bob-17*kick-14*tuck;
      const knee=16+6*jump+14*duck+2*Math.max(0,-stride);
      at(0,0,0,s);
      segment(13,-34+hip,knee,-22+hip-6*duck,20,edge);
      segment(13,-34+hip,knee,-22+hip-6*duck,16,jersey[3]);
      segment(knee,-22+hip-6*duck,fx,fy,16,edge);
      segment(knee,-22+hip-6*duck,fx,fy,12,'#eaf7ff');
      g.restore();
      return {s,fx,fy,angle:.12*stride+.38*tuck+.23*hit,kick:.98*kick+.77*tuck};
    }

    function arm(s){
      const lift=jump+.55*hit;
      const cheer=front&&s===(fox?1:-1)?1:0;
      // The arm moves forward as the same-side heel rises. Foreshortening
      // changes the elbow bend and how much of the glove is visible.
      const reach=s*swing*run;
      const ex=40+6*reach+20*lift+10*cheer+8*duck;
      const ey=-48-9*reach-44*lift-27*cheer+23*duck+3*wave*cheer;
      const wx=47+26*lift+19*cheer+6*wave*cheer+16*duck+6*reach;
      const wy=-43-18*reach-7*run-82*lift-60*cheer+4*wave*cheer+28*duck;
      at(0,bob,0,s);
      const sy=-65+neck-bob;
      segment(24,sy,ex,ey,20,edge);
      segment(ex,ey,wx,wy,16,edge);
      segment(ex,ey,wx,wy,12,fox?'#924037':'#ccdef7');
      segment(24,sy,ex,ey,15,round(ex,ey,25,jersey));
      segment(24,sy-4,ex-2,ey-3,3.4,'#ffffff58');
      oval(26,sy,10,9,round(26,sy,10,jersey));
      const glove=1-.19*reach;
      at(wx,wy,Math.atan2(wy-ey,wx-ex)+Math.PI/2,glove,glove);
      path('M-10 3L10 3L10 11Q0 14 -10 11Z',fade(3,9,scarf),edge,2);
      path('M-11 4C-18 -8 -8 -15 1 -14C14 -14 17 -1 10 4Q0 9 -11 4Z',round(0,-3,14,pearl),edge,2);
      oval(-9,0,5,6,round(-9,0,7,pearl),edge,1.6);
      path('M-3 -9L-4 -6M3 -9L2 -6',null,'#71a2dd',1.5);
      g.restore();g.restore();
    }

    function tail(){
      const wag=fox ? .085*Math.cos(phase)*run+.07*wave-.12*jump-.18*duck : .05*wave;
      at(sideShift+(fox?8:0),-26+hip*.52+.6*wave,wag,1,1-.45*duck);
      if(fox){
        path('M0 1C27 22 67 10 68 -30Q51 -20 39 -22Q30 -23 22 -17L23 -21Q11 -18 0 1Z',
          round(34,-14,27,fur),edge);
        path('M34 -21Q48 -18 67 -29Q68 -3 43 7L46 -5L38 -2L41 -14L34 -10Z',fade(-26,32,['#fff','#fff9db','#ffc99f']));
        path('M16 0Q20 -9 31 -13',null,'#ffce62',3);
      }else{
        oval(0,1,11,10,round(0,1,12,pearl),edge,2);
        oval(-3,-3,3,2,'#fff');
      }
      g.restore();
    }

    function shirt(){
      at(sideShift,neck-78*.49*duck,tilt*.58,1+.13*duck,1-.49*duck);
      path('M-24 -43Q-34 -20 -14 -21L0 -25L14 -21Q34 -20 24 -43Z',jersey[3],edge);
      path('M-26 -66Q-25 -85 0 -85Q25 -85 26 -66L23 -40Q20 -31 0 -32Q-20 -31 -23 -40Z',
        round(-3,-64,36,jersey),edge);
      path('M-24 -67Q-16 -59 -18 -40L-23 -44ZM24 -67Q16 -59 18 -40L23 -44Z',scarf[1]);
      path('M-21 -43Q0 -38 21 -43L20 -39Q0 -34 -20 -39Z','#fff');
      // Bold, italic race numbers, independent of the system font.
      const digit=fox?'M-11 -61C-9 -72 13 -72 12 -61Q12 -55 0 -50L10 -50L9 -44H-13L-12 -49Q4 -59 4 -60C6 -65 -2 -65 -3 -61Z':
        'M-9 -64L0 -69H7L3 -44H-5L-2 -61L-9 -58Z';
      g.translate(0,-5);g.scale(1,.88);
      path(digit,null,jersey[3],2);
      path(digit,'white');
      g.restore();
    }

    function streamers(){
      const s=fox?1:-1;
      at(sideShift-s*19,-81+neck,s*(.03+.14*wave+.32*jump+.22*duck),s);
      path('M5 2C-21 -11 -30 21 -54 7L-47 19L-53 25Q-32 34 -19 19L0 12Z',fade(0,26,scarf),edge,2);
      path('M-42 16Q-31 20 -24 12',null,'#fff8',2);
      g.restore();
    }
    function collar(){
      at(sideShift,-80+neck,tilt*.6);
      path('M-32 -2Q-36 8 -24 10Q0 18 24 10Q36 8 32 -2L28 -9H-28Z',fade(-5,22,scarf),edge);
      path('M-20 6Q-6 11 9 8',null,'#fff9',2);
      g.restore();
    }

    function ear(s){
      const angle=(fox ? .03:.17)+.061*wave+.07*s*run*swing+duck*(fox?1.12:1.29)+jump*.3;
      at(0,0,0,s);
      at(fox?33:19,-27,angle,1,(fox?1:.93)-.2*duck);
      if(fox){
        path('M-24 -3Q-13 -34 16 -49Q24 -53 25 -43Q32 -9 11 15Z',fade(-54,65,fur),edge,2.8);
        path('M-4 -34Q4 -42 17 -48Q22 -51 23 -43L24 -24L16 -28L16 -24Z','#743338');
        if(front)path('M-11 -9Q-3 -26 15 -34Q21 -16 10 2L6 -5L2 -1Z',fade(-32,32,['#fc6971','#ffd7af','#fffbda']));
      }else{
        const d='M-12 4C-24 -30 -14 -65 2 -61C20 -56 22 -24 10 5Z';
        path(d,fade(-62,72,pearl),edge,2.7);
        if(front)path('M-6 -2Q-13 -52 2 -51Q13 -49 6 -3Z',fade(-55,52,['#fc8a99','#ffbec9','#ffecf3']));
        else{
          path('M-13 -41Q-10 -62 3 -60Q12 -58 15 -39Q3 -31 -13 -41Z',fade(-60,24,scarf));
          path('M-13 -34Q1 -26 15 -32',null,jersey[1],4);
        }
        path('M-5 -53Q-2 -57 2 -55',null,'#ffffffe6',3.3);
      }
      g.restore();g.restore();
    }
    function face(){
      if(fox)path('M0 19Q-21 0 -46 3L-42 10L-54 14Q-36 36 0 36Q36 36 54 14L42 10L46 3Q21 0 0 19Z',fade(1,38,['#fff','#fff9ed','#ffccaf']));
      for(const s of sides){
        at(0,0,0,s);
        if(fox&&s===1){
          path('M10 8Q18 0 28 2L19 6L26 9Q17 7 10 10Z',ink,ink,1);
        }else{
          oval(18,5,9,12,fade(-7,24,[ink,ink,fox?'#ee6543':'#0cc7fd']),ink,2);
          oval(18,3,5.8,8,ink);
          oval(18-3*s,0,3.8,4.2,'white');
          oval(18+3*s,9,1.8,1.8,'#fff');
        }
        path('M12 -11Q17 -15 23 -13',null,fox?'#77342c':'#4772a6',2.5);
        oval(32,16,8,4.4,'#ff8995');
        path('M29 15L30 13M33 15L34 13',null,'#ffd0cf',1.6);
        g.restore();
      }
      path('M-4 12Q0 10 4 12Q3 16 0 16Q-3 16 -4 12Z',fox?ink:'#e16a82');
      path('M-10 19Q0 22 10 19C7 34 -7 34 -10 19Z',ink,ink,1.8);
      path('M-6 25Q0 22 6 25Q0 34 -6 25Z','#ff8194');
    }
    function head(){
      at(sideShift,-115+neck+duck*12,tilt,1+.035*duck,1-.31*duck);
      for(const s of sides)ear(s);
      const d=fox?'M-49 0Q-47 -46 0 -46Q47 -46 49 0L56 8L50 8L59 15Q40 39 0 39Q-40 39 -59 15L-50 8L-56 8Z':
        'M-51 6C-51 -27 -30 -41 0 -41C30 -41 51 -27 51 6Q51 39 0 39Q-51 39 -51 6Z';
      path(d,round(-3,-5,58,fur),edge,2.8);
      if(fox){
        path('M-16 -41Q-17 -53 -5 -55L-5 -50L8 -56L8 -48L20 -46L14 -38Z',fade(-56,17,['#ffcf57','#ff9f30']),'#c95727',1.7);
        if(!front)path('M-46 9L-53 15Q-36 34 0 35Q36 34 53 15L46 9Q31 23 15 19L17 22Q0 27 -17 22L-15 19Q-31 23 -46 9Z',fade(9,30,['#ffde8a','#fffcd1','#ffd6a6']));
      }
      // Headband crosses the forehead and wraps lower behind the head.
      at(0,front?-25:-6,0,front ? .946 : 1);
      path('M-50 -7Q0 -15 50 -7L52 6Q0 -3 -52 6Z',fade(-12,19,jersey),edge,2);
      path('M-49 -3Q0 -11 49 -3',null,scarf[1],3);
      path('M-38 -6L-25 -8',null,'#fff9',2);
      if(front){
        at(0,-4);
        path('M0 -11L4 -5L11 -3L6 2L7 9L0 6L-7 9L-6 2L-11 -3L-4 -5Z','#ffcf43','#fff',2.2);
        g.restore();
      }else{
        path('M-15 -8L-8 -5L-15 -2M-5 -8L2 -5L-5 -2M5 -8L12 -5L5 -2',null,'#fff',2.9);
      }
      g.restore();
      if(front)face();
      else path('M-29 -26Q-16 -35 -5 -33',null,'#fff8',3.6);
      g.restore();
    }

    g.save();g.translate(x,y);g.scale(height/200,height/200);
    g.lineCap=g.lineJoin='round';
    if(!window.RaceModels?.draw(g,i,0,0,200,phase,{jump,duck,hit,front})){
      drawFlat();
    }
    function drawFlat(){
      if(front&&fox)tail();
      const shoes=sides.map(leg);
      streamers();
      for(const s of sides)arm(s);
      shirt();
      if(!front&&fox)tail();
      for(const {s,fx,fy,angle,kick} of shoes){
        at(fx*s,fy,angle*s,s*(.96+.06*kick));
        shoe(kick);
        g.restore();
      }
      if(!front&&!fox)tail();
      collar();head();
    }
    if(hit>0){
      for(let k=0;k<3;k++){
        const a=k*2.094+phase;
        at(66*Math.cos(a),-158+29*Math.sin(a),a,hit,hit);
        path('M0 -12L4 -4L12 -2L6 4L7 12L0 8L-7 12L-6 4L-12 -2L-4 -4Z','#ffd72d','#fff',2.6);
        g.restore();
      }
    }
    g.restore();
  };
})();
