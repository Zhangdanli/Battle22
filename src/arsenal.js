// The combat camera is already active when these passes run. The model sockets
// and the projected effects share the same unscaled 1440 × 810 world plane.
const Arsenal=(()=>{
  'use strict';
  const {sin,cos,atan2,hypot,min,max}=Math;
  const palettes=[
    ['#31daff','#1466fb','#ffe194','#efffff'],
    ['#ff5624','#d01623','#ffc838','#fff2cb'],
    ['#c08bff','#722dff','#52ecff','#fff0ff'],
    ['#41ffb0','#007968','#f9bf58','#e0fff2'],
    ['#ffda59','#ef8111','#f6fcff','#fffce2'],
    ['#20ffde','#075fe5','#72c8ff','#e6ffff']
  ];
  const punchAngles={straight:0,upper:-1.18,hook:-.29,down:1.07,diagonal:.51};
  function frame(x,y,angle=0,scale=1,alpha=1){
    c.save();c.translate(x,y);if(angle)c.rotate(angle);
    if(scale!==1)c.scale(scale,scale);c.globalAlpha*=clamp(alpha)
  }
  // A bevelled prism spun about its flight axis. The back faces are culled,
  // with a moving specular stripe over the top-left facets and a warm rim.
  function prism(x,y,len,r,roll,sides,p,yaw=.36){
    const [lit,deep,edge,hot]=p;
    const a=r*yaw,b=len*.5,step=TAU/sides;
    for(let j=0;j<sides;j++){
      const t=roll+j*step,u=t+step,mid=t+step*.5;
      const z=cos(mid),y0=sin(t),y1=sin(u),z0=cos(t),z1=cos(u);
      if(z<=0)continue;
      const x0=x-a*z0,x1=x-a*z1,v0=y+r*y0,v1=y+r*y1;
      const k=sin(mid);
      const color=k<-.79?edge:k<-.42?hot:k<-.1?lit:k<.54?deep:'#0b2035';
      poly([x0-b,v0,x0+b,v0,x1+b,v1,x1-b,v1],color,'#09173492',1);
      line(x0-b*.59,v0,x0+b*.63,v0,hot+'78',1.1);
      poly([x0+b*.12,v0,x0+b*.28,v0,x1+b*.28,v1,x1+b*.12,v1],'#00182e9a');
    }
    for(let j=0;j<sides;j++){
      const t=roll+j*step,u=t+step;
      poly([x+b,y,x+b-a*cos(t),y+r*sin(t),x+b-a*cos(u),y+r*sin(u)],
        sin(t+step*.5)<-.2?lit:deep,lit+'84',.85);
    }
    ring(x+b,y,a*.72,r*.72,hot,1.5);
    glow(x+b,y,a*1.15,r*.97,hot+'a4')
  }
  // Filled, tapered ribbons sampled from a trajectory. Width is perpendicular
  // to the local tangent, so turns and reversed shots have the same profile.
  function ribbon(path,width,color,core,steps=13){
    const upper=[],lower=[];
    let [x,y]=path(0);
    const ox=x,oy=y;
    for(let i=1;i<=steps;i++){
      const f=i/steps,[X,Y]=path(f),d=width*(.085+.91*f)/max(.001,hypot(X-x,Y-y));
      const dx=(Y-y)*d,dy=(x-X)*d;
      upper.push(x+dx,y+dy);lower.push([x-dx,y-dy]);x=X;y=Y;
    }
    upper.push(x,y);
    for(let j=lower.length-1;j>=0;j--)upper.push(...lower[j]);
    poly(upper,makeGradient(ox,oy,x,y,[color+'00',color+'88',color,core]));
  }
  function plume(x,y,len,w,p){
    const [lit,deep,,hot]=p;
    frame(x,y);
    glow(-len*.36,0,len*.85,w*2.1,lit+'6e');
    poly([-len,0,-len*.31,-w,-len*.16,-w*.68,0,-w,0,w,-len*.4,w*.73],
      makeGradient(-len,0,0,0,[deep+'00',lit+'bf',hot]));
    poly([-len*.65,0,0,-w*.51,0,w*.51],hot);
    c.restore()
  }
  function blade(x,y,angle,len,w,p){
    const [lit,deep,edge,hot]=p;
    frame(x,y,angle);c.scale(len,w);
    poly([0,0,-.23,-.93,-.75,-.55,-1,.4,-.63,.99,-.18,.56],
      makeGradient(-1,0,0,0,[deep,lit,hot]));
    poly([0,0,-.66,.32,-1,.4,-.63,.99,-.18,.56],deep);
    poly([0,0,-.23,-.93,-.57,-.63,-.43,-.48],hot);
    poly([-.16,0,-.68,.49,-.88,.27],edge);
    poly([-.51,-.65,-.59,-.58,-.7,.78,-.62,.94],'#1b2944a1');
    c.restore()
  }
  function bubble(x,y,r,p){
    const [lit,deep,,hot]=p;
    if(r<=0)return;
    frame(x,y);const g=c.createRadialGradient(-r*.18,-r*.23,0,0,0,r);
    g.addColorStop(0,hot+'13');g.addColorStop(.53,deep+'2e');g.addColorStop(.85,deep+'89');g.addColorStop(1,lit+'c9');
    c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=g;c.fill();
    ring(0,0,r*.79,r*.79,hot,min(2,r*.15),-2.72,-1.72);
    ring(0,0,r*.93,r*.93,lit,min(1.5,r*.12),.41,1.3);
    c.restore()
  }
  function hex(x,y,r,w,col,stroke,weight=2,angle=0){
    const pts=[];
    for(let i=0;i<6;i++){
      const a=angle+TAU*i/6;
      pts.push(x+w*cos(a),y+r*sin(a))
    }
    poly(pts,col,stroke,weight)
  }
  function sparkField(t,x,y,width,height,p,count=12){
    const [lit,,edge,hot]=p;
    for(let i=0;i<(reduced?3:count);i++){
      const d=(t+noise(i+13))%1,angle=i*2.4;
      const dx=width*cos(angle),dy=height*sin(angle),size=(1-d)*.13;
      line(x+dx*d,y+dy*d,x+dx*(d+size),y+dy*(d+size),i%3===0?edge:i%2?hot:lit,2.6*(1-d)+.25)
    }
  }
  function rotor(x,y,r,t,p){
    frame(x,y,t);const [lit,deep,edge,hot]=p;
    for(let i=0;i<4;i++){
      c.rotate(PI/2);
      poly([0,0,r*.12,-r*.44,r,-r*.21,r*.47,0,r*.21,r*.24],deep,lit,2);
      poly([r*.14,-r*.41,r,-r*.21,r*.36,-r*.18],edge);
      poly([r*.52,-r*.12,r,-r*.21,r*.43,.02,0,.18*r],hot)
    }
    hex(0,0,r*.25,r*.25,'#090f24',lit,2);
    flare(0,0,r*.16,edge);c.restore()
  }
  // Each bolt travels between its launch socket and the animated target.
  // Auxiliary cannons follow separate arcs and only fire on their bonus hits.
  function projectile(kind,s,n,to,t){
    const p=palettes[kind],[lit,deep,edge,hot]=p;
    const source={x:s.from,y:s.y};
    const arc=(src,u,lift)=>[src.x+(to.x-src.x)*u,src.y+(to.y-src.y)*u-lift*sin(u*PI)];
    const fly=(src,lift,tail,r,color,tip,draw)=>{
      const [x,y]=arc(src,n,lift),[a,b]=arc(src,n-.01,lift);
      if(n>.005)ribbon(u=>arc(src,n-(1-u)*min(tail,n),lift),r,color,tip);
      frame(x,y,atan2(y-b,x-a),(.88+.19*sin(PI*n))*(s.power?1.13:1));draw();c.restore()
    };
    if(s.rockets||s.feather)for(const [i,src] of (s.aux||[]).entries()){
      const lift=s.rockets?(i?144:72):(i?119:-95);
      fly(src,lift,.43,s.rockets?6:4,s.rockets?'#ff8b28':lit,hot,()=>{
        if(s.rockets){
          plume(-17,0,52,6,['#ffaf39','#ff461f',edge,hot]);
          poly([-24,-14,-8,-7,-8,7,-24,14,-18,0],'#99bedf','#082139',1);
          prism(-1,0,35,7,.5,6,['#a2d0ea','#345b75','#eaf7ff',hot]);
          poly([15,-7,28,0,15,7],'#ff5a28');line(14,-5,22,-2,hot,2)
        }else{
          blade(25,0,0,92,11,p);
          flare(16,0,14,lit)
        }
      })
    }
    const lift=[0,56,16,41,-28,0][kind]*(s.n%2?1:-1);
    const [x,y]=arc(source,n,lift);
    if(s.arc)for(const a of s.aux||[])lightning(a.x,a.y,x,y,lit,t,21,1.9);
    fly(source,lift,kind===1?.45:.35,[12,8,10,17,6,12][kind],kind===5?deep:lit,hot,()=>{
      const r=sin(PI*n);
      if(s.power)lightning(-123,0,0,0,lit,t,12,1.9);
      glow(-9,0,108,53,lit+'61');
      if(kind===0){
        plume(-28,0,132,15,p);
        prism(-8,0,57,14,t*10,8,p);
        poly([19,-13,53,0,19,13],makeGradient(0,-13,0,13,[hot,lit,deep]));
        for(let i=0;i<3;i++){
          const q=(i/3+n*1.85)%1;
          frame(14-103*q,0,0,1,1-q);
          ring(0,0,6+8*q,18+26*q,lit,4);
          ring(1,0,6+8*q,18+26*q,hot,1.6,-2,-.2);c.restore()
        }
      }else if(kind===1){
        for(let i=0;i<3;i++){
          frame(-i*18,0,n*1.6+i*.6,1,1-.23*i);
          ring(0,0,44+6*i,38+6*i,lit,4,-1.63,1.23);c.restore()
        }
        rotor(0,0,41+11*r,t*18,p)
      }else if(kind===2){
        lightning(-119,-17,-9,0,lit,t,19,2);
        lightning(-161,24,1,0,edge,t,22,1.75);
        frame(0,0,t*3.5);
        for(let i=0;i<3;i++){
          c.rotate(TAU/3);ring(0,0,54,19,lit+'bf',2);
          const a=t*11+i*2.3;
          flare(54*cos(a),19*sin(a),9,edge)
        }
        c.restore();
        prism(0,0,22,26,t*11,4,p,.65);
        flare(3,-4,18,lit)
      }else if(kind===3){
        for(let i=0;i<7;i++){
          const a=t*8+i*TAU/7;
          prism(-49-12*sin(a),37*sin(a),12,6,t+i,5,p,.73)
        }
        prism(-8,0,59,32,t*5,6,p,.59);
        hex(17,0,43,24,null,edge,3,t*5);
        hex(14,0,36,20,null,hot,1.5,t*5);
        hex(14,0,24,13,'#00273c',lit,3,-t*3);
        flare(22,0,14,lit)
      }else if(kind===4){
        for(const side of [-1,1]){
          for(let i=0;i<3;i++){
            blade(17-i*18,side*i*7,side*(-.64+.25*sin(PI*n)),73-12*i,11,p)
          }
        }
        blade(61,0,0,123,14,p);flare(47,0,21,lit)
      }else{
        for(const side of [-1,1]){
          const wave=u=>[-155*(1-u),side*(13+21*u)*sin(7*u+t*14)];
          ribbon(wave,7,lit,hot);
          const [x,y]=wave(1);
          blade(x+27,y,0,55,8,p)
        }
        bubble(0,0,32+5*r,p);
        for(let i=0;i<(reduced?2:12);i++){
          const u=(i*.618+n)%1;
          bubble(-154*u,(noise(i+64)-.5)*87,2+6*(1-u),p)
        }
        flare(0,0,16,lit)
      }
    })
  }
  function shots(b){
    for(const s of b.shots)projectile(pick.mech,s,clamp((b.t-s.time)/s.duration),b.target,b.t)
  }

  // Shields are drawn edge-on, with the back layer dimmed so the armour and
  // the incoming attack both remain visible through the centre of the field.
  function shield(kind,t,strength,p){
    const [lit,deep,edge,hot]=p;
    frame(0,0,0,.82+.18*strength,strength);
    glow(0,0,80,211,lit+'49');
    if(kind===0){
      for(let j=-3;j<=3;j++){
        const y=53*j,x=21-3.5*j*j;
        frame(x,y,.10*j);
        poly([-32,-23,21,-23,33,-11,33,12,20,23,-32,23,-47,1],
          makeGradient(-47,0,33,0,[deep+'1b',lit+'54',lit+'9e']),lit,2.2);
        poly([18,-23,32,-13,40,-3,40,15,24,23,33,11,33,-11],deep,lit,1.5);
        line(32,-10,32,12,hot,3.5);
        for(let k=0;k<3;k++)line(-22+10*k,-5,-14+10*k,5,j===0?edge:hot+'bb',3);
        c.restore()
      }
      ring(-73,0,142,210,lit,3,-1.1,1.1);
      ring(-73,0,147,212,hot,1,-.85,.85)
    }else if(kind===1){
      for(const side of [-1,1]){
        frame(0,0,side*.28);
        blade(0,-182,-PI/2,343,22,p);
        line(-4,-165,-9,104,hot,2);c.restore()
      }
      const spin=t*5;
      ring(-7,0,80,184,lit+'c8',2);
      for(let i=0;i<4;i++){
        const a=i*PI*.5+spin;
        ring(-7,0,82,186,edge,4,a,a+.78);
        rotor(-7+82*cos(a),186*sin(a),21,-t*9,p)
      }
      sparkField(t,0,0,85,167,p)
    }else if(kind===2){
      const nodes=[];
      for(let i=0;i<6;i++){
        const a=i*PI/3+t*1.5;
        nodes.push([78*cos(a),182*sin(a)])
      }
      ring(0,0,80,186,lit,3);
      for(let i=0;i<6;i++){
        const v=nodes[i],u=nodes[(i+1)%6];
        lightning(...v,...u,lit,t,11,1.6);
        line(...v,...nodes[(i+2)%6],edge+'99',1.6);
        prism(...v,10,15,t*3+i,4,p,.65)
      }
      for(const side of [-1,1]){
        frame(0,0,side*.37);
        ring(0,0,26,179,edge+'ae',2.2);c.restore()
      }
    }else if(kind===3){
      for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++){
        if(i&&j===2)continue;
        const z=j+(i?.5:0),x=i*43-z*z*4,y=64*z;
        frame(x+17,y,.065*z);
        const c0=sin(t*5+z*1.4+i*.5);
        hex(6,0,36,27,'#083a35ad',edge,2.2);
        hex(0,0,36,27,makeGradient(0,-32,0,32,[lit+'cb','#064933b9','#011f2bb0']),lit,2.5);
        hex(0,0,26,19,null,c0>0?edge:lit+'95',1.7);
        if(!i&&!j)hex(0,0,15,10,edge,hot,1.2);
        c.restore()
      }
      hex(3,0,204,106,null,edge,2,PI/6);
    }else if(kind===4){
      for(const side of [-1,1])for(let j=0;j<6;j++){
        const a=side*(.92+j*.20+.045*sin(3*t+j)),d=85+22*j;
        blade(-27+d*cos(a),d*sin(a),a,d+12,18,p)
      }
      ring(-29,0,109,209,lit+'ba',3,-1.47,1.47);
      ring(-29,0,117,213,hot,1.5,-1.15,1.15);
      flare(4,0,29,lit)
    }else{
      const phase=t*3.4;
      frame(-18,0);c.scale(.52,1);bubble(0,0,186,p);c.restore();
      for(let j=0;j<4;j++){
        const a=phase+j*PI/2;
        frame(-18,0,sin(a)*.33);
        ring(0,0,59,185,lit+'9a',2,a,a+PI);c.restore()
      }
      for(let i=0;i<19;i++){
        const a=i*2.4-phase;
        bubble(-18+94*cos(a),180*sin(a),4+8*noise(9+i),p)
      }
    }
    c.restore()
  }

  // Rear pass for lateral movement, lift and reactor intake. The front
  // section of the intake is drawn separately to keep the face clear.
  function intake(kind,t,k,p){
    const [lit,deep,edge,hot]=p;
    frame(0,0,0,1,k);
    glow(0,0,224,242,lit+'5a');
    for(let j=0;j<(reduced?5:14);j++){
      const u=(t*1.53+noise(j))%1,a=j*2.4+t*.97;
      const r=102+140*(1-u),x=r*cos(a),y=r*.95*sin(a);
      frame(x,y,a+PI,.58+.45*u,sin(PI*u));
      if(kind===0)prism(0,0,34,7,t*4+j,6,p);
      if(kind===1)blade(21,0,.91,86,10,p);
      if(kind===2)lightning(-11,0,38,12,lit,t,11,1.8);
      if(kind===3)hex(0,0,18,18,deep+'8f',edge,2,t);
      if(kind===4)blade(36,0,-.57,77,7,p);
      if(kind===5)bubble(0,0,9+12*u,p);
      c.restore()
    }
    for(let j=0;j<3;j++){
      const a=t*3+TAU*j/3;
      if(kind===3)hex(0,0,171+j*19,171+j*19,null,j===1?edge:lit+'a3',2,t*.81);
      else{
        ring(0,0,189,193,lit,3,a,a+1.1);
        ring(0,0,204,207,hot+'93',1.5,a+.17,a+1.48)
      }
    }
    c.restore()
  }
  function motion(h,stats,b){
    const {pose,x,y,face}=h,kind=pose.kind,t=reduced?0:pose.time,p=palettes[kind];
    const [lit,deep,edge,hot]=p;
    const boost=max(stats.d||0,stats.move||0),air=stats.air||0;
    if(pose.charge>.01){
      frame(x,y-186);intake(kind,t,pose.charge,p);c.restore()
    }
    if(boost>.02){
      let dir=stats.move>0?-face:-(b?.dir||-1),speed=boost;
      if(b?.shift?.cross&&stats.move>0)dir=b.facing;
      else if(b&&stats.d>.1){
        const velocity=cos(PI*clamp(b.age('dash')/.78));
        if(velocity<0)dir*=-1;
        // Ease the trail away as the sidestep reverses at its apex.
        speed*=min(1,Math.abs(velocity)*4);
      }
      frame(x,y-135,0,1,speed*(reduced?.46:.9));c.scale(dir,1);
      const len=112+224*speed;
      for(let j=0;j<(reduced?2:5);j++){
        const offset=(j-2)*47,phase=t*8+2*j;
        const path=u=>[(1-u)*len*(1-.13*sin(j*6.9))+15,offset+sin(u*4+phase)*13];
        if(kind===0){
          frame(32,offset,.04);c.scale(-1,1);
          plume(0,0,len,11+j%2*7,p);c.restore();
          line(len*.32,offset,len*.91,offset-9,hot+'9e',1.8)
        }else if(kind===1){
          ribbon(u=>[len*(1-u),offset*.91-82*sin(u*PI)+12*sin(phase)],14,lit,edge);
          line(43,offset,len*.87,offset+7,edge+'cd',2.8);
          sparkField(t*2+j,115,offset,104,14,p,5)
        }else if(kind===2){
          if(j%2===0)lightning(25,offset,len,offset*.62,lit,t+j,26,1.8);
          const r=82+27*j;
          ring(60+15*j,0,r*.26,r,lit+'94',2)
        }else if(kind===3){
          const u=(t*2.6+j*.2)%1;
          prism(60+u*len*.86,105-102*sin(PI*u),25,16,j+t*6,5,p,.55);
          hex(len*(.4+j*.11),0,127-12*j,36,null,lit+'bb',2);
          line(0,offset,u*len,offset+5,lit+'a5',3)
        }else if(kind===4){
          ribbon(path,7,lit,hot);
          blade(...path((t+j*.26)%1),PI-.21,71,8,p)
        }else{
          ribbon(path,11,lit,edge);
          const pt=path((t*1.8+j*.22)%1);
          bubble(pt[0],pt[1]+13*sin(phase),4+4*j,p)
        }
      }
      glow(26,0,138,153,lit+'46');c.restore()
    }
    if(air>.055){
      frame(x,y-18,0,1,air);
      glow(0,30,136,93,lit+'58');
      for(let i=0;i<3;i++){
        const u=(i/3+2*t)%1;
        frame(0,97-95*u,0,1,sin(PI*u)*.63);
        if(kind===3)hex(0,0,29,106+41*u,null,edge,2);
        else ring(0,0,75+56*u,15+10*u,lit,2);
        c.restore()
      }
      c.restore()
    }
  }
  function actor(h,b,age,gun,fist){
    const {pose,x,y,face}=h,kind=pose.kind,p=palettes[kind],t=reduced?0:pose.time;
    const [lit,deep,edge,hot]=p,sh=age('shoot'),point=b?.muzzle||gun;
    if(pose.air>.06&&Rigs.active&&Rigs.screen.feet){
      for(const foot of Rigs.screen.feet){
        const side=foot.x<x?-1:1;
        frame(foot.x,foot.y+16,-PI/2+side*.11,1,pose.air*.87);
        plume(0,0,54+54*pose.air,14,p);
        if(kind===2)lightning(0,0,-89,side*17,lit,t,15,2);
        else if(kind===4)blade(-78,0,side*.13+PI,67,9,p);
        else if(kind===5)for(let j=0;j<4;j++)bubble(-21-j*24,16*sin(j+t*4),7+j,p);
        else sparkField(t*2,-60,0,71,37,p,7);
        c.restore()
      }
    }
    if(!b&&sh<.33){
      projectile(kind,{from:point.x,y:point.y,n:1},sh/.33,
        {x:point.x+face*386,y:point.y-18},t)
    }
    if(!b&&age('super')<1.35)flare(point.x,point.y,94*sin(PI*age('super')/1.35),lit);
    if(sh<.15&&pose.melee<.75){
      frame(point.x,point.y,0,1,1-sh/.15);c.scale(face,1);
      if(kind===0||kind===3){
        for(let i=0;i<3;i++)ring(12+i*15,0,7+2*i,20+8*i,kind===3?edge:lit,3-i*.5);
        sparkField(t*2,28,0,58,52,p)
      }else if(kind===2)lightning(0,0,98,0,lit,t,25,3);
      else if(kind===5)bubble(17,0,34,p);
      else for(const i of [-1,0,1])blade(64,21*i,.31*i,69,10,p);
      flare(3,0,reduced?18:37,lit);c.restore()
    }
    const hand=b?.impactFist||fist;
    if(hand&&pose.punch>.05){
      frame(hand.x,hand.y,0,1,pose.punch);
      c.scale(face,1);c.rotate(punchAngles[pose.strikeType]||0);
      glow(-12,0,77,62,lit+'a4');
      ring(-9,0,17,38,lit,3);
      if(kind===1||kind===4)blade(38,0,0,123,11,p);
      else if(kind===5)bubble(0,0,41,p);
      else if(kind===3)hex(0,0,49,27,null,edge,4,t*3);
      else if(kind===2)lightning(-84,-30,16,7,lit,t,16,2);
      else ring(-29,0,19,43,edge,2.5);
      flare(9,0,18,lit);c.restore()
    }
    if(pose.guard>.01){
      frame(x+face*152,y-180);c.scale(face,1);
      shield(kind,t,pose.guard,p);c.restore()
    }
    if(pose.charge>.01){
      const k=pose.charge;
      frame(x+face*25,y-176,0,1,k);
      for(let j=0;j<3;j++){
        const a=t*6+j*TAU/3;
        ring(0,0,64+24*k,37+9*k,j===1?edge:lit,3,a,a+1.26)
      }
      for(let j=0;j<2;j++){
        const z=(t*1.7+j*.5)%1;
        frame(-face*25,143-217*z,0,1,sin(z*PI)*.79);
        ring(0,0,164*(1-.21*z),33,lit,3,0,PI);
        if(kind===3)hex(0,0,31,152,null,edge,1.6);
        c.restore()
      }
      flare(0,0,17+21*k,lit);c.restore()
    }
  }
  // Snapshot the projected knuckles at first contact. The impact remains
  // where it landed even when a second hand is already punching.
  const contacts=new WeakMap();
  function fist(b,f,n){
    if(!contacts.has(f)){
      const a=b.impactFist;
      contacts.set(f,a&&n<.4?{x:a.x,y:a.y}:{x:f.x,y:f.y})
    }
    const {x,y}=contacts.get(f),kind=pick.mech,p=palettes[kind],t=reduced?0:b.t;
    const [lit,deep,edge,hot]=p,rad=(1-(1-n)**3);
    frame(x,y,0,(f.finisher?1.15:1)*(reduced?.79:1),1-n*n);
    c.scale(f.dir,1);c.rotate(punchAngles[f.style]||0);
    if(kind===0){
      for(let j=0;j<3;j++){
        const u=rad-j*.17;
        if(u>0)ring(6+u*53-j*24,0,14+24*u,22+88*u,j===1?edge:lit,5-3*u)
      }
      for(let j=-2;j<=2;j++)line(-157,j*25,27*rad,j*12,lit+'b9',3);
      sparkField(n*.64,18,0,128,86,p)
    }else if(kind===1){
      for(let j=0;j<2;j++){
        frame(0,0,-.69+.4*j+.72*rad);
        ribbon(u=>[-137+194*sin(PI*u*.83),131*cos(PI*u)],15-j*6,lit,edge);
        ring(-126,0,179-j*16,134,hot,2,-1.27,1.25);
        c.restore()
      }
      sparkField(n,14,0,106,85,p)
    }else if(kind===2){
      for(let i=0;i<6;i++){
        const a=i*PI/3+.34;
        lightning(0,0,(61+76*rad)*cos(a),103*sin(a),i%2?lit:edge,t+i,26,2)
      }
      ring(0,0,34+rad*53,12+rad*23,lit,3)
    }else if(kind===3){
      for(let i=0;i<3;i++)hex(55*rad-i*32,0,50+rad*61-i*11,17+rad*26,null,i===0?edge:lit,5-i*.9,.17*i);
      for(let i=0;i<7;i++){
        const angle=i*TAU/7;
        prism(25+rad*88*cos(angle),rad*97*sin(angle),14,9,t*5+i,6,p,.5)
      }
    }else if(kind===4){
      for(let i=-3;i<=3;i++){
        const angle=i*(.19+.18*rad),len=56+81*rad;
        blade(len*cos(angle),len*sin(angle),angle,117,11,p)
      }
      ring(0,0,43+rad*87,48+rad*96,lit,2,-1.28,1.28)
    }else{
      for(const i of [-1,1]){
        ribbon(u=>[129*(u-.76),i*(13+42*u)*sin(6*u+7*n)],9,deep,lit);
        frame(12,0,i*.53);ring(0,0,16+19*rad,43+56*rad,lit,3);c.restore()
      }
      for(let j=0;j<9;j++)bubble(4+95*rad*cos(j*2.4),81*rad*sin(j*2.4),4+j,p)
    }
    flare(0,0,(f.finisher?48:34)*(1-n),f.finisher?'#ffc73a':lit);
    c.restore()
  }
  return {motion,actor,shots,fist}
})();
