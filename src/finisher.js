// Ultimate effects use screen-space sockets. Local +X always points towards the enemy.
const Finisher = (() => {
  'use strict';
  const hit=.46, end=1.36, mix=(a,b,t)=>a+(b-a)*t;
  const cubic=t=>1-(1-clamp(t))**3;
  const fade=(t,begin,finish)=>clamp((finish-t)/(finish-begin));
  const blue='#2bdfff', red='#ff4c1f', violet='#b174ff';
  function at(x,y,angle,alpha,draw) {
    if(alpha<=0)return;
    c.save();c.translate(x,y);if(angle)c.rotate(angle);c.globalAlpha*=alpha;draw();c.restore();
  }
  function strokePath(col,w) {
    c.lineWidth=w;c.strokeStyle=col;c.stroke();
  }
  // Soft halos stay on the source-over pass. Only the narrow highlights add light.
  function star(x,y,col,r,angle=0) {
    if(r<.1)return;
    glow(x,y,1.55*r,1.55*r,col+'97');
    at(x,y,angle,1,()=>{
      c.globalCompositeOperation='lighter';
      glow(0,0,r*2.8,r*.105,col+'b8');
      poly([-r*1.48,0,-r*.09,-r*.068,0,-r*.86,r*.08,-r*.07,r*1.48,0,r*.09,r*.062,0,r*.86,-r*.07,r*.07],'#fffde6');
      glow(0,0,r*.38,r*.38,'#e8fcff');
    });
  }
  function title(name,col,t,alarm) {
    const q=reduced?1:cubic(t/.17), alpha=clamp(t/.075)*fade(t,.75,1.06);
    at(720,alarm?174:117,0,alpha,()=>{
      c.scale(.77,.77);
      const span=(name.length*26+48)*q;
      c.scale(.88+.12*q,.86+.14*q);
      rect(-span-92,-37,2*span+184,78,makeGradient(-span-92,0,span+92,0,
        ['#00082200','#031326e8','#020c1cf5','#031326e8','#00082200']));
      for(const s of [-1,1]){
        c.save();c.scale(s,1);
        line(0,35,span+98,35,makeGradient(0,0,span+98,0,[col,col,col+'00']),2);
        line(0,-33,span+70,-33,makeGradient(0,0,span+70,0,[col+'21',col+'88',col+'00']),1.6);
        for(let i=0;i<3;i++){
          const x=span-14+i*15;
          poly([x,-10,x+25,-10,x+13,10,x-12,10],i?col+'74':col);
        }
        c.restore();
      }
      label(name,0,1,45,makeGradient(0,-21,0,26,['#ffffff','#ffffff',col]),'center',true,5);
      if(!reduced)star(-span+2*span*clamp((t-.11)/.57),35,col,15*Math.sin(Math.PI*clamp((t-.11)/.57)));
    });
  }
  function shards(x,y,t,col,count,rad,flat=1) {
    if(t<0||t>=1||reduced)return;
    at(x,y,0,(1-t)**1.42,()=>{
      for(let i=0;i<count;i++){
        const theta=i*2.39996, speed=.24+.8*noise(i+69);
        const r=rad*speed*(.06+1-(1-t)**2);
        const dx=Math.cos(theta),dy=flat*Math.sin(theta);
        const u=r*dx,v=r*dy+75*t*t,tail=(9+32*noise(i+35))*(1-t);
        const w=1.2+noise(i+17)*2.1;
        poly([u,v,u-dx*tail-dy*w,v-dy*tail+dx*w,u-dx*tail*1.9,v-dy*tail*1.9,u-dx*tail+dy*w,v-dy*tail-dx*w],
          i%3?col:'#fff3c2');
      }
    });
  }
  function front(x,y,angle,r,ratio,col,alpha) {
    if(alpha<=0||r<=0)return;
    at(x,y,angle,alpha,()=>{
      ring(0,0,r*ratio,r,col+'48',8);
      ring(0,0,r*ratio,r,col,2.4);
      ring(0,0,r*ratio,r,'#e4ffff',2.3,-1.25,1.14);
    });
  }
  function lineOfFire(x,y,u,v,w,col,hot) {
    const length=Math.hypot(u-x,v-y);
    if(length<1||w<=.25)return;
    at(x,y,Math.atan2(v-y,u-x),1,()=>{
      rect(0,-w,length,2*w,makeGradient(0,-w,0,w,[col+'00',col+'89',hot,col+'89',col+'00']));
      poly([0,-w*.37,length*.29,-w*.22,length,-w*.45,length,w*.45,length*.29,w*.22,0,w*.37],
        makeGradient(0,-.4*w,0,.4*w,[col,hot,'#ffffff',hot,col]));
      line(0,0,length,0,'#fcffff',Math.max(1,w*.15));
    });
  }
  function concentric(x,y,r,t) {
    at(x,y,0,1,()=>{
      c.scale(.45,1);
      ring(0,0,r,r,'#29baff66',7);
      ring(0,0,r*.83,r*.83,'#c9fcff',1.8);
      for(let i=0;i<6;i++){
        const a=t*3.4+i*TAU/6;
        ring(0,0,r,r,blue,4,a,a+.83);
        ring(0,0,r*.68,r*.68,'#ffc76a',3,-a,-a+.48);
      }
    });
  }
  // The shoulder emitters fire two converging, bowed beams outside the helmet.
  function shoulder(p,x,y,high,q,t) {
    if(!p)return;
    const knotX=high?p.x+27:p.x+197;
    const knotY=high?64:p.y-46;
    const farY=high?147:y-149;
    const point=u=>{
      const v=1-u;
      return [p.x*v*v*v+3*knotX*v*v*u+3*(x-122)*v*u*u+x*u*u*u,
        p.y*v*v*v+3*knotY*v*v*u+3*farY*v*u*u+y*u*u*u];
    };
    star(p.x,p.y,blue,15+12*clamp(t/.4));
    if(q<=0)return;
    c.beginPath();c.moveTo(p.x,p.y);
    for(let i=1;i<=29;i++)c.lineTo(...point(q*i/29));
    strokePath('#126efc4d',32);strokePath('#02a8ec',11);strokePath('#99feff',6);strokePath('#f6ffff',2);
    const pulse=point(q*((t*2.9+(high?.38:0))%1));
    star(...pulse,blue,18);
  }
  function cannon({gun:g,target:e,aux},t) {
    const charge=clamp(t/.4),travel=clamp((t-.35)/.11);
    const out=fade(t,.88,1.16);
    const angle=Math.atan2(e.y-g.y,e.x-g.x),range=Math.hypot(e.x-g.x,e.y-g.y);
    at(0,0,0,out,()=>{
      shoulder(aux[0],e.x,e.y,true,clamp((t-.26)/.20),t);
      shoulder(aux[1],e.x,e.y,false,clamp((t-.31)/.15),t);
      concentric(g.x+14,g.y,118-charge*55,t);
      if(!travel)return;
      at(g.x,g.y,angle,1,()=>{
        const l=range*travel,w=(69+4*Math.cos(28*t))*out;
        lineOfFire(0,0,l,0,w,blue,'#a9faff');
        for(const s of [-1,1]){
          c.beginPath();
          for(let i=0;i<=38;i++){
            const x=l*i/38;
            const y=s*(.53+.12*Math.cos(x*.033-t*13))*w;
            if(i)c.lineTo(x,y);else c.moveTo(x,y);
          }
          strokePath('#1aa1ff66',7);strokePath('#acffff',1.8);
        }
        for(let j=0;j<4;j++){
          const u=((t-.35)*1.7+j*.25)%1;
          if(u<=travel)front(range*u,0,0,48+39*u,.32,blue,1-u*.67);
        }
        for(let j=0;j<21;j++){
          const x=l*((t*1.7+noise(j))%1),y=(j%2?-1:1)*(48+noise(j+23)*48);
          line(Math.max(0,x-28-64*noise(j+8)),y,x,y,j%3?'#2adeffaf':'#ffffffaa',1+noise(j+71)*2);
        }
      });
    });
    star(g.x,g.y,blue,(26+charge*47)*out);
    if(t>hit) {
      const d=t-hit;
      for(let i=0;i<3;i++) {
        const p=(d-i*.157)/.56;
        if(p>0&&p<1)front(e.x+42*p,e.y,angle,54+193*cubic(p),.53,blue,(1-p)**1.45);
      }
      star(e.x,e.y,blue,92*fade(d,.19,.72),angle);
      shards(e.x,e.y,d/.84,blue,47,328);
    }
  }

  // Precisely tapered plasma cutting edge. Repeated passes leave an ember-red trail.
  function cut(x,y,a,r,w,progress,alpha,golden=false) {
    if(progress<=0||alpha<=0)return;
    at(x,y,a,alpha,()=>{
      c.beginPath();c.rect(-r-8,-w*4,progress*(2*r+16),8*w);c.clip();
      glow(0,0,r,w*2.9,golden?'#ffcf4885':'#ff381885');
      for(const [thick,col] of [[1.23,golden?'#ec981bb0':'#cd1807b0'],[.71,golden?'#ffd957':'#ff5713'],[.41,golden?'#fff1b2':'#ffb937'],[.17,'#fffdf4']]){
        const k=w*thick;
        poly([-r,0,-r*.17,-k*.65,r,0,r*.08,k*.65],col);
      }
      const z=-r+2*r*progress;
      if(progress<1) star(z,0,'#ffb629',32);
      for(let i=0;i<10;i++){
        const u=(noise(i)-.5)*r*1.63,v=(i%2?-1:1)*(w*.65+13*noise(i+1));
        line(u,v,u+12+noise(i+23)*62,v,i%3?'#ff9132':'#ffeaac',1.75);
      }
    });
  }
  function crescent(x,y,r,a,alpha) {
    at(x,y,a,alpha,()=>{
      for(const [k,col] of [[.54,'#e52109bb'],[.32,'#ff6517'],[.16,'#ffe680'],[.064,'#fffdf6']]){
        c.beginPath();c.moveTo(-r*.75,-r);
        c.bezierCurveTo(r*.6,-r*.41,r*.6,r*.41,-r*.75,r);
        c.bezierCurveTo((.6-k)*r,.41*r,(.6-k)*r,-.41*r,-.75*r,-r);
        c.fillStyle=col;c.fill();
      }
    });
  }
  function swords({gun:g,target:e},t) {
    const n=clamp(t/.37);
    star(g.x,g.y,red,(24+37*n)*fade(t,.38,.65),-.78);
    if(t<.37) {
      at(g.x,g.y,-1.1+n*.8,1-n*.5,()=>{
        for(let i=0;i<3;i++)ring(0,0,67+i*16,67+i*16,i===1?'#ffda6c':red,4,-2.3+n*4+i*.51,-.34+n*4+i*.51);
      });
    }
    if(!Rigs.active)for(let j=0;j<3;j++){
      const p=(t-.15-.073*j)/.42;
      if(p<=0||p>=1)continue;
      const u=clamp(p*1.29);
      const x=mix(g.x,e.x,u),y=mix(g.y,e.y,u)+(j===1?-1:1)*Math.sin(PI*u)*51;
      for(let k=2;k>=0;k--)crescent(x-48*k,y,156+42*u,(j-1)*.41,(1-.31*k)*fade(p,.65,1));
      for(let k=0;k<7;k++){
        const h=(noise(12*j+k)-.5)*184;
        line(Math.max(g.x,x-176),y+h,x-27,y+h,red+'80',2);
      }
    }
    for(let i=0;i<4;i++){
      const q=t-[.365,.495,.65,.762][i];
      if(q<0)continue;
      const main=i<2,angle=[.792,-.792,.22,-.25][i];
      const r=main?327:259;
      cut(e.x,e.y,angle,r,main?42:18,clamp(q/.19),fade(q,main?.24:.08,main?.73:.4));
      if(q>=.095)shards(e.x,e.y,(q-.095)/.48,i%2?'#ffbc29':red,21,278);
    }
    if(t>=hit){
      const p=(t-hit)/.88;
      star(e.x,e.y,'#ff8e22',77*fade(p,.43,.91),.79);
      front(e.x,e.y,.18,52+cubic(p)*215,.89,'#ff5b20',(1-p)**2);
    }
  }
  function seal(x,y,r,flatten,t,alpha) {
    at(x,y,0,alpha,()=>{
      c.scale(1,flatten);
      glow(0,0,r*1.16,r*1.16,'#6416ff86');
      ring(0,0,r,r,'#924cffbb',10);
      ring(0,0,r,r,'#dbcaff',2);
      ring(0,0,r*.81,r*.81,'#b790ff',3);
      ring(0,0,r*.63,r*.63,'#86ebff',2.5);
      c.rotate(t*.74);
      for(let j=0;j<9;j++){
        c.rotate(TAU/9);
        ring(0,0,r*.91,r*.91,j%3?'#cf88ff':'#74f7ff',5,.08,.52);
        const v=r*.78;
        line(v,0,v*Math.cos(TAU/3),v*Math.sin(TAU/3),'#b19afb90',2);
        poly([v-9,0,v,-8,v+10,0,v,8],'#83ffff','#fff',1.5);
        line(r*.99,0,r*1.13,0,'#eee8ff',3);
      }
    });
  }
  // Beam routing passes above or below the suit, leaving the face clear.
  function storm({aux,gun:g,target:e,heroX},t) {
    const top=184,k=cubic(t/.379),strike=t-hit;
    const alpha=fade(t,.93,1.27);
    seal(e.x,top,190*k,.237,t,alpha);
    seal(e.x,577,232*k,.21,-t*1.2,alpha*.88);
    at(0,0,0,alpha,()=>{
      aux.forEach((p,i)=>{
        const u=clamp((t-.035*i)/.35);
        const upper=i===0;
        const py=upper?147:558,endY=upper?top:577;
        const eX=e.x-(upper?128:144);
        const wayX=Math.min(heroX-38,p.x+51);
        c.beginPath();c.moveTo(p.x,p.y);
        c.bezierCurveTo(wayX,py,heroX+45,py,heroX+147,py+10);
        c.quadraticCurveTo(heroX+372,py+77,eX,endY);
        c.setLineDash([1010*u,1600]);strokePath('#7327ff56',16);strokePath('#aa67fbcb',3);
        if(u>.97){
          c.setLineDash([5,9,38,14]);c.lineDashOffset=-t*440;
          strokePath('#debaff',4.4);
          c.setLineDash([22,176]);c.lineDashOffset=-t*510;
          strokePath('#4ab5ffc4',9);strokePath('#efffff',4);
        }
        c.setLineDash([]);c.lineDashOffset=0;
        star(p.x,p.y,violet,21+14*k);
        if(u>.97) {
          star(eX,endY,'#87ecff',26);
          at(p.x,p.y,t*3,1,()=>{
            for(let j=0;j<4;j++) {
              c.rotate(PI/2);
              poly([34,0,22,-6,26,0,22,6],'#d3eeff');
              ring(0,0,28,28,violet,1.6,.22,1.35);
            }
          });
        }
      });
      star(g.x,g.y,violet,14+25*k);
      const ramp=clamp((t-.34)/.12);
      if(ramp)lightning(g.x,g.y,mix(g.x,e.x,ramp),mix(g.y,e.y,ramp),violet,t,27,3);
      if(t>.28) {
        const bottom=mix(top,e.y,clamp((t-.28)/.18));
        lightning(e.x,top,e.x,bottom,'#8032ff',t,48,7);
      }
    });
    for(let i=0;i<3;i++){
      const n=(strike-.17*i)/.49;if(n<0||n>=1)continue;
      const offset=[0,-104,93][i];
      at(0,0,0,fade(n,.22,1),()=>{
        const sx=e.x+offset,sy=top+4;
        glow(sx,372,84,206,'#722cff6a');
        lightning(sx,sy,e.x+offset*.52,577,i===1?'#46c7ff':'#903bff',t+i,62,6);
        lightning(sx,sy,e.x,e.y,'#ba85ff',t+i+.2,47,3);
        star(sx,sy,'#7cbbff',34);
        star(e.x+offset*.52,571,violet,50);
        shards(e.x+offset*.52,568,n,violet,16,209,.42);
      });
    }
    if(strike>=0){
      const q=strike/.89;
      star(e.x,e.y,violet,69*fade(q,.19,.83));
      front(e.x,e.y,0,72+164*cubic(q),1.02,violet,(1-q)**2);
    }
  }
  const jade='#56ffc1', sun='#ffda63', aqua='#22ffe3';
  // Stabilizer field, then a propagating fault line and beveled piles of jade.
  function rampart({gun:g,target:e,aux},t){
    const open=cubic(t/.31)*fade(t,.79,1.11);
    at(g.x+22,g.y,0,open,()=>{
      c.scale(.47*open,open);
      const hex=(x,y,r,fill,stroke,w)=>{
        const v=[];
        for(let j=0;j<6;j++)v.push(x+r*Math.cos(j*PI/3),y+r*Math.sin(j*PI/3));
        poly(v,fill,stroke,w);
      };
      glow(0,0,197,192,'#2bff9462');
      for(let j=0;j<6;j++)hex(85*Math.cos(j*PI/3+PI/6),85*Math.sin(j*PI/3+PI/6),47,'#0a5b515a',jade,3);
      hex(0,0,48,'#196c53c4','#faf0a6',6);hex(0,0,148,null,jade,6);hex(0,0,158,null,'#f9d982',2);
      poly([-25,-15,0,-32,25,-15,0,29],'#fff2b3');
    });
    for(const p of aux)star(p.x,p.y,jade,22*open);
    star(g.x,g.y,jade,37*open);
    const r=clamp((t-.13)/.33);
    if(r<=0)return;
    const start=g.x+18,dx=e.x-start,tip=start+dx*r;
    at(0,0,0,fade(t,.81,1.21),()=>{
      lineOfFire(start,g.y,start,mix(g.y,574,clamp(r*4)),14,jade,'#bdffda');
      c.beginPath();c.moveTo(start,577);
      for(let j=1;j<=24;j++)c.lineTo(start+dx*r*j/24,576+22*(noise(j)-.5));
      strokePath('#033527',17);strokePath(jade,6);strokePath('#ffefa1',2);
      glow(tip,574,147,19,jade);
    });
    if(!Rigs.active)for(let i=0;i<10;i++){
      const n=t-(.185+i*.034);
      if(n<=0||n>.84)continue;
      const progress=cubic(n/.116)*fade(n,.41,.81);
      const x=i<=8?mix(start,e.x,i/8):e.x+74;
      const h=(58+i*16+noise(i+33)*76+(i===8?98:0))*progress;
      const w=38+12*noise(i),facet=14+noise(i+4)*26;
      if(h<2)continue;
      at(x,582,.16+.14*noise(i+72),fade(n,.39,.82),()=>{
        c.scale(1,progress);
        const height=h/progress;
        glow(0,-height*.48,w*2.5,height*.88,jade+'6b');
        poly([-w,0,-w+8,facet-height,9,-height,w,58-height,w-10,0],
          makeGradient(0,0,0,-height,['#08141e','#064038','#04aa85','#b2ffcd']),jade,1.4);
        poly([-w,0,6,53-height,9,-height,w,58-height,w-10,0],'#071932ca');
        poly([-w+8,facet-height,9,-height,6,53-height,-15,79-height],sun,'#fff4ab',1.6);
        poly([9,-height,w,58-height,5,53-height],'#bd712a');
        line(6,53-height,-14,-4,jade,2.3);
        poly([3,68-height,w-11,62-height,1,111-height],'#21ce9c');
        poly([w*.49,0,w+18,-height*.43,w+32,-height*.35,w,0],'#103836',jade,1.3);
        if(n<.41)shards(0,-31,n/.41,sun,6,112,.86);
        if(n<.3)star(0,14-height,jade,27*fade(n,.12,.30));
      });
    }
    if(t>=hit){
      const q=(t-hit)/.86;
      front(e.x,e.y,0,173*cubic(q)+4,.94,jade,fade(q,.16,.84));
      shards(e.x,e.y,q,sun,31,298);
      star(e.x,e.y,jade,57*fade(q,.19,.7));
    }
  }
  function feather(x,y,a,w,opacity){
    at(x,y,a,opacity,()=>{
      const r=w*.093;
      poly([0,0,-w*.73,-r,-w,-.2*r,-w*.76,r],makeGradient(-w,0,0,0,['#ed6b070f','#ffb82f','#ffffe8']));
      poly([0,0,-w*.63,-r*.8,-w*.83,0],'#fffed5');
      line(-w*1.4,0,0,0,sun+'b4',1.4);
    });
  }
  // A white-gold raptor collapses into a salvo of individually timed flight feathers.
  function skybreak({gun:g,target:e,aux},t){
    const k=cubic(t/.27);
    for(const p of aux)star(p.x,p.y,sun,25*k*fade(t,.48,.72));
    const u=clamp((t-.09)/.37),x=mix(g.x,e.x,u),y=mix(g.y,e.y,u)-95*Math.sin(u*PI);
    const a=Math.atan2(e.y-g.y-95*PI*Math.cos(u*PI),e.x-g.x);
    at(x,y,a,fade(t,.45,.64),()=>{
      c.scale(k,k);glow(0,0,158,157,'#ffb80d81');
      for(const s of [-1,1]){
        c.save();c.scale(1,s);
        for(let j=0;j<7;j++){
          const z=148-j*17,L=154-j*13;
          feather(28-j*8,z*.78,-.5+j*.105,L,1);
          poly([33,0,2,z,-41-j*10,z+15,-36,0],j%2?'#ffb82663':'#ffe06e94');
        }
        c.restore();
      }
      poly([72,6,39,-19,6,-21,-122,0,22,19,43,4,65,19],'#fff6ae','#ffc34c',3);
      poly([41,-12,11,-14,31,-6],'#552a01');
      star(1,0,sun,47);
    });
    for(let i=0;i<14;i++){
      const n=(t-.235-i*.033)/.32;
      if(n<0||n>=1)continue;
      const u=n*1.18,off=(i%2?1:-1)*(51+126*noise(i));
      const x0=g.x+53+noise(i+3)*172,y0=g.y+off;
      const aim=e.y+off*.24,dy=aim-y0;
      const x=mix(x0,e.x,u),y=y0+dy*u+.55*off*Math.sin(u*PI);
      feather(x,y,Math.atan2(dy+.55*off*PI*Math.cos(u*PI),e.x-x0),194,fade(n,.82,1));
      if(n>.76)star(e.x,aim,sun,23*fade(n,.81,1));
    }
    if(t>=hit){
      const q=(t-hit)/.85;
      for(const s of [-1,1])cut(e.x,e.y,.26*s,318,22,clamp(q*4.1),fade(q,.25,.76),true);
      star(e.x,e.y,sun,76*fade(q,.13,.7));shards(e.x,e.y,q,sun,35,304);
    }
  }
  function whirl(x,y,t,r,power) {
    at(x,y,-t*3.4,power,()=>{
      c.scale(r,r);
      glow(0,0,1.3,1.3,'#007fff91');
      for(let i=0;i<7;i++){
        c.rotate(TAU/7);
        c.beginPath();c.moveTo(.1,.02);
        c.bezierCurveTo(.37,.51,1.12,.18,.96,-.54);
        c.bezierCurveTo(.75,.25,.48,-.22,.1,.02);
        c.fillStyle=makeGradient(.13,0,1,0,['#00235c','#097fbb','#2dffe7','#3acbff07']);c.fill();
        ring(0,0,.84,.84,i%2?aqua:'#9efbff',.008,.17,.62);
      }
      ring(0,0,.28,.28,aqua,.018);
      ring(0,0,.23,.23,'#0a96ce',.032);
      glow(0,0,.32,.32,'#000a28');
    });
  }
  function maelstrom({gun:g,target:e,aux},t){
    const charge=cubic(t/.42),life=fade(t,.97,1.3);
    star(g.x,g.y,aqua,41*charge*life);
    for(const p of aux)star(p.x,p.y,aqua,21*charge*life);
    const reach=clamp((t-.14)/.32);
    if(reach>0){
      const dx=e.x-g.x,dy=e.y-g.y;
      for(let i=0;i<4;i++)at(g.x,g.y,0,life,()=>{
        const phase=t*8+i*PI/2;
        c.beginPath();
        for(let j=0;j<=40;j++) {
          const u=j*reach/40,x=dx*u,y=dy*u+Math.sin(7*u+phase)*65*Math.sin(u*PI);
          if(j===0)c.moveTo(x,y);else c.lineTo(x,y);
        }
        strokePath('#003879b9',13);strokePath(i%2?'#1dbafe':aqua,4);
        c.setLineDash([2,14]);c.lineDashOffset=-t*113;strokePath('#edffff',3.8);
      });
      whirl(mix(g.x,e.x,reach),mix(g.y,e.y,reach),t,41+reach*34+139*cubic((t-hit)/.38),life);
    }
    if(t>=hit){
      const q=(t-hit)/.9;
      at(e.x,e.y,0,life,()=>{
        for(let i=0;i<34;i++){
          const k=(noise(i+41)+q*.86)%1,a=i*2.4-q*3,r=262-205*k;
          const x=Math.cos(a)*r,y=Math.sin(a)*r;
          ring(x,y,2+5*k,2+5*k,'#61fcffaf',1.5);
          line(x-1,y-2-5*k,x+1,y-2-5*k,'#fff',1.8);
        }
      });
      star(e.x,e.y,aqua,57*fade(q,.02,.35));
      front(e.x,e.y,0,49+188*cubic(q),1,aqua,fade(q,.18,.68));
    }
  }
  function draw(b,d) {
    if(d<=0||d>=1.76||!b.gun||!b.target)return;
    // Retime the energy pass against the actual contacts of each weapon.
    const elapsed=d,first=finishHits[pick.mech][0][0];
    d=d<first?hit*d/first:hit+(end-hit)*(d-first)/(1.76-first);
    const kind=pick.mech, col=[blue,red,violet,jade,sun,aqua][kind], p=b.pos;
    const map=pt=>({x:p.sign<0?1440-pt.x:pt.x,y:pt.y});
    const points={gun:map(b.gun),target:map(b.target),aux:(b.aux||[]).map(map),heroX:map(b.heroScreen||p).x};
    c.save();c.globalAlpha*=clamp(d/.075)*fade(d,1.12,end);
    c.lineJoin='round';c.lineCap='round';
    c.save();
    if(p.sign<0){c.translate(1440,0);c.scale(-1,1)}
    if(reduced){
      const {gun:g,target:e}=points;
      c.globalAlpha*=.76;
      star(g.x,g.y,col,36);
      if(d>=hit) {
        if(kind===0)lineOfFire(g.x,g.y,e.x,e.y,39,col,'#9af6ff');
        if(kind===1)for(const s of [-1,1])cut(e.x,e.y,s*.79,231,29,1,.88);
        if(kind===3) {
          lineOfFire(g.x,577,e.x,577,27,jade,'#e2ffce');
          for(let i=0;i<5;i++)front(mix(g.x,e.x,i/4),517,0,78,.46,jade,.7);
        }
        if(kind===4)for(const s of [-1,0,1])feather(e.x,e.y+s*48,-s*.34,262,.94);
        if(kind===5)whirl(e.x,e.y,0,143,.9);
        if(kind===2) {
          seal(e.x,578,191,.2,0,.8);
          lightning(e.x,172,e.x,568,violet,0,47,5);
        }
      }
    }else {
      if(kind===0)cannon(points,d);
      else if(kind===1)swords(points,d);
      else if(kind===2)storm(points,d);
      else if(kind===3)rampart(points,d);
      else if(kind===4)skybreak(points,d);
      else maelstrom(points,d);
    }
    c.restore();
    if(!b.demo)title(b.hero.ult,col,elapsed,b.attack&&!b.attack.fired);
    c.restore();
  }
  return {draw};
})();
