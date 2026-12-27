'use strict';
// Same match and animation clocks as the side view. Only the lens, view arms
// and projected effects live here. Never write camera coordinates into Match.
const Cockpit=(()=>{
  const T=window.THREE,arms=new WeakMap();
  let scene,lens,flash;
  function setup(environment){
    scene=new T.Scene();scene.environment=environment;
    lens=new T.PerspectiveCamera(58,16/9,2,2400);
    scene.add(lens);
    for(const [color,power,x,y,z] of [[0xfff2dc,3,4,5,3],[0x7cceff,4,-4,3,-2],[0xffb061,2,4,2,-4]]){
      const lamp=new T.DirectionalLight(color,power);
      lamp.position.set(x,y,z);scene.add(lamp)
    }
    scene.add(new T.HemisphereLight(0xddefff,0x8499bd,1.15));
    flash=new T.PointLight(0xffffff,0,240);lens.add(flash)
  }
  function project(pt){
    pt.project(lens);
    return {x:720*(1+pt.x),y:viewHeight*.5*(1-pt.y)}
  }
  function socket(node,x=0,y=0,z=0){
    return project(node.localToWorld(new T.Vector3(x,y,z)))
  }
  // Use the equipped mesh and its real muzzle, wrist, barrel and fist.
  // Independent view transforms prevent the shoulder or helmet clipping the lens.
  function makeArms(suit,color){
    const {arm,cannon,sleeve,glove,barrel}=suit.viewParts;
    const left=arm.clone(),right=cannon.clone();
    const slide=right.children[cannon.children.indexOf(sleeve)];
    const fist=right.children[cannon.children.indexOf(glove)];
    const rotor=slide.children[sleeve.children.indexOf(barrel)];
    const pair=new T.Group();pair.add(left,right);
    // A telescoping link connects each elbow to a shoulder below the screen.
    const alloy=new T.MeshStandardMaterial({color:0x395478,roughness:.29,metalness:.68});
    const black=new T.MeshStandardMaterial({color:0x101a2b,roughness:.37,metalness:.5});
    const strip=new T.MeshBasicMaterial({color,toneMapped:false});
    const links=[-1,1].map(()=>{
      const link=new T.Group();
      for(const [y,r,length,mat] of [[.5,13,1,black],[.19,16,.29,alloy],[.57,17,.46,alloy],
        [.36,17.5,.025,strip],[.72,17.5,.06,black],[.79,18,.025,strip],[.93,19,.24,black]]){
        const part=new T.Mesh(new T.CylinderGeometry(r,r,length,12),mat);
        part.position.y=y;link.add(part)
      }
      pair.add(link);return link
    });
    return {pair,left,right,slide,fist,rotor,links}
  }
  function positionArms(view,b,p,t,move){
    const {left,right,slide,fist,rotor}=view;
    const near=p.melee,guard=p.guard;
    const fold=near*(1-p.super);
    slide.scale.set(1-.23*fold,1-.23*fold,1-.65*fold);
    slide.position.z=8*fold-7*p.recoil;
    rotor.rotation.z=.38*t+1.1*p.shoot+1.44*p.charge+3*p.super;
    fist.visible=fold>.1;fist.position.z=-29*(1-fold);
    const breath=move*(1.4*Math.sin(t*2.1)+p.step*Math.sin(t*5)*1.1);
    for(const [arm,s] of [[left,-1],[right,1]]){
      const strike=p.punch*(p.arm===(s>0?1:0)?1:0),load=p.windup*(1-strike);
      const recoil=s>0?p.recoil:0;
      const hook=p.strikeType==='hook'?1:0,upper=p.strikeType==='upper'?1:0;
      const down=p.strikeType==='down'?1:0;
      const diagonal=p.strikeType==='diagonal'?1:0;
      const high=(upper-down)*strike;
      const follow=p.follow?.arms.find(a=>a.side===s*b.pos.sign);
      const tracking=follow?p.follow.weight*follow.weight:0;
      const roll=guard*.85+.22*near+.35*p.charge;
      const ext=near*3+strike*62+guard*5;
      const width=72-10*near+14*load*(hook+diagonal)-(43+12*hook)*strike-12*guard;
      const lift=61-9*near-30*strike-14*guard-6*p.charge+13*load*(upper-down)-12*high-8*diagonal*load;
      arm.position.set(s*width-6*b.dir*p.dash,-lift+breath-3*p.landing+6*recoil,-79-ext+7*recoil);
      if(tracking){
        arm.position.x+=s*clamp(s*b.pos.sign*follow.x-.44,-.8,.5)*17*tracking;
        arm.position.y+=clamp(follow.y+.4,-.35,.75)*21*tracking
      }
      arm.rotation.set(-.22-.08*recoil-.15*guard+.14*strike-.18*high,
        PI+s*(.44+.13*guard-.26*strike+hook*.14*load),s*roll,'YXZ');
      const scale=[.84,.93,.89,.83,1,.94][p.kind];
      arm.scale.setScalar(scale);
      const link=view.links[s>0?1:0];
      const axis=new T.Vector3(90*s,-94,-8).sub(arm.position);
      link.position.copy(arm.position);
      link.scale.set(scale,axis.length(),scale);
      link.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
    }
  }
  function draw(ctx,b,h,m,t,renderer,environment,suit,drake,slow){
    if(!scene)setup(environment);
    const p=h.pose,v=m.pose,motion=reduced?0:1,near=p.melee;
    const cross=b.formation.over;
    const side=b.dir*p.dash*motion;
    const shift=(b.follow?.shift||0)*(b.follow?.weight||0);
    const shake=b.shake*motion;
    const lift=p.air*motion;
    const range=650-173*near-76*v.lunge-42*v.fire+33*lift;
    const size=slow?1:clamp(ctx.canvas.width/1440,1,1.35);
    const w=Math.round(1440*size),height=Math.round(viewHeight*size);
    if(renderer.domElement.width!==w||renderer.domElement.height!==height)renderer.setSize(w,height,false);
    lens.aspect=1440/viewHeight;
    lens.fov=2*Math.atan(viewHeight/1450)*180/PI;lens.updateProjectionMatrix();
    lens.position.set(74*side+38*shift+(noise(t)-.5)*shake,210+112*lift-9*p.landing*motion,0);
    lens.rotation.set(-.043-.087*lift+.007*p.recoil*motion,.054*side+.028*shift,-.056*side,'YXZ');
    lens.updateMatrixWorld();
    DuelView.plate({yaw:side*.37,slide:96*shift,elevation:-.36*lift,zoom:130+260*near});
    const boss=drake.root;
    const home=boss.parent;
    const view=arms.get(suit)||makeArms(suit,b.hero.color);
    arms.set(suit,view);
    positionArms(view,b,p,t,motion);
    lens.add(view.pair);
    scene.add(boss);
    try{
      boss.scale.setScalar(1);
      boss.position.set([28,32,10,14,15,10][v.kind]+motion*16*Math.sin(t*1.43),
        39*v.leap-19*v.smash-9*v.hit,-range);
      boss.rotation.set(0,[.74,.62,.72,.76,.66,.31][v.kind]+.13*Math.sin(t*1.1)*motion+
        .19*v.wind-.23*v.hit+.36*cross+.12*side,.053*v.hit,'YXZ');
      drake.update(v);
      flash.color.set(b.hero.color);
      flash.intensity=6400*(p.recoil+p.charge*.45+p.super);
      flash.position.set(33,-32,-167);
      scene.updateMatrixWorld(true);
      const target=socket(boss,[-48,-32,-44,-40,-46,-21][v.kind],[141,194,186,157,192,209][v.kind],0);
      const base=socket(boss),mouth=socket(drake.muzzle);
      const gun=socket(view.slide,0,0,91);
      pad(base.x,base.y,b.enemy.color,t,false);
      renderer.render(scene,lens);
      ctx.drawImage(renderer.domElement,0,0,1440,viewHeight);
      Radio.position(false,ctx.getTransform(),{x:340,y:193},socket(drake.eyePoint),h,base.x,base.y,1.32);
      incoming(b,v,mouth,target,base);
      fire(b,p,gun,target);
      instruments(b,p,target,t);
    }finally{
      home.add(boss);lens.remove(view.pair)
    }
  }
  function ray(from,to,color,size){
    line(from.x,from.y,to.x,to.y,color+'42',size*2.8);
    line(from.x,from.y,to.x,to.y,color,size);
    line(from.x,from.y,to.x,to.y,'#fff',Math.max(1,size*.35))
  }
  function incoming(b,v,mouth,target,base){
    const a=b.attack;
    if(!a||a.solved)return;
    const left=a.end-b.t,k=clamp(1-left/.72),color=b.enemy.color;
    const mid=viewHeight/2;
    c.save();
    c.globalAlpha=clamp(1+left/.34);
    if(a.answer==='jump'){
      const y=base.y-18+(viewHeight-base.y+50)*k**3;
      const width=135+670*k;
      for(let j=-7;j<=7;j++){
        const x=base.x+j*width/7;
        poly([x-24*k,y,x,y-(28+90*k)*(.8+.2*Math.cos(j)),x+24*k,y],color+'aa',color,2)
      }
      ray({x:base.x-width,y},{x:base.x+width,y},color,4+11*k)
    }else if(a.answer==='dash'){
      const x=720-b.dir*b.pos.d*250;
      for(const s of [-1,0,1]){
        const u=x+s*176,y=mid+228;
        ring(u,y,74,22,color,3);
        ring(u,y,65*k,18*k,'#fff0ae',2);
        if(k>0){
          const h=y*k*k;
          ray({x:u-42,y:h-230},{x:u,y:h},color,9+14*k);
          flare(u,h,26+k*28,color)
        }
      }
    }else{
      flare(mouth.x,mouth.y,14+42*v.wind,color);
      if(a.answer==='punch'){
        const r=152-88*k;
        for(let j=0;j<4;j++){
          const angle=j*PI/2+.28;
          ring(target.x,target.y,r,r,'#ff6e3c',5,angle,angle+.98)
        }
        if(a.motion==='inferno'&&k>.7)ray(mouth,{x:720,y:mid+180},color,65*(k-.69));
      }else if(k>0){
        const volley=a.motion==='burst';
        for(const s of (volley?[-1,0,1]:[0])){
          const u=k**2,dx=720+s*219-mouth.x,dy=mid+166-mouth.y;
          const x=mouth.x+dx*u,y=mouth.y+dy*u;
          ray({x:x-dx*u*.32,y:y-dy*u*.32},{x,y},color,6+u*15);
          flare(x,y,18+u*73,color);
          ring(x,y,14+u*52,14+u*52,color,3)
        }
      }
    }
    c.restore()
  }
  function special(p,gun,target,col){
    const u=p.ultTime,{x,y}=target;
    if(u>1.7)return;
    const k=clamp(u*3)*clamp((1.7-u)*2.4);
    c.save();c.globalAlpha=k;
    switch(p.kind){
      case 0:
        ray(gun,target,col,25+15*Math.sin(27*u));
        for(const s of [-1,1])ray({x:720+s*450,y:viewHeight},target,col,8);
        break;
      case 1:
        for(const s of [-1,1]){
          const d=240*clamp((u-(s>0?.18:.55))*3);
          ray({x:x-d,y:y-d*s},{x:x+d,y:y+d*s},'#ff7335',19)
        }
        break;
      case 2:
        for(let j=-2;j<=2;j++)lightning(x+j*189,0,x+34*j,y,col,u+j,53,9);
        break;
      case 3:
        for(let j=-3;j<=3;j++){
          const a=x+j*83,z=y+210;
          const h=395*clamp((u-.08*Math.abs(j))*2.2);
          poly([a-31,z,a-31,z-h+32,a,z-h,a+31,z-h+32,a+31,z],col+'77',col,4)
        }
        break;
      case 4:
        for(let j=0;j<12;j++){
          const a=j*PI/6,d=75+((j*.27+4-u*2)%1)*484;
          ray({x:x+d*Math.cos(a),y:y+d*Math.sin(a)},
            {x:x+(d-75)*Math.cos(a),y:y+(d-75)*Math.sin(a)},col,10)
        }
        break;
      case 5:
        for(let j=0;j<8;j++){
          const r=245-24*j,a=7*u+j*.52;
          ring(x,y,r,r*.68,col,9,a,a+PI*1.3)
        }
    }
    flare(x,y,76,col);c.restore()
  }
  function fire(b,p,gun,target){
    const {x,y}=target,col=b.hero.color;
    if(p.melee<.5)flare(gun.x,gun.y,9+54*p.recoil+28*p.charge,col);
    for(const shot of b.shots){
      const n=clamp((b.t-shot.time)/shot.duration);
      const u=1-(1-n)**2;
      const tip={x:gun.x+(x-gun.x)*u,y:gun.y+(y-gun.y)*u};
      ray({x:tip.x+(gun.x-x)*.24*n,y:tip.y+(gun.y-y)*.24*n},tip,col,shot.power?13:7);
      flare(tip.x,tip.y,31-13*n,col);
      if(shot.rockets||shot.feather)for(const s of [-1,1]){
        flare(x+s*(1-u)*381,y-182*Math.sin(PI*n),22,'#ffcf6e')
      }
    }
    special(p,gun,target,col);
    let words=0;
    for(const f of b.fx){
      const n=clamp((b.t-f.start)/f.duration);
      c.save();c.globalAlpha=clamp((1-n)*3);
      if(f.type==='word'){
        const dealt=f.msg.startsWith('−')&&f.color!=='#ff725e';
        const px=dealt?x+137+37*(words++%3):720;
        label(f.msg,px,dealt?y-57-90*n:y+114-32*n,f.size,f.color,'center',true,5)
      }else if(f.type==='hit'||f.type==='breach'||f.type==='ko'||f.type==='barrage'){
        if(f.color!=='#ff612a')blast(x,y,n,f.type==='ko'?365:f.heavy?165:90,f.color||col)
      }else if(f.type==='fist'||f.type==='slash'){
        const d=f.type==='slash'?161:72;
        ray({x:x-d,y:y+d},{x:x+d,y:y-d},col,10*(1-n))
      }else if(f.type==='returnFire'||f.type==='arc'){
        lightning(f.type==='arc'?x:430,f.type==='arc'?0:viewHeight,x,y,col,b.t,37,6)
      }else if(['siphon','rampart','parry'].includes(f.type)){
        ring(x,y,55+182*n,55+182*n,f.color||col,6*(1-n))
      }else if(f.type==='ready'&&b.energy===1){
        label('必杀就绪',720,y+154-32*n,30,'#ffce50','center',true,5)
      }
      c.restore()
    }
  }
  function instruments(b,p,target,t){
    const {x,y}=target,H=viewHeight,col=b.hero.color;
    const tint=p.hit?'#ff4528':p.guard?'#48faff':col;
    const edge=c.createRadialGradient(720,H*.5,280,720,H*.5,790);
    edge.addColorStop(0,tint+'00');edge.addColorStop(1,p.hit?'#f62e1cca':p.guard?'#009ffff0':'#001727ad');
    rect(0,0,1440,H,edge);
    for(const s of [-1,1]){
      c.save();c.translate(720,0);c.scale(s,1);
      // Canopy lip and instrument rails stay outside the firing lane.
      poly([720,58,720,H,301,H,360,H-32,415,H-35,584,H-174,674,H-352,689,198,593,58],
        makeGradient(610,100,655,H,['#203a55','#070f20','#1c2e44','#010617']),'#537890',3);
      poly([719,62,719,215,691,187,604,60],'#070e19','#486681',3);
      line(613,74,693,191,tint,4);line(693,197,683,H-353,tint+'95',2);
      line(354,H-24,430,H-30,tint,4);line(430,H-30,552,H-133,'#70869b',4);
      for(let j=0;j<12;j++)line(642,H/2+j*11,642-(j%4?8:21),H/2+j*11,tint+'a0',2);
      if(p.guard){
        c.globalAlpha=.76*p.guard;
        for(let j=0;j<7;j++)for(let k=0;k<4;k++){
          const u=255+k*86,v=H/2+(j-3)*98+(k%2)*49,pts=[];
          for(let n=0;n<6;n++)pts.push(u+54*Math.cos(n*PI/3),v+54*Math.sin(n*PI/3));
          poly(pts,'#009cff24','#6ffaffaa',2)
        }
      }
      c.restore()
    }
    const r=32+8*p.recoil+4*p.charge;
    c.save();c.translate(x,y);c.shadowColor='#001021';c.shadowBlur=4;
    for(let j=0;j<4;j++){
      c.rotate(PI/2);
      ring(0,0,r,r,'#c0fcff',2.4,.27,1.30);
      line(r-9,0,r+12,0,'#dcfeff',3);
      if(t-b.lastHit<.19)line(11,11,19,19,'#ffda50',5)
    }
    ring(0,0,3,3,'#fff',4);
    c.restore();
    if(p.guard)label('护盾展开',720,y+73,21,'#98ffff','center',true,4);
    if(p.ultTime<1.55)label(b.hero.ult,720,176,34,col,'center',true,5);
  }
  return {draw}
})();
