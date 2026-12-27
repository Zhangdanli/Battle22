'use strict';
const screenCanvas=document.getElementById('game'), c=screenCanvas.getContext('2d');
let viewHeight=810;
const PI=Math.PI,TAU=2*PI;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const noise=n=>{const v=Math.sin(n*43.72+1.123)*32910.5;return v-Math.floor(v)};
const makeGradient=(x,y,x1,y1,cols)=>{
  const g=c.createLinearGradient(x,y,x1,y1);
  cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g;
};
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function poly(v,col,stroke,width=1){
  c.beginPath();for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.closePath();
  if(col){c.fillStyle=col;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function label(str,x,y,size,color='#fff',align='center',skew=false,border=0){
  c.save();c.translate(x,y);if(skew)c.transform(1,0,-.12,1,0,0);
  c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
  c.font='900 '+size+'px "Arial Black","PingFang SC","Microsoft Yahei",sans-serif';
  if(border){c.strokeStyle='#021328';c.lineWidth=border;c.strokeText(str,0,0)}
  c.fillStyle=color;c.fillText(str,0,0);c.restore()
}
function line(x,y,x2,y2,col,w=2){
  c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=w;c.strokeStyle=col;c.stroke()
}
function ring(x,y,rx,ry,col,w=2,a=0,b=TAU){
  c.beginPath();c.ellipse(x,y,rx,ry,0,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function glow(x,y,rx,ry,col){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  rect(-1,-1,2,2,g);c.restore();
}
function flare(x,y,size,col){
  c.save();c.globalCompositeOperation='lighter';
  glow(x,y,size*1.4,size*1.4,col+'ab');glow(x,y,size*3.2,size*.12,col);glow(x,y,size*.14,size*1.65,col);
  glow(x,y,size*.63,size*.63,'#ffffff');c.restore()
}
function lightning(x,y,u,v,col,time,amplitude=24,thick=3){
  c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';c.beginPath();c.moveTo(x,y);
  const n=Math.ceil(Math.hypot(x-u,y-v)/21);
  for(let i=1;i<n;i++){
    const a=i/n, j=2*amplitude*Math.sin(a*PI), h=Math.floor(time*23)+i*13;
    c.lineTo(x+(u-x)*a+j*(noise(h)-.5),y+(v-y)*a+j*(noise(h+2)-.5))
  }
  c.lineTo(u,v);
  for(const [w,color] of [[thick*6,col+'2b'],[thick*2,col+'9f'],[thick,'#c9fdff']]){
    c.lineWidth=w;c.strokeStyle=color;c.stroke();
  }
  c.restore();
}
function blast(x,y,n,size,col){
  c.save();c.globalAlpha*=1-n;c.globalCompositeOperation='lighter';
  glow(x,y,size*.8,size*.8,col);
  if(n<.55)flare(x,y,size*.46*(1-n),col);
  ring(x,y,5+n*size,5+n*size,col,5*(1-n));
  for(let i=0;i<(reduced?10:34);i++){
    const ang=noise(i)*TAU,d=size*(.22+noise(53+i))*(1-(1-n)**2);
    const dx=Math.cos(ang)*d,dy=Math.sin(ang)*d;
    line(x+dx*.74,y+dy*.74,x+dx,y+dy,i%3?col:'#fff8cb',1+noise(i+31)*5);
  }
  c.restore()
}
function atmosphere(t,map,home=false){
  c.save();c.globalCompositeOperation='lighter';
  const count=reduced?12:home?72:map===0?46:100;
  for(let i=0;i<count;i++){
    const v=noise(i)*2+.3;
    let x=(noise(i+77)*1440+t*18*v)%1440,y=(noise(i+48)*viewHeight+viewHeight-(t*17*v)%viewHeight)%viewHeight,col;
    if(map===1&&!home){y=viewHeight-y;col='#b7eaff'}
    else col=home||map===2?'#ff9338':'#67cfff';
    if(home&&x<760&&y<465)continue;
    c.globalAlpha=.22+.44*(.5+.5*Math.cos(i+t*1.5));
    if(!home&&map===4&&i%3===0){
      x+=9*Math.sin(t*1.6+i);ring(x,y,v*2,v*2,'#84eaff7a',.9);
      rect(x-v,y-v,1.3,1.3,'#e2ffff');
    }else if(!home&&map===3)line(x,y,x+v*12,y-.7,'#fff2cc99',v);
    else if(home||map===2)line(x,y,x+4*v,y-2.3*v,col,v);
    else rect(x,y,v*1.4,v*1.4,col);
    if(i%4===0)glow(x,y,6*v,5*v,col+'9e')
  }
  if(!home&&!reduced&&map===5){
    const travel=t%7;
    if(travel<1.2){
      const x=1190-915*travel,y=65+310*travel;
      c.globalAlpha=Math.sin(travel*PI/1.2)*.8;
      line(x,y,x+167,y-56,makeGradient(x,y,x+167,y-56,['#ffffff','#d5c4ff00']),2);
      glow(x,y,16,6,'#bcc8ff');
    }
  }
  if(home){
    const q=(1+.28*Math.sin(4*t));
    glow(702,558,115*q,83*q,'#00aaff82');glow(1164,154,71*q,9*q,'#22cfffaa');
    if(!reduced){
      const x=100+(t*102)%1250;
      if(x<730)flare(x,232-.045*x,13,'#60e6ff');
    }
  }
  c.restore()
}
function pad(x,y,col,t,select){
  glow(x,y,212,29,'#00000ada');glow(x,y,241,46,col+'43');
  if(!select)return;
  c.save();c.globalCompositeOperation='lighter';
  ring(x,y,202,30,col+'94',2);
  for(let j=0;j<8;j++)ring(x,y,213,36,col+'ba',4,t*.92+j*PI/4,t*.92+j*PI/4+.45);
  rect(x-182,y-170,364,168,makeGradient(x,y-170,x,y,['#00000000',col+'0f',col+'38']));
  c.restore()
}
let rehearsal=null,arrival=-100;
function tryMove(t,k,side,direction){
  rehearsal={t,k,side,direction};
}
function figures(t,b,pilot=false){
  const sel=!b, demo=sel&&rehearsal, since=demo?t-demo.t:99;
  const age=b?b.age:k=>demo&&demo.k===k?since:100;
  const hit=b?clamp(1-(b.t-b.hurt)/.38):0,hurt=b?clamp(1-(b.t-b.lastHit)/.21):0;
  const a=b?.attack, left=a?a.end-b.t:3;
  const wind=a&&!a.solved?ease(clamp(1-left/a.span))*clamp(1+left/.25):0;
  const fire=ease(clamp((.73-left)/.28))*clamp(1+left/.39);
  const rush=a?.motion==='rush'&&!a.solved;
  const stomp=a?.answer==='jump',fly=a?.answer==='dash';
  const lunge=rush?ease(clamp((.46-left)/.46))*ease(clamp((left+.44)/.44)):0;
  const leap=fly?Math.sin(clamp((1.34-left)/1.48)*PI):0;
  const smash=stomp?Math.sin(clamp((1.12-left)/.52)*PI):0;
  const body=b?.pos,face=body?.sign||1,near=body?.near||0;
  const walk=b?Math.sin(1.56*t+1.43)*(34-22*near):0;
  const floor=sel?527:591;
  const live=sel?Follow.live:b.follow, sync=live?.weight||0;
  const entry=clamp((t-arrival)/.80);
  const dive=a?.key==='dive'?ease(clamp((.59-left)/.59))*ease(clamp((left+.43)/.43)):0;
  const bossX=(body?.bossX||1124)+walk+face*(hurt*14-(485-446*near)*lunge-48*leap-31*smash-dive*(1-near)*314);
  const bossY=floor-59*leap+31*dive-17*Math.sin(lunge*PI);
  const stride=clamp(age('punch')/.42),pwr=Math.sin(stride*PI)**2;
  const stats=body||{x:293+sync*(live?.shift||0)*66+pwr*72+Math.sin(clamp(age('dash')/.8)*PI)*(demo?.side||-1)*(75-41*sync),
    y:floor-54*Math.sin(clamp(age('jump'))*PI),d:Math.sin(clamp(age('dash')/.8)*PI),
    air:Math.sin(clamp(age('jump'))*PI),move:pwr,strike:pwr};
  const x=stats.x-19*hit*face,y=stats.y;
  const col=mechs[pick.mech].color,ec=bosses[pick.foe].color;
  const guard=b?.guarding?1:ease(clamp(( (b?.shieldTime??1.13)-age('shield'))*6))*ease(clamp(age('shield')*10));
  const ult=age('super'), sh=age('shoot');
  const pose={time:t,combat:!sel,ultTime:ult,hitAge:b?b.t-b.hurt:99,strikeAge:age("punch"),kind:pick.mech,shoot:ease(clamp(((b?.rapid?.51:.39)-sh)*4.4)),hit,guard,dash:stats.d,
    melee:sel?pwr:near,arm:b?b.hand:demo?.side===1?1:0,
    strikeType:b?b.tech:(demo?.direction||'straight'),
    punch:stats.strike,charge:b?.charging?clamp(age('charge')*4):sel?Math.sin(PI*clamp(age('charge')/.8)):0,
    super:ease(clamp((1.41-ult)*4)),air:stats.air,win:b?.win?ease(clamp(b.wrap*1.5)):0,
    variant:b?.sweep||0,windup:stats.windup||0,recoil:Math.sin(PI*clamp(sh/.18)),
    landing:stats.landing||0,step:stats.step||0};
  const lock=Math.max(pose.shoot,pose.guard,pose.dash,pose.hit,pose.charge,pose.super,
    pose.air,pose.win,clamp((.41-age('punch'))*10),clamp((.60-entry)*4));
  pose.follow=Follow.rig(live,face,lock);
  if(sel)pose.step=(live?.step||0)*sync;
  const mPose={time:t,combat:!sel,key:a?.key,lockX:a?.lockX,solved:!!a?.solved,ultTime:ult,hitAge:b?b.t-b.lastHit:99,impactTime:a?-left:99,kind:pick.foe,wind,fire,hit:hurt,rage:b?.rage?1:0,sad:b?.win?clamp(b.wrap*2):0,
    lunge,leap,smash,step:sel?0:Math.abs(Math.cos(1.56*t+1.43))*.63,phase:Math.min(b?.phase||0,2),attack:a?.motion};
  if(!pilot&&b?.rage)glow(bossX,397,284,241,'#ff3c1735');
  const hyaw=sel?Orbit.angle(true,t):.075*Math.sin(2*t);
  const myaw=sel?Orbit.angle(false,t):.09*Math.sin(1.57*t);
  const hs=1.21,ms=sel?1.13:1.12;
  const h={x,y,sc:hs,face,yaw:hyaw,pose};
  const m={x:bossX,y:bossY,face,sc:ms,yaw:myaw,pose:mPose};
  if(pilot){
    Rigs.cockpit(c,b,h,m,t);
    return
  }
  const cam=sel?null:DuelView.compose(b,t,h,m);
  DuelView.plate(cam);
  if(cam)DuelView.grade(cam);
  Rigs.frame(cam);
  for(const [actor,color,rate] of [[h,col,t],[m,ec,-t]]){
    const base=Rigs.project(actor.x,floor,actor.z);
    pad(base.x,base.y,color,rate,sel)
  }
  Entrance.pose(h,entry);Entrance.behind(c,h,entry);
  const bodyPoint=Rigs.project(h.x,h.y,h.z);
  const enemyPoint=Rigs.project(m.x,m.y,m.z);
  const heroView={...h,...bodyPoint};
  Arsenal.motion(heroView,stats,b);
  const active=Rigs.draw(c,h,m,cam);
  let fallback,suit;
  if(!active){
    c.save();c.translate(m.x,m.y);c.scale(ms*face,ms);fallback=drawMonster(c,mPose);c.restore();
    c.save();c.translate(h.x,h.y);c.scale(h.sc*face,h.sc);suit=drawHero(c,pose);c.restore();
  }
  if(sel)Orbit.available(active);
  const head=active?Rigs.screen.head:{x:h.x,y:h.y-286*h.sc};
  const eye=active?Rigs.screen.eye:{x:m.x,y:m.y-210*ms};
  // Project text from the same animated joints as the face and muzzle.
  Radio.position(sel||!!b?.demo,c.getTransform(),head,eye,h,enemyPoint.x,enemyPoint.y,ms);
  Entrance.front(c,h,entry,active?Rigs.screen:null);
  const heroPoint=pt=>({x:h.x+face*h.sc*pt.x,y:h.y+h.sc*pt.y});
  const foePoint=pt=>({x:m.x+face*ms*pt.x,y:m.y+ms*pt.y});
  const gun=active?Rigs.screen.gun:heroPoint(suit?.muzzle||{x:175,y:-150});
  if(active){
    const e=Rigs.screen.eye;
    c.save();c.globalCompositeOperation='lighter';
    if(sel)c.globalAlpha=clamp(Math.cos(myaw)*2);
    glow(e.x,e.y,38+18*wind,4+2*wind,ec+'bd');
    glow(e.x,e.y,16,13,ec+'a2');
    if(sel)c.globalAlpha=clamp(Math.cos(hyaw)*2);
    if(near<.3)glow(gun.x,gun.y,22,21,col+'77');
    c.restore()
  }
  if(b){
    b.gun=gun;
    const muzzle=fallback?.muzzle||{x:-165,y:-222};
    b.mouth=active?Rigs.screen.mouth:foePoint(muzzle);
    b.target=Rigs.project(m.x-face*67,m.y-[132,228,197,165,195,195][pick.foe],m.z);
    b.heroScreen=bodyPoint;b.foeScreen=enemyPoint;
    b.lastCam=cam;
    b.claws=(active?Rigs.screen.claws:fallback?.aux?.map(foePoint))||[];
    b.aux=(active?Rigs.screen.aux:suit?.aux?.map(heroPoint))||[-1,1].map(i=>({x:x+72*i,y:y-271-i*48}));
    for(const shot of b.shots)if(!shot.placed){
      shot.from=gun.x;shot.y=gun.y;shot.placed=true;shot.aux=b.aux
    }
  }
  const fist=active?Rigs.screen.fist:heroPoint(suit?.fist||{x:172,y:-150});
  if(b){b.muzzle=gun;b.impactFist=fist}
  Arsenal.actor(heroView,b,age,gun,fist);
}
function foeAttack(b){
  const a=b.attack;if(!a||a.solved&&a.answer==='punch')return;
  const p={...b.pos,...b.heroScreen,bossX:b.foeScreen.x},face=p.sign;
  const rem=a.end-b.t, progress=clamp(1-rem/a.span),col=b.enemy.color;
  const end=clamp(1+rem/.42);
  c.save();
  const depth=Rigs.active&&Rigs.screen.beast;
  c.globalAlpha=end*(depth&&rem<.4?.25:depth?.38:1);
  if(a.answer==='shield'){
    const multi=a.motion==='burst';
    if(rem>0){
      const q=clamp(1-rem/.77);
      const sources=['feathers','shoal','boulder'].includes(a.key)?[b.mouth,...b.claws]:[b.mouth];
      if(q===0)for(const pt of sources)flare(pt.x,pt.y,17+progress*64,col);
      else for(let j=multi?-1:0;j<=(multi?1:0);j++){
        const source=sources[j+1]||b.mouth;
        const dx=p.x+90*face-source.x,dy=p.y-183-source.y;
        const bend=(multi?j*100:0)-(pick.foe===2?63:0);
        const x=source.x+dx*q,y=source.y+dy*q+Math.sin(q*PI)*bend;
        c.save();c.translate(x,y);c.rotate(Math.atan2(dy+PI*Math.cos(q*PI)*bend,dx));
        glow(-27,0,111,37,col);
        if(pick.foe===0){
          poly([35,0,-35,-13,-105,0,-35,13],col,'#ffe3ff',2);
          poly([35,0,-35,-13,-12,0,-105,0],'#ffffff');
          for(let z=-1;z<=1;z+=2)line(-25,z*7,-135,z*28,col,3)
        }else if(pick.foe===1){
          if(multi)for(let i=0;i<6;i++)poly([28-16*i,0,-21-15*i,-31+i*4,-8-16*i,-2,-22-15*i,30-i*4],col,'#ecfffd',1);
          else ring(0,0,37,37,col,4);
          lightning(-98,0,17,0,col,b.t,28)
        }else if(pick.foe===3){
          for(const i of [-1,0,1])lightning(-107,26*i,31,0,col,b.t+5*i,13,3);
          poly([46,0,-51,-13,-26,0,-51,13],'#ffde86')
        }else if(pick.foe===4){
          for(let i=0;i<4;i++)ring(-25*i,0,10+i*4,22+i*7,col,4-i);
          if(multi)poly([41,0,8,-9,-55,0,8,9],'#e6ffff');
        }else if(pick.foe===5){
          c.rotate(b.t*5+j);
          poly([-26,-4,-18,-26,12,-28,30,8,4,34,-19,21],'#4d1f24',col,3);
          poly([-18,-26,30,8,4,34,0,-6],'#fd9954');
        }else{
          for(let i=0;i<10;i++){
            const r=noise(i+Math.floor(20*b.t));
            line(-7,0,-60-103*r,60*(noise(i)-.5),'#ff772a',4+9*r);
          }
          glow(0,0,55,46,'#ff882c')
        }
        flare(0,0,multi?21:34,col);c.restore()
      }
    }else blast(p.x+99*face,p.y-180,1-end,169,col);
  }
  if(a.answer==='jump'){
    const x=p.x+face*40+(p.bossX-p.x-face*175)*clamp(rem/.84);
    if(rem>.8)ring(p.bossX,582,173*progress,33*progress,col,5);
    glow(x,568,137,61,col);
    if(pick.foe===4){
      c.save();c.translate(x,582);c.scale(face,1);
      for(let i=0;i<5;i++){
        c.beginPath();c.moveTo(i*43,0);c.quadraticCurveTo(i*43-15,-86,i*43-48,-80);
        c.quadraticCurveTo(i*43+7,-131,i*43+94,0);c.fillStyle='#1b94cbb3';c.fill();
        c.strokeStyle='#cfffff';c.lineWidth=4;c.stroke()
      }
      c.restore()
    }else if(pick.foe===1||pick.foe===3){
      if(pick.foe===3)lightning(x,510,x+215*face,568,col,b.t,44,5);
      for(let i=0;i<7;i++){
        const dx=x+i*17*face;
        ring(dx,560-i*12,64+10*i,10+4*i,i%2?col:'#ebfff9',4,b.t*11+i,b.t*11+i+4.7)
      }
    }else{
      for(let i=0;i<6;i++){
        const dx=x+i*31*face,h=49+65*noise(i+Math.floor(b.t*9));
        const tip=dx-33*face;
        poly([dx-23,580,dx+16,580,tip,580-h],col,'#fffaff',2);
        poly([dx-23,580,dx-5,580,tip,580-h],pick.foe?'#ffee86':'#fbbcff');
      }
      lightning(x-27,548,x+204*face,569,col,b.t,33,5);
    }
    if(rem<=0)blast(p.x,565,1-end,138,col);
  }
  if(a.answer==='dash'){
    const lock=Rigs.project(a.lockX,591,0).x;
    c.save();c.translate(lock-320,0);
    const storm=a.motion==='storm';
    const target=pick.foe===2?'#ff4d26':col;
    if(rem>.22){
      ring(320,581,147,36,target,3);ring(320,581,148*progress,36*progress,target,5);
      rect(238,113,164,467,makeGradient(237,0,402,0,[target+'03',target+'37',target+'03']));
      for(let i=0;i<3;i++)line(255+i*65,135,255+i*65,587,target+'88',2)
    }else{
      const y=clamp(1-rem/.22)*585;
      if(storm||a.key==='dive'){
        for(const tip of b.claws)lightning(tip.x-lock+320,tip.y,320,110,col,b.t,40,3);
        for(let i=0;i<(storm?4:2);i++)lightning(248+i*40,0,321,y,target,b.t+i,78,6);
        if(!storm)for(const sign of [-1,1])poly([320,y,320+sign*163,y-152,320+sign*36,y-90],col,'#fff',2)
      }
      else if(a.key==='column'){
        for(let i=-3;i<=3;i++){
          const x=320+i*16+7*Math.sin(b.t*20+i);
          line(x,582,x,582-y+Math.abs(i)*34,i%2?col:'#defaff',17)
        }
        for(let i=0;i<5;i++)ring(320,580-y*i/5,72+noise(i)*46,17,'#abecff',3)
      }else if(a.key==='fissure'){
        for(let i=-1;i<=1;i++){
          const u=320+81*i,v=y-Math.abs(i)*80;
          glow(u,v,75,158,col);poly([u-41,v,u-52,v-60,u+9,v-109,u+44,v-39,u+17,v+11],'#351527',col,5);
          line(u-41,v,u+9,v-109,'#ffac4b',5)
        }
      }
      else if(a.key==='shards')for(const s of [-1,0,1]){
        const u=320+s*71,v=y-Math.abs(s)*57;
        poly([u,v,u-33,v-110,u,v-165,u+33,v-110],col,'#fff',3);
        poly([u,v,u-33,v-110,u,v-165],'#ffe8ff');flare(u,v,30,col)
      }
      else{
        poly([210,0,371,0,350,y,293,y],makeGradient(0,0,0,y,['#ff220011','#ff5900ee']));
        flare(320,y,94,'#ff880a')
      }
      if(rem<=0)blast(320,500,1-end,260,target)
    }
    c.restore()
  }
  if(a.answer==='punch'){
    const k=clamp(1-rem/a.span);
    glow(p.bossX,410,217*k,210*k,col);
    for(let i=0;i<5;i++)ring(p.bossX,401,99+96*k,99+96*k,col,5,i*1.26+b.t*3,i*1.26+b.t*3+.86);
    if(a.key==='rush'){
      for(const [i,tip] of b.claws.entries()){
        flare(tip.x,tip.y,k*39,col);
        if(rem<.44){
          const ty=p.y-188+(i?1:-1)*clamp(rem/.44)*110;
          lightning(tip.x,tip.y,p.x+face*(86+220*clamp(rem/.44)),ty,col,b.t+i,17,5)
        }
      }
    }
    if(a.key==='drown'){
      for(let i=0;i<7;i++){
        const q=(b.t*1.6+i/7)%1;
        ring(p.x+(b.mouth.x-p.x)*q,b.mouth.y,16+32*(1-q),42+104*(1-q),col,2.4);
      }
    }
    if(a.key==='fang'&&rem<.41)for(const tip of b.claws)lightning(tip.x,tip.y,p.x+face*(85+264*clamp(rem/.41)),410,col,b.t,26,5);
    if(a.motion==='inferno'&&rem<.18){
      const from=b.mouth.x,x=from+(p.x-from)*clamp(1-rem/.18);
      const y=b.mouth.y+(p.y-185-b.mouth.y)*clamp(1-rem/.18);
      glow((from+x)/2,(b.mouth.y+y)/2,530,175,col);
      const bands=a.key==='eclipse'?[['#d74529',102],['#ffbf61',72],['#150419',53]]:[['#ff4310',125],['#ffb237',83],['#ffffba',48]];
      for(const [tint,width] of bands)line(x,y,from,b.mouth.y,tint,width);
    }
    if(rem<=0)blast(p.x,403,1-end,215,col)
  }
  c.restore()
}
function effects(b){
  const t=b.t,col=b.hero.color;
  Arsenal.shots(b);
  for(const f of b.fx){
    const d=t-f.start,n=clamp(d/f.duration);
    c.save();
    if(f.type==='word'){
      const tx=f.combo?b.target.x-59*b.pos.sign:f.x;
      const ty=f.combo?Math.max(237,b.target.y-119):f.y;
      c.globalAlpha=clamp(3-3*n);label(f.msg,tx,ty-64*n,f.size*(1+.16*Math.sin(n*PI)),f.color,'center',true,6)
    }else if(f.type==='ult')Finisher.draw(b,d);
    else if(f.type==='hit'||f.type==='parry'||f.type==='ko'){
      const pt=f.combo?b.target:f;
      blast(pt.x,pt.y,n,f.type==='ko'?396:f.combo?(f.heavy?146:66):f.heavy?188:118,f.color)
    }
    else if(f.type==='fist'){
      Arsenal.fist(b,f,n);
    }else if(f.type==='breach'){
      blast(f.x,f.y,n,247,f.color);
      c.globalAlpha=1-n;
      for(let i=0;i<3;i++)ring(f.x,586-380*n+i*24,177,34,f.color,4-i)
    }else if(f.type==='returnFire'){
      lightning(b.pos.x+90*b.pos.sign,b.pos.y-163,b.target.x,b.target.y,f.color,t,36,5)
    }else if(f.type==='arc')lightning(b.target.x,136,b.target.x,462,col,t,77,7);
    else if(f.type==='siphon'){
      c.globalAlpha=1-n*n;
      for(const i of [-1,1]){
        const x=f.x+(b.pos.x-f.x)*n,y=f.y+(b.pos.y-186-f.y)*n+i*89*Math.sin(n*PI);
        ring(x,y,13,13,col,3);flare(x,y,21,col)
      }
    }else if(f.type==='rampart'){
      c.globalAlpha=1-n;
      for(let i=0;i<3;i++){
        const x=f.x+(b.target.x-f.x)*clamp(n*1.7-.13*i);
        ring(x,f.y,38+i*5,141-i*13,col,8-i*2);
      }
    }else if(f.type==='barrage'){
      for(const i of [-1,1])blast(b.target.x+38*i,b.target.y+33*i,n,128,'#ff9949')
    }else if(f.type==='slash'){
      c.translate(f.x,f.y);c.scale(f.dir,1);c.rotate(-.66+1.1*n);
      c.globalAlpha=1-n*n;c.globalCompositeOperation='lighter';
      for(let i=0;i<3;i++){
        c.save();c.translate(i*18+48*n,-16*i);c.rotate(i*.18);
        c.beginPath();c.moveTo(-172,167);c.bezierCurveTo(158,73,185,-115,-135,-214);
        c.bezierCurveTo(96,-78,102,51,-172,167);c.fillStyle=i===1?'#fff08a':'#ff5922';c.fill();
        c.restore()
      }
    }else if(f.type==='jump'||f.type==='dash'){
      c.globalAlpha=1-n;ring(f.x,584,54+n*156,11+n*35,col,6)
    }else if(f.type==='ready'&&!b.done&&b.energy===1){
      c.globalAlpha=1-n;label('必杀就绪',716,507-n*36,33,'#ffcf4a','center',true,6)
    }
    c.restore()
  }
  if(t-b.hurt<.34){
    const a=1-(t-b.hurt)/.34;
    c.globalAlpha=a;rect(0,(810-viewHeight)/2,1440,viewHeight,makeGradient(0,0,1440,0,['#ff3a2580','#ff350000','#ff350000','#ff350000','#ff3a2580']));c.globalAlpha=1
  }
}
function render(which,b,t){
  c.clearRect(0,0,1440,viewHeight);
  if(which==='home'){DuelView.plate(null);atmosphere(t,0,true);return}
  atmosphere(t,pick.map);
  if(which==='select'){figures(t);return}
  c.save();
  // Keep the 1440 × 810 combat world centred without stretching its projection.
  const offsetY=(viewHeight-810)/2;
  if(firstPerson&&!b.demo&&Rigs.frame()){
    figures(t,b,true);c.restore();hud(b,offsetY,true);return
  }
  c.translate(720,380+offsetY);c.scale(1.12,1.12);c.translate(-720,-366);
  if(b.shake&&!reduced)c.translate((noise(t)-.5)*b.shake,(noise(t+10)-.5)*b.shake);

  figures(t,b);foeAttack(b);effects(b);c.restore();if(!b.demo)hud(b,offsetY)
}
