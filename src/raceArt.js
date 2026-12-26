(() => {
  'use strict';
  const g=$('raceTrack').getContext('2d'),sky=260,depth=379,lane=505;
  const tau=Math.PI*2, sides=[-1,1], names=['1P  蓝兔','2P  橘狐'];
  const team=['#126ada','#eb511b'],trim=['#1fdcff','#ffab18'];
  const project=d=>10/(10+d);
  const y=s=>sky+depth*s;
  const x=(column,s)=>720+column*lane*s;
  function fill(c,color){c.fillStyle=color;c.fill()}
  function box(c,x,y,w,h,r,color){
    c.beginPath();c.roundRect(x,y,w,h,r);fill(c,color);
  }
  function oval(c,x,y,w,h,color){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);fill(c,color);
  }
  function poly(c,color,...points){
    c.beginPath();
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();fill(c,color);
  }
  function gradient(c,y1,y2,...colors){
    const l=c.createLinearGradient(0,y1,0,y2);
    colors.forEach((color,i)=>l.addColorStop(i/(colors.length-1),color));
    return l;
  }
  function label(str,cx,cy,size,color,edge='',width=4){
    g.save();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    g.font='900 '+size+'px "Avenir Next","PingFang SC","Microsoft YaHei",sans-serif';
    if(edge){g.strokeStyle=edge;g.lineWidth=width;g.strokeText(str,cx,cy)}
    g.fillStyle=color;g.fillText(str,cx,cy);g.restore();
  }
  function stripe(a,b,far,near,color){
    poly(g,color,x(a,far),y(far),x(b,far),y(far),x(b,near),y(near),x(a,near),y(near));
  }
  // A repeatable rubber track texture rendered only once.
  const tracks=[];
  function makeTrack(solo){
    const track=document.createElement('canvas');
    track.width=1440;track.height=810;
    const edge=solo ? .5 : 1;
    const t=.12,b=1.46;
    const surface=gradient(g,y(t),810,'#ff9979','#ed5847','#dd4240','#be343a');
    stripe(-1.6,1.6,t,b,'#4c8a49');
    stripe(-1.55,1.55,t,b,surface);
    for(const side of sides){
      stripe(side*edge,side*1.55,t,b,solo?'#97033149':'#97033130');
      stripe(1.51*side,side*1.56,t,b,'#ffeae4');
      stripe((edge-.015)*side,(edge+.014)*side,t,b,'#fff9ed');
    }
    if(!solo)stripe(-.015,.015,t,b,'#fffbed');
    let seed=1631;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    g.save();
    for(let i=0;i<67000;i++){
      const size=random()*1.3+.14,py=y(size);
      g.fillStyle=i%2?'#65182b20':'#fffad827';
      g.fillRect(x((random()-.5)*3.08,size),py,2.3*size,1.05*size);
    }
    g.restore();
    track.getContext('2d').drawImage(g.canvas,0,0);
    g.clearRect(0,0,1440,810);
    return track;
  }
  function star(c,cx,cy,r,angle=0){
    c.save();c.translate(cx,cy);c.rotate(angle);c.scale(r/35,r/35);
    c.lineJoin='round';c.beginPath();
    for(let i=0;i<10;i++){
      const a=i*tau/10,s=i%2?19:34;
      c.lineTo(s*Math.sin(a),-s*Math.cos(a));
    }
    c.closePath();c.lineWidth=9;c.strokeStyle='#db6911';c.stroke();
    c.lineWidth=5;c.strokeStyle='#fff9b9';c.stroke();
    fill(c,gradient(c,-32,29,'#ffffab','#ffd82c','#ff9f00'));
    poly(c,'#fff8aa',0,-32,0,0,-11,-15,-27,-10,-11,-16);
    poly(c,'#ffa80b',0,0,29,-10,16,5,19,25);
    poly(c,'#fff570',0,0,0,17,-18,24);
    oval(c,-5,-10,4,5,'white');c.restore();
  }
  function glint(cx,cy,r){
    poly(g,'#fffeed',cx,cy-r,cx+r*.24,cy-r*.2,cx+r*.78,cy,cx+r*.23,cy+r*.2,
      cx,cy+r,cx-r*.23,cy+r*.2,cx-r*.78,cy,cx-r*.23,cy-r*.2);
  }
  const paths=new Map();
  function shape(c,d,color,outline,width=3){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    const p=paths.get(d);
    if(color){c.fillStyle=color;c.fill(p)}
    if(outline){c.lineWidth=width;c.strokeStyle=outline;c.stroke(p)}
  }
  function pickup(c,kind,cx,cy,r,angle=0){
    if(kind==='star')return star(c,cx,cy,r,angle);
    c.save();c.translate(cx,cy);c.rotate(angle);c.scale(r/40,r/40);
    c.lineJoin=c.lineCap='round';
    if(kind==='gem'){
      const gem='M-37 -10L-20 -31H20L37 -10L0 34Z';
      shape(c,gem,gradient(c,-31,34,'#bffffd','#01e6c7','#0082df'),'#005889',7);
      poly(c,'#05accd',-37,-10,-20,-31,-12,-10);
      poly(c,'#03d5bc',-12,-10,0,-31,12,-10);
      poly(c,'#0098d2',12,-10,20,-31,37,-10);
      poly(c,'#30ffe0',-12,-10,12,-10,0,34);
      poly(c,'#007ec8',12,-10,37,-10,0,34);
      shape(c,gem,null,'#e0ffff');
      shape(c,'M-36 -10H36M-20 -31L-12 -10L0 32L12 -10L20 -31M-12 -10L0 -30L12 -10',null,'#fff9',2);
      oval(c,-13,-12,5,5,'white');
    }else{
      oval(c,0,-5,38,12,'#fff6a4');
      oval(c,0,-5,35,10,'#bd4c08');
      oval(c,0,-7,24,21,'#c86207');
      oval(c,0,-6,21,19,gradient(c,-25,11,'#fff9ad','#ffca04','#d94d01'));
      shape(c,'M-13 -13Q-9 -20 -2 -20',null,'#fff',4);
      const bowl='M-38 -9Q0 8 38 -9Q33 17 19 25Q0 31 -19 25Q-33 17 -38 -9Z';
      shape(c,bowl,gradient(c,-10,27,'#fffeab','#ffcc02','#ff8600'),'#b34108',4);
      shape(c,'M-34 -6Q0 9 34 -6M-28 3L-23 11',null,'#ffffce',4);
      shape(c,'M0 3L12 13L0 23L-12 13Z','#e33b15','#fff3a5',2);
      box(c,-3,10,6,6,1,'#ffe85d');
    }
    c.restore();
  }
  // All variants share the same clearance and directional sign.
  function hurdle(c,kind,cx,cy,s,variant=0){
    const up=kind==='jump',h=up?77:183;
    c.save();c.translate(cx,cy);c.scale(s,s);
    const dark=up?'#114091':'#4e2499',lit=up?'#20baff':'#bb72ff',base=up?'#146be1':'#793fcd';
    oval(c,8,1,202,11,'#47122f42');
    for(const side of sides){
      const px=152*side;
      box(c,px-28,-16,56,22,7,dark);box(c,px-27,-19,54,13,6,lit);
      box(c,px-14,-h,28,h-5,5,dark);box(c,px-11,-h,17,h-10,4,base);
      box(c,px-10,-h,6,h-16,3,lit);
      box(c,px-14,-h+30,28,13,1,'#f6fcff');
    }
    c.translate(0,-h+11);
    if(up&&variant===1){
      poly(c,dark,-188,60,-153,-18,153,-18,188,60);
      poly(c,gradient(c,-12,56,lit,base),-181,55,-149,-13,149,-13,181,55);
      for(const side of sides){
        const u=131*side;
        box(c,u-15,-38,30,26,12,dark);
        box(c,u-11,-35,22,19,9,gradient(c,-36,-16,'#ffff9d','#ff6c00'));
        c.save();c.scale(side,1);
        for(const k of [61,109])poly(c,'#ffdd28',k,-5,k+22,-5,k+43,44,k+21,44);
        c.restore();
      }
    }else if(up&&variant===2){
      for(const u of [-116,0,116]){
        box(c,u-58,-25,116,89,7,dark);
        box(c,u-53,-20,106,79,5,gradient(c,-20,58,lit,base));
        box(c,u-43,-11,86,60,4,dark);
        c.save();c.translate(u,0);
        shape(c,'M-42 -10L42 48M42 -10L-42 48',null,lit,10);c.restore();
        for(const a of sides)for(const b of sides)oval(c,u+47*a,20+34*b,3,3,'white');
      }
    }else if(!up&&variant===1){
      box(c,-189,-23,378,46,22,dark);
      box(c,-182,-19,364,38,18,gradient(c,-19,19,base,'#ffb9fc',lit,base,dark));
      for(const side of sides){
        for(const k of [83,115,147]){
          box(c,k*side-6,-21,12,42,5,gradient(c,-21,21,'#cbd7ff','white','#8473e7'));
        }
        oval(c,176*side,0,11,18,dark);oval(c,176*side,0,6,12,lit);
      }
    }else if(!up&&variant===2){
      box(c,-164,-28,328,12,6,dark);
      for(const side of sides){
        oval(c,152*side,-25,14,14,gradient(c,-38,-11,'#fffc9b','#ff8423'));
        for(let j=0;j<3;j++){
          const u=side*(28+j*42);
          poly(c,dark,u-21,-18,u+21,-18,u,29);
          poly(c,j===1?'#fff':lit,u-18,-17,u+18,-17,u,23);
          poly(c,base,u-10,-11,u+10,-11,u,10);
        }
      }
    }else{
      box(c,-186,-21,372,52,11,dark);
      box(c,-182,-19,364,44,8,gradient(c,-19,25,'#fff','#fff','#c1d6ff'));
      for(let k=-3;k<=3;k++){
        const u=k*48;
        poly(c,gradient(c,-19,25,lit,base,dark),u,-19,u+26,-19,u+6,25,u-20,25);
      }
      box(c,-175,-18,350,5,2,'#ffffffac');
    }
    const dir=up?1:-1;
    c.scale(1,dir);
    box(c,-54,-41,108,82,18,'#fff');box(c,-48,-35,96,70,14,base);
    poly(c,'white',-31,1,0,-28,31,1,12,1,12,24,-12,24,-12,1);
    c.restore();
  }
  function guide(){
    $('raceGuide').querySelectorAll('canvas').forEach((canvas,i)=>{
      const c=canvas.getContext('2d');
      hurdle(c,i?'slide':'jump',150,173,.68);
    });
  }
  function cone(cx,cy,s){
    g.save();g.translate(cx,cy);g.scale(s,s);
    oval(g,9,4,44,8,'#39213558');
    box(g,-36,-12,72,18,5,'#bc4525');box(g,-35,-17,70,14,4,'#ff9f26');
    poly(g,'#ff681e',-26,-11,-7,-84,7,-84,26,-11);
    poly(g,'#fff',-20,-34,-16,-49,16,-49,20,-34);
    poly(g,'#ffc04b',-19,-14,-6,-81,-2,-81,-11,-14);g.restore();
  }
  function line(i,d,finish,column){
    if(d>58||d< -3.4)return;
    const a=project(d+.75),b=project(d);
    const start=column?0:-.5,span=column?2*column:1;
    stripe(start,start+span,a,b,'white');
    if(finish){
      for(let k=0;k<18;k++){
        const mid=(a+b)/2;
        stripe(start+span*k/18,start+span*(k+1)/18,k%2?a:mid,k%2?mid:b,'#18234c');
      }
    }else{
      const s=project(d-.9);
      g.save();g.translate(x(column,s),y(s));g.transform(s,0,column*.88*s,.65*s,0,0);
      label(i+1,0,0,124,'#fff9dfeb');g.restore();
    }
  }
  function field(scroll,solo){
    const track=tracks[+solo]??=makeTrack(solo);
    g.drawImage(track,0,0);
    const edge=solo ? .5 : 1;
    for(let d=80-scroll%8;d>=-3;d-=8){
      const s=project(d),t=project(d+1.2);
      for(const side of sides){
        stripe(side*(edge+.05),side*(edge+.18),t,s,'#fff9e9bc');
        stripe(side*(edge+.20),side*(edge+.28),t,s,'#fff9e988');
        cone(x(side*1.69,s),y(s),s);
      }
    }
  }
  function title(solo){
    g.save();g.translate(720,127);g.transform(1,-.04,-.14,1,0,0);
    for(const side of sides){
      g.save();g.scale(side,1);
      for(let i=0;i<3;i++)poly(g,['#fff','#ffdd45','#fff'][i],207,-30+25*i,330-i*20,-30+25*i,278-i*20,-16+25*i,207,-16+25*i);
      g.restore();
    }
    for(const [s,cx,color] of [[solo?'单人':'双人',-111,['#fff','#80f6ff','#2ec2ff']],['跑酷',111,['#fffca0','#ffd82b','#ff861a']]]){
      label(s,cx,9,108,'#133e97','#133e97',30);
      label(s,cx,0,108,'white','white',25);
      label(s,cx,0,108,gradient(g,-54,49,...color),'#143e8e',10);
    }
    star(g,-284,53,26,-.3);star(g,284,-52,24,.3);g.restore();
  }
  function trophy(cx,cy,t){
    g.save();g.translate(cx,cy);g.lineCap=g.lineJoin='round';
    const rim='#b85008',navy='#122e70';
    const gold=g.createLinearGradient(-100,0,100,0);
    ['#f88705','#ffec63','#fffbb6','#ffc60f','#f88d05','#ffe063'].forEach((color,i)=>gold.addColorStop(i/5,color));
    for(const side of sides){
      g.save();g.scale(side,1);
      const handle='M81 -267Q162 -298 123 -222Q108 -192 59 -178';
      shape(g,handle,null,rim,29);shape(g,handle,null,'#ffbb0d',20);
      shape(g,'M88 -272Q160 -296 119 -227',null,'#ffffbc',6);
      g.restore();
    }
    shape(g,'M-21 -155Q-6 -99 -61 -94L-61 -70H61V-94Q6 -99 21 -155Z',gold,rim,5);
    box(g,-34,-143,68,21,10,rim);box(g,-31,-140,62,14,7,gold);
    shape(g,'M-98 -294Q-94 -144 0 -144Q94 -144 98 -294Z',gold,rim,6);
    shape(g,'M-76 -274Q-73 -215 -51 -199',null,'#fffde4',10);
    box(g,-107,-308,214,32,15,rim);box(g,-104,-305,208,25,12,gold);
    box(g,-93,-301,135,6,3,'#ffffd3');
    oval(g,0,-223,50,50,'#ffef82');oval(g,0,-225,49,49,rim);
    oval(g,0,-225,44,44,gradient(g,-269,-182,'#fe6c0a','#ffae04'));
    star(g,0,-226,35);
    box(g,-84,-91,168,28,13,rim);box(g,-81,-89,162,21,11,gold);
    box(g,-104,-74,208,75,20,navy);
    box(g,-99,-70,198,59,15,gradient(g,-70,-12,'#2476da','#133a8c'));
    label('个人最佳',0,-38,32,'#fff4ae');
    glint(-92,-301,18+5*Math.sin(t*3));glint(65,-177,15+4*Math.cos(t*3));
    g.restore();
  }
  function lineup(t,state,solo,best){
    field(0,solo);
    if(state==='ready')title(solo);
    const time=best==null?'暂无记录':(Math.round(best*100)/100).toFixed(2)+' 秒';
    for(const i of [0,1]){
      const side=sides[i],cx=720+side*(solo?482:455),cy=622;
      oval(g,cx,cy,151,26,'#70234144');oval(g,cx,cy,119,15,'#66072e48');
      const record=solo&&i===1;
      if(record)trophy(cx,cy,t);
      else drawRacer(g,i,cx,cy,332,t*2.5+i*2,{front:true});
      box(g,cx-120,654,240,68,31,'#50123455');box(g,cx-120,648,240,68,31,'white');
      box(g,cx-115,653,230,58,28,gradient(g,653,711,trim[i],team[i]));
      label(record?time:names[i],cx,684,34,'white');
      const starY=record?275:342;
      star(g,cx+side*158,starY+Math.sin(t*2)*8,33,side*.27);
      glint(cx+side*173,starY-40,11);glint(cx-side*123,record?307:385,13);
    }
  }
  function laneItems(game,p,i,z,column){
    const offset=z-p.distance;
    line(i,offset+.2,false,column);
    line(i,game.length+offset,true,column);
    for(let n=game.course.length-1;n>=p.next;n--){
      const item=game.course[n],d=item.at+offset;
      if(d>49)continue;
      const s=project(d),px=x(column,s),py=y(s);
      if(item.kind==='jump'||item.kind==='slide'){
        hurdle(g,item.kind,px,py,s,item.variant);
      }else{
        const t=game.time*4+item.at,r=item.kind==='ingot'?56:item.kind==='gem'?41:36;
        // The item stays on the lane centre. As it reaches the runner,
        // draw it sweeping into the near hand instead of behind the ears.
        const near=Math.max(0,1-(item.at-p.distance)/6);
        const arc=near*.72+Math.sin(near*Math.PI)*.64;
        const sx=px+(column?-column*82:124)*arc;
        const sy=py-(r*2-14+4*Math.sin(t))*s;
        oval(g,px,py,(r-5)*s,7*s,'#77143255');
        pickup(g,item.kind,sx,sy,r*s,.15*Math.sin(t));
        glint(sx+.72*r*s,sy-.67*r*s,(9+5*Math.cos(2*t))*s);
      }
    }
  }
  function racer(game,p,i,z,t,column){
    const s=column?project(z):1,cx=x(column,s),cy=y(project(z)),h=game.height(p);
    const duck=p.duck&&!h?Math.min(1,p.duck*10,Math.max(0,(game.time-p.slideAt)*16)):0;
    const hit=Math.min(1,Math.max(0,(p.slow-.42)*4));
    const done=p.finish!==null;
    const jump=Math.min(1,h*3),py=cy-h*138*s;
    oval(g,cx+9*s,cy,92*s*(1-h*.4),17*s,'#55082943');
    oval(g,cx,cy,66*s*(1-h*.4),11*s,'#55082954');
    if(!reduced&&!done&&!hit){
      for(let k=0;k<9;k++){
        const a=(p.distance/3+.17*k)%1,sign=k%2?-1:1;
        const u=cx+sign*(40+70*a)*s,v=cy+(65*a-16)*s;
        if(p.boost)poly(g,'#ffef80',u,v,u+10*sign,v,u+20*sign,v+57*(1-a));
        else if(!h)oval(g,u,v,12*s*(1-a),7*s*(1-a),'#fff2e393');
      }
    }
    drawRacer(g,i,cx,py,194*s,done?t*2:p.distance*1.54+i*2.8,{jump,duck,hit,front:done});
    if(done)label('已冲线',cx,cy-230*s,30,'white',team[i],9);
    return {cx,cy,s};
  }
  const fx=[];
  function effect(e,now){
    if(e.points||e.kind==='hit')fx.push({...e,at:now});
  }
  function burst(game,anchors){
    for(let k=fx.length-1;k>=0;k--){
      const f=fx[k],age=(game.time-f.at)/.7;
      if(age>=1){fx.splice(k,1);continue}
      const {cx,cy,s}=anchors[f.i],side=sides[f.i];
      const hit=f.kind==='hit',small=f.kind==='star'||f.kind==='gem'||f.kind==='ingot';
      g.save();g.globalAlpha=Math.min(1,(1-age)*3);
      const u=cx+side*(130+age*50)*s,v=cy-(120+age*100)*s;
      if(small)pickup(g,f.kind,u+side*65,v,24);
      label(hit?'减速':'+'+f.points,u,v,small?32:44,hit?'#fff':'#ffec5c',hit?'#be2241':'#773217',7);
      if(!reduced)for(let n=0;n<8;n++){
        const a=tau*n/8+age,dist=s*(58+104*age);
        glint(cx+dist*Math.cos(a),cy-63*s+dist*Math.sin(a),12*(1-age));
      }
      g.restore();
    }
  }
  function render(game,state,t,solo=false,best=null){
    g.clearRect(0,0,1440,810);
    if(!game||state==='over')lineup(reduced?0:t,state,solo,best);
    else courseView(game,t,solo);
    if(state==='over'&&!reduced)for(let n=0;n<80;n++){
      g.save();g.translate((137*n+45*Math.sin(t+n))%1450,(n*73+t*(96+n%7*10))%850-20);
      g.rotate(n+t*3);box(g,-5,-9,10,18,2,['#ffcd0b','#5cdbff','#ff7166','#fff'][n%4]);g.restore();
    }
    if(game&&!['playing','count','over'].includes(state)){
      g.fillStyle='#05244f4a';g.fillRect(0,0,1440,810);
    }
  }
  function courseView(game,t,solo){
    const [a,b]=game.players;
    // Pull the solo runner down to expose the objects on the centre line.
    if(solo){
      field(a.distance,true);
      const z=-1.7;
      laneItems(game,a,0,z,0);
      burst(game,[racer(game,a,0,z,t,0)]);
      return;
    }
    // Compress a large lead so both runners stay visible on the same track.
    // Objects use their own lane's exact distance to the runner.
    field((a.distance+b.distance)*.5,false);
    const z=game.players.map((p,i)=>Math.max(0,3.5*Math.tanh((p.distance-game.players[1-i].distance)/10)));
    game.players.forEach((p,i)=>laneItems(game,p,i,z[i],sides[i]*.5));
    const anchors=game.players.map((p,i)=>racer(game,p,i,z[i],t,sides[i]*.5));
    burst(game,anchors);
  }
  window.RaceArt={render,guide,effect,pickup,reset(){fx.length=0}};
})();
