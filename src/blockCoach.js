'use strict';

// Draw the three gestures in the same mirrored view as the camera.
window.drawBlockCoach = function drawBlockCoach(canvas,t,still=false){
  const g=canvas.getContext('2d'), pi=Math.PI;
  t=still ? .81 : t%9.3;
  const action=t<3.6?'move':t<6.3?'rotate':'drop';
  const phase=t<3.6?t%1.8:t<6.3?t-3.6:t-6.3;
  const ease=x=>.5-.5*Math.cos(pi*Math.min(1,Math.max(0,x)));
  const hold=(start,peak,end,rest)=>ease((phase-start)/(peak-start))*(1-ease((phase-end)/(rest-end)));
  const side=t<1.8?-1:1;
  const reach=action==='move'?hold(.13,.57,1.04,1.5):0;
  const lean=side*.2*reach;
  const lift=action==='rotate'?hold(.2,.78,1.55,2.22):0;
  const gather=action==='drop'?hold(.14,.65,1.73,2.36):0;
  const clap=action==='drop'?hold(.68,.91,1.16,1.46):0;
  const impact=action==='drop'?hold(.84,.93,1.07,1.3):0;
  const bounce=1.6*Math.sin(t*2*pi/3.1);

  function colors(gradient,stops){
    stops.forEach((color,i)=>gradient.addColorStop(i/(stops.length-1),color));
    return gradient;
  }
  const fade=(y,h,...stops)=>colors(g.createLinearGradient(0,y,0,y+h),stops);
  const orb=(x,y,r,...stops)=>colors(g.createRadialGradient(x-r*.34,y-r*.48,0,x,y,r),stops);
  function paint(path,fill,edge,w=1){
    if(fill){g.fillStyle=fill;g.fill(path)}
    if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke(path)}
  }
  function oval(x,y,rx,ry,...ink){
    const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,pi*2);paint(p,...ink);
  }
  function box(x,y,w,h,r,...ink){
    const p=new Path2D();p.roundRect(x,y,w,h,r);paint(p,...ink);
  }
  const path=(d,...ink)=>paint(new Path2D(d),...ink);
  const pearl=(y,h)=>fade(y,h,'#fff','#f6fdff','#c2e1f8','#95bfeb');
  const blue='#335d9c';

  g.save();
  g.setTransform(canvas.width/280,0,0,canvas.height/200,0,0);
  g.lineCap=g.lineJoin='round';
  g.fillStyle=fade(0,165,'#98e0fd','#ceefff','#fffed8');g.fillRect(0,0,280,200);
  for(const [x,y,s] of [[-2,54,1],[206,29,.75],[235,110,.62],[-13,123,.54]]){
    g.save();g.translate(x+3*Math.sin(t*2*pi/9.3),y);g.scale(s,s);
    path('M0 0Q-8 -16 10 -16C12 -42 47 -40 49 -15Q68 -19 71 -6Q87 -6 88 0Z',fade(-31,35,'#ffffffea','#ffffff64'));
    g.restore();
  }
  path('M0 131Q31 121 71 149Q118 179 191 150Q263 119 280 128V200H0Z','#91e6d2');
  path('M0 144Q55 167 140 158T280 145V200H0Z',fade(146,54,'#d0f590','#93e2a1'));
  oval(140,200,132,38,'#e9fbba');
  for(const [x,y] of [[17,169],[247,183],[37,183],[266,158]]){
    oval(x,y,4.3,2.1,'white');oval(x,y,2.1,4.3,'white');oval(x,y,1.9,1.9,'#ffb12a');
  }
  g.translate(140,182);g.scale(.9,.9);g.translate(0,-182);
  oval(0,183,63,10,'#39988730');
  oval(0,182,43,6,'#2c859d48');
  // Feet stay planted while the upper body pivots above the hips.
  for(const dir of [-1,1]){
    g.save();g.scale(dir,1);
    path('M13 133L21 168',null,blue,21);
    path('M13 133L21 168',null,'#5ca5dd',16);
    box(7,152,27,23,10,pearl(152,26),blue,1.4);
    box(5,166,38,17,8,'#39b8d3',blue,2);
    path('M7 176C6 159 36 157 41 171Q43 177 38 177H10Q7 177 7 176Z',pearl(162,18),blue,1.4);
    g.restore();
  }

  g.save();
  g.translate(lean*4,139+bounce);
  g.rotate(.32*lean);
  g.translate(0,-139);
  const hands=[];
  for(const dir of [-1,1]){
    g.save();g.scale(dir,1);
    const u=dir===1?lift:0, v=dir===side?reach:0;
    const a=.96-1.65*u-1.03*v, b=1.67-2.80*u-1.74*v;
    const ex=28+(26+4*u+7*v)*Math.cos(a)+8*gather-10*clap;
    const ey=101+(26+4*u+7*v)*Math.sin(a)+3*gather-3*clap;
    const wx=(ex+(23+12*u+14*v)*Math.cos(b))*(1-gather)+38*gather-25*clap;
    const wy=(ey+(23+12*u+14*v)*Math.sin(b))*(1-gather)+114*gather;
    hands.push([dir,wx,wy,u+v]);
    const arm=new Path2D();
    arm.moveTo(27,101);arm.lineTo(ex,ey);arm.lineTo(wx,wy);
    paint(arm,null,blue,19);paint(arm,null,'#badff8',15);
    g.translate(-1,-2);paint(arm,null,'#fff',9);g.translate(1,2);
    oval(ex,ey,9,9,orb(ex,ey,9,'#9af5ff','#22bad9','#2179ab'),blue,1.5);
    oval(ex,ey,4,4,'#e9faff');
    oval(27,102,12,13,pearl(89,27),blue,1.5);
    g.restore();
  }
  // Pearl enamel chest with the four coloured tiles from the game icon.
  box(-21,123,42,23,12,fade(125,20,'#1b3863','#447bb6'),blue,2);
  path('M-28 104Q-31 85 0 85Q31 85 28 104L23 128Q21 141 0 141Q-21 141 -23 128Z',
    fade(89,52,'#86acd4','#f6fdff','#fff','#a8ceeb'),blue,1.8);
  box(-13,101,26,26,8,'#f4fcff','#a3c9e6',1.4);
  ['#15c7d0','#ffb32c','#fa6685','#8775eb'].forEach((c,i)=>box(-10+11*(i%2),104+11*Math.floor(i/2),9,9,2.6,c));

  // Leaf aerial, helmet, recessed visor and smile.
  g.save();g.translate(0,84);g.rotate(-.09*lean);g.translate(0,-84);
  path('M0 25Q-19 23 -17 9Q1 8 0 25Z',fade(9,16,'#c8f75c','#4ac56f'),'#2f9d74',1.4);
  path('M0 25Q-3 7 18 7Q19 22 0 25Z',fade(7,18,'#abf574','#0bc796'),'#228d88',1.4);
  path('M2 22L11 14',null,'#d2ffab',2);
  box(-53,43,106,31,13,fade(43,31,'#9bf5ff','#16bed7','#277bb5'),blue,1.8);
  box(-46,21,92,71,30,pearl(24,69),blue,1.8);
  box(-40,31,80,52,23,'#79abda','#fff',1.4);
  box(-39,33,78,48,22,fade(33,49,'#183b70','#0d2349','#22548a'),'#183e70',1.5);
  path('M-33 53Q-31 37 -13 37H15L-8 47Q-26 51 -33 53Z','#ffffff20');
  for(const dir of [-1,1]){
    g.save();g.scale(dir,1);
    path('M10 57C11 47 22 47 23 57',null,'#5cffff',4.7);
    oval(26,64,5.2,2.6,'#ff98af');
    g.restore();
  }
  path('M-6 65Q0 72 6 65',null,'#78f9ff',2.7);
  g.restore();

  for(const [dir,x,y,u] of hands){
    g.save();g.scale(dir,1);g.translate(x,y);
    if(u>.4){
      g.globalAlpha=(u-.4)/.6;
      oval(0,0,18,18,'#fff9d780','#fff',2);
      g.globalAlpha=1;
    }
    // Turn thumbs up as the gloves meet in front of the chest.
    g.rotate(.28-.68*u+1.52*gather);
    oval(-10,3,5.5,6.2,'#ffae31','#ba5d23',1.5);
    oval(0,0,13,13,orb(0,0,13,'#ffe792','#ffae2d','#fc6e1e'),'#c95c22',1.7);
    path('M-7 -4Q-6 -8 0 -8',null,'#fff8d8',2.5);
    g.restore();
  }
  if(impact){
    g.save();g.globalAlpha=impact;g.translate(0,101);g.scale(impact,impact);
    path('M0 -11Q1 -2 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -2 0 -11Z','#ffe74d','#fff',1.8);
    path('M-9 -4L-13 -9M9 -4L13 -9',null,'#ffac19',2.6);
    g.restore();
  }
  g.restore();

  // White outlines keep the arrows distinct against sky and grass.
  function cue(d){
    path(d,'#3976c4','#fff',6);
    g.save();g.translate(0,-2);path(d,fade(-20,40,'#4abaff','#3276e7'));g.restore();
  }
  if(action==='rotate'){
    g.translate(109,43);
    g.rotate(-.65+.8*lift);
    g.scale(.9,.9);
    cue('M10 14A17 17 0 1 1 16 -6L22 -9L18 6L5 -3L11 -4A11 11 0 1 0 6 9Z');
  }else for(const dir of [-1,1]){
    g.save();g.scale(dir,1);
    if(action==='move'){
      g.translate(91+17*reach,62);
      g.globalAlpha=dir===side?1:.26;
      cue('M-16 -5H2V-14L19 0L2 14V5H-16Z');
    }else{
      g.translate(87,83+51*ease((phase-.9)/.39));
      g.globalAlpha=hold(.78,.91,1.48,1.84);
      cue('M-5 -20H5V0H14L0 16L-14 0H-5Z');
    }
    g.restore();
  }
  g.restore();
  return action;
};
