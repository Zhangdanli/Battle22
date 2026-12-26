// One normalized timeline for both the hangar and the pre-fight countdown.
// All displacement and particle positions are functions of time, not frame count.
const Entrance=(()=>{
  const sat=v=>Math.max(0,Math.min(1,v));
  function ramp(t,a,b){const q=sat((t-a)/(b-a));return q*q*(3-2*q)}
  const envelope=(t,a,b,d)=>ramp(t,a,b)*(1-ramp(t,b,d));
  const sides=[-1,1];
  const blue='#48cbff',gold='#ffb530',purple='#b873ff';
  function pose(h,u){
    if(reduced||!(u>=0&&u<1))return;
    const p=h.pose, face=h.face||1;
    const lift=(key,n)=>{p[key]=Math.max(p[key]||0,n)};
    switch(p.kind){
      case 0:{
        const fall=1-sat(u/.41)**2;
        const compress=envelope(u,.35,.49,.77);
        h.y-=fall*96;
        h.yaw+=face*(.32*fall-.08*envelope(u,.36,.52,.86));
        lift('air',.81*fall);
        lift('landing',compress);
        lift('recoil',.46*envelope(u,.47,.65,.88));
        break;
      }
      case 1:{
        const slide=1-ramp(u,-.07,.45);
        const brake=envelope(u,.28,.48,.77);
        h.x+=face*(-204*slide+17*brake);
        h.y-=Math.sin(PI*sat(u/.38))*13;
        h.yaw+=face*(.31*slide-.28*brake);
        lift('dash',.86*(1-ramp(u,.18,.57)));
        lift('landing',.62*brake);
        lift('windup',.34*envelope(u,.37,.57,.79));
        break;
      }
      case 2:{
        const warp=1-ramp(u,0,.49);
        const rise=envelope(u,.17,.49,.95);
        h.sc*=1-.59*warp+.039*rise;
        h.y-=97*warp+13*rise;
        h.yaw+=face*(-1.14*warp+.18*rise);
        lift('air',.45*warp);
        break;
      }
      case 3:{
        const press=envelope(u,.08,.34,.72);
        h.yaw+=face*(-.75*(1-ramp(u,0,.36))+.15*press);
        lift('landing',press);lift('guard',envelope(u,.05,.39,.93));
        break;
      }
      case 4:{
        const fly=1-ramp(u,0,.50);
        h.x-=face*161*fly;h.y-=124*fly;
        h.yaw+=face*(.55*fly-.15*envelope(u,.30,.55,.87));
        lift('air',fly);lift('landing',envelope(u,.41,.54,.72));lift('dash',.52*fly);
        break;
      }
      case 5:{
        const deep=1-ramp(u,0,.55);
        h.yaw+=face*(1.31*deep-.21*envelope(u,.32,.6,.91));
        h.sc*=1-.37*deep;h.y-=envelope(u,.09,.52,.99)*41;
        lift('air',envelope(u,.17,.52,.99)*.57);
        break;
      }
    }
  }
  function local(ctx,h,u,layer){
    if(reduced||!(u>=0&&u<1))return;
    ctx.save();
    ctx.translate(h.x,h.y);ctx.scale(h.sc*h.face,h.sc);
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha*=1-ramp(u,.71,1);
    layer();
    ctx.restore();
  }
  // Return the camera-space muzzle and joint coordinates to the actor's local frame.
  const toLocal=(h,pt)=>[(pt.x-h.x)*h.face/h.sc,(pt.y-h.y)/h.sc];
  function sparks(o,t,col,n,fall){
    for(let j=0;j<n;j++){
      const s=j%2?1:-1,life=sat((t-.12*noise(j+57))*(1+noise(j+25)*.38));
      if(!life||life===1)continue;
      const span=noise(j+13)*170+59;
      const x=s*(o+span*(2*life-life*life));
      const y=-(20+noise(j+77)*115)*Math.sin(life*(fall?3:1.75));
      const length=4+noise(j+1)*21;
      line(x,y,x-s*length*(1-life),y+length*.48*(1-(fall?2:1)*life),
        j%4?col:'#fffac9',2.6*(1-life)+.3);
      if(!(j%5))glow(x,y,9,9,col+'ba');
    }
  }
  function descent(ctx,h,u,front,screen){
    const land=.41;
    const floor=(1-sat(u/land)**2)*96/h.sc;
    const drop=1-ramp(u,.29,.49);
    if(!front&&drop>0){
      ctx.save();ctx.globalAlpha*=drop;
      glow(0,-145,175,290,'#137dffa2');
      for(const s of sides){
        // Follow the two independently tucked ankle joints as the suit yaws.
        const air=h.pose.air||0,angle=h.yaw*h.face;
        const walk=(h.pose.step||0)*Math.sin(h.pose.time*9)*s*25;
        const foot=s===1?76-11*air:-81-24*air;
        const x=(foot+walk)*Math.cos(angle)+(s===1?-29:30)*Math.sin(angle);
        const y=-(s===1?63:27)*air;
        const jet=Math.max(22,floor-y+41);
        glow(x,y,28,jet,blue);
        poly([x-10,y-12,x+11,y-12,x,y+jet*.82],'#bbffffe0');
        line(s*123,-403,s*123,-47,blue+'78',2.5);
        for(let k=0;k<8;k++){
          const v=(noise(k+37)*1.2+u*2)%1;
          const x=s*(110+noise(k+7)*50), y=-353+v*281;
          line(x,y,x,y-18-45*noise(k+66),k%3?'#4daaff74':'#afffffb4',k%4?1:3);
        }
      }
      ctx.restore();
    }
    ctx.save();ctx.translate(0,floor);
    if(!front){
      const radius=90+62*ramp(u,0,.42);
      for(let i=0;i<6;i++){
        const a=2.4*u+i*PI/3;
        ring(0,0,radius,16,blue+'cf',3,a,a+.63);
      }
    }
    if(u>=land){
      const q=sat((u-land)/(1-land));
      const spread=1-(1-q)**3;
      const shock=68+174*spread;
      ctx.globalAlpha*=1-q*.77;
      const a=front?0:PI;
      ring(0,0,shock,shock*.16,blue,4.5-3*q,a,a+PI);
      ring(0,0,shock*.91,shock*.13,'#ebffffbd',2,a,a+PI);
      for(const s of sides){
        glow(s*(70+110*spread),0,88,18,blue+'b0');
        if(front)flare(s*81,0,32*(1-ramp(q,0,.5)),blue);
      }
      if(front)sparks(71,q,gold,37,true);
    }
    ctx.restore();
    if(front&&screen?.aux){
      const intensity=envelope(u,.42,.61,.84);
      if(intensity>0)for(const pt of screen.aux){
        const [x,y]=toLocal(h,pt);flare(x,y,16*intensity,blue);
      }
    }
  }
  function slide(ctx,h,u,front,screen){
    const trail=1-ramp(u,.32,.8);
    if(!front&&trail){
      ctx.save();ctx.globalAlpha*=trail;
      glow(-73,-149,207,143,'#fa341887');
      for(let i=0;i<26;i++){
        const end=47-171*noise(57+i)+77*u;
        const y=-22-noise(i+2)*267;
        const dx=145+noise(i+77)*160;
        const w=i%5?1.2:5;
        const g=makeGradient(end-dx,y,end,y,['#ff331900','#ff392c82','#ffcb62']);
        poly([end-dx,y+w+7,end,y-w,end-28,y+w],g);
      }
      for(let j=0;j<3;j++){
        const y=-36-j*94-u*26;
        const g=makeGradient(-299,0,20,0,['#ff331900','#ff3b13b1','#fffda5']);
        poly([-295,y+40,-43,y-8,46,y,-58,y+6],g);
      }
      ctx.restore();
    }
    if(front&&u>.19){
      const q=sat((u-.19)/.81);
      const cut=envelope(q,0,.36,.86);
      if(cut){
        // A tapering guard slash wraps below the pilot's visor.
        ctx.save();ctx.globalAlpha*=cut;
        ctx.translate(2,-124);ctx.rotate(-.38);
        const angle=1.92-4*ramp(q,0,.98);
        ctx.beginPath();ctx.ellipse(0,0,195,62,0,angle,angle+2.7);
        ctx.ellipse(-8,0,185,52,0,angle+2.7,angle,true);ctx.closePath();
        ctx.fillStyle=makeGradient(-187,0,194,0,['#ee270800','#ff4c19cf','#ffdc68']);ctx.fill();
        ring(0,0,195,62,'#fff9bd',2.4,angle,angle+2.3);
        ring(0,0,206,71,'#ff6d28',1.5,angle+.45,angle+2);
        flare(195*Math.cos(angle),62*Math.sin(angle),21,gold);
        ctx.restore();
      }
      if(screen?.fist&&cut){
        const [x,y]=toLocal(h,screen.fist);
        flare(x,y,16*cut,gold);
      }
      sparks(45,q,'#ff7824',28,false);
      glow(-40,-3,196,12,'#ff3e18a4');
    }
  }
  function gate(ctx,h,u,front,screen){
    const pulse=envelope(u,0,.36,.98);
    const turn=ramp(u,0,.88);
    const r=164+50*turn;
    if(!front){
      ctx.save();ctx.translate(0,-163);
      glow(0,0,r+66,r+66,'#6c22fd98');
      ring(0,0,r,r*.97,'#aa54ff65',10);
      ring(0,0,r,r*.97,'#ead1ff',2.4);
      for(let j=0;j<9;j++){
        const a=j*TAU/9+turn*1.27;
        const x=Math.cos(a)*r,y=Math.sin(a)*r*.97;
        ring(0,0,r-13,r*.97-13,purple,3.5,a+.05,a+.52);
        ring(0,0,r+9,r*.97+9,'#7decff',2,a-.21,a+.02);
        poly([x-7,y,x,y-8,x+7,y,x,y+8],'#dceaff');
        if(j%3===1){
          flare(x,y,15,purple);
          lightning(x,y,x*.58,y*.58,purple,.73*u+j,11,1.2);
        }
      }
      ctx.restore();
    }else{
      ctx.save();ctx.globalAlpha*=pulse;
      const phase=1-ramp(u,.07,.86), y=-315+phase*296;
      const radius=110+72*Math.sin(phase*PI);
      ring(0,y,radius,29,'#c380ff',2.7,0,PI);
      ring(0,y-9,radius+5,31,'#cafbffa9',1.8,.36,2.4);
      for(const s of sides)flare(s*radius,y,15,purple);
      if(screen?.aux)for(const [i,pt] of screen.aux.entries()){
        const [x,y]=toLocal(h,pt);
        const a=(i===0?3.5:2.7)+.27*Math.sin(u*3);
        lightning(x,y,Math.cos(a)*r,-163+Math.sin(a)*r,purple,u+i,19,1.6);
        flare(x,y,24,purple);
      }
      ctx.restore();
    }
  }
  // Bronze gate columns burst from the floor as the shield locks.
  function bastion(ctx,h,u,front,screen) {
    const jade='#56ffc1',lock=ramp(u,.23,.45);
    if(!front){
      glow(0,-110,202,190,'#118d6082');
      for(const s of sides)for(let i=0;i<3;i++){
        const x=s*(79+i*38),rise=ramp(u,.055*i,.22+.055*i)*(1-ramp(u,.49+i*.06,.88));
        const H=(290-59*i)*rise;
        if(H<1)continue;
        poly([x-14,0,x-14,26-H,x,-H,x+15,15-H,x+15,0],
          makeGradient(x,0,x,-H,['#14513512','#0eaa7188','#41ffccaa']),jade,1.8);
        line(x,0,x,-H,gold+'9b',2.4);
        flare(x,-H,11,jade);
      }
    }else{
      const r=89+139*ramp(u,.29,.89);
      for(const s of sides){
        const x=s*r;
        line(x,-3,x+s*32,-14,jade,2);glow(x,-7,52,11,jade+'c4');
        for(let i=0;i<3;i++){
          const y=-40-i*25-49*lock,X=s*(97+25*lock);
          poly([X,y,X+16,y-10,X+16,y-26,X,y-36,X-16,y-26,X-16,y-10],
            '#1d855638',jade+'b0',2);
        }
      }
      ring(0,0,r,r*.17,jade,4,0,PI);ring(0,0,r*.9,r*.15,gold,2,0,PI);
      sparks(44,sat((u-.25)/.72),gold,40,true);
      if(screen?.fist)flare(...toLocal(h,screen.fist),31*envelope(u,.21,.4,.72),jade);
    }
  }
  // Flight feathers fan out from two root pivots, then fold into the rig.
  function falcon(ctx,h,u,front,screen){
    const open=envelope(u,.02,.38,.93),sun='#ffda63';
    if(!front) {
      glow(-31,-164,260,138,'#fa9a226d');
      for(const s of sides){
        ctx.save();ctx.translate(0,-166);ctx.scale(s,1);
        for(let j=0;j<7;j++){
          const y=-99+j*27,w=(246-j*11)*open;
          const tip=y-66*(1-ramp(u,.2,.6));
          poly([18,-6,w-29,tip-5,w,tip-24,w-24,tip+12],
            makeGradient(0,0,w||1,0,['#ff8d0912','#ffb32596','#ffffc7']));
          line(36,-5,w,tip-24,sun+'a3',1.5);
        }
        ctx.restore();
      }
    }else{
      ctx.save();ctx.globalAlpha*=open;
      for(let j=0;j<22;j++){
        const p=(noise(j)*.8+u)%1,x=-148+noise(j+6)*309,y=-352+317*p;
        poly([x,y,x+14,y-18,x+27,y-24,x+17,y-9],j%2?sun:'#fffcce');
      }
      if(screen?.aux)for(const pt of screen.aux)flare(...toLocal(h,pt),22,sun);
      ctx.restore();
      sparks(55,sat((u-.36)/.60),sun,24,true);
    }
  }
  function abyss(ctx,h,u,front,screen){
    const aqua='#22ffe3',depth=1-ramp(u,.05,.53);
    if(!front){
      glow(0,-105,184,241,'#004fff96');
      for(let i=0;i<6;i++){
        const p=(i/6+.98*u)%1,r=104+72*p,y=-285*(1-p);
        ring(0,y,r,r*.23,i%2?aqua+'84':'#31acffa2',2.8,PI,TAU);
      }
    }else{
      const y=-42-115*depth;
      for(let i=0;i<4;i++){
        const a=u*6+i*.29,r=192-i*8;
        ring(0,y-i*12,r,r*.18,i%2?'#1bbacc94':aqua,2.5,a,a+2.21);
        flare(Math.cos(a)*r,y-i*12+Math.sin(a)*r*.18,12,aqua);
      }
      for(let i=0;i<27;i++){
        const x=(i%2?1:-1)*(83+noise(i)*87)+13*Math.sin(i+u*7),y=-296*((u+noise(i+7))%1);
        const r=1.5+noise(i+51)*4;
        ring(x,y,r,r,'#63f9ffc2',1.1);line(x-1,y-r,x+1,y-r,'#fff',1.8);
      }
      if(screen?.aux)for(const pt of screen.aux)flare(...toLocal(h,pt),18,aqua);
    }
  }
  const scenes=[descent,slide,gate,bastion,falcon,abyss];
  return {
    pose,
    behind(ctx,h,u){local(ctx,h,u,()=>scenes[h.pose.kind](ctx,h,u,false));},
    front(ctx,h,u,screen){local(ctx,h,u,()=>scenes[h.pose.kind](ctx,h,u,true,screen));}
  };
})();
