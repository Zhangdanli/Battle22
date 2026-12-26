'use strict';
// Enemy attacks share the actors' world and depth buffer. Build each set once, on first use.
const BeastFX=(()=>{
  const T=window.THREE,{PI,sin,cos}=Math,tau=2*PI,floor=219;
  const pool=[];
  const sequence=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const unit=x=>Math.min(1,Math.max(0,x));
  const mix=(a,b,x)=>a+(b-a)*x;
  function rise(t,a,b){const x=unit((t-a)/(b-a));return x*x*(3-2*x)}
  const gate=(t,a,b,c,d)=>rise(t,a,b)*(1-rise(t,c,d));
  function add(g,node){g.add(node);return node}
  const group=g=>add(g,new T.Group());
  const mesh=(g,geo,mat)=>add(g,new T.Mesh(geo,mat));
  const metal=(color,emissive=0)=>new T.MeshStandardMaterial({
    color,emissive,roughness:.32,metalness:.48,flatShading:true,side:T.DoubleSide
  });
  const light=(color,opacity=1)=>new T.MeshBasicMaterial({
    color,opacity,side:T.DoubleSide,transparent:opacity<1,depthWrite:opacity===1,toneMapped:false,forceSinglePass:true
  });
  function geometry(vertices,indices){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    if(indices)geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo
  }
  // Join two parametric edges. The same strip can form a cutting edge, spiral, or waterline.
  function strip(n,path){
    const vertices=[],indices=[];
    for(let i=0;i<=n;i++){
      vertices.push(...path(i/n,-1),...path(i/n,1));
      const j=2*i;
      if(i<n)indices.push(j,j+1,j+2,j+1,j+2,j+3)
    }
    return geometry(vertices,indices)
  }
  // Faceted solid through successive [x, height, radius] cross sections.
  function taper(sections,sides=6){
    const vertices=[],indices=[];
    sections.forEach(([x,y,r],i)=>{
      for(let j=0;j<sides;j++){
        const a=j*tau/sides,b=i*sides+j,c=i*sides+(j+1)%sides;
        vertices.push(x+r*cos(a),y,r*sin(a));
        if(i)indices.push(b,c,b-sides,c,c-sides,b-sides)
      }
    });
    return geometry(vertices,indices)
  }

  function crystals(g){
    const amethyst=metal(0x8c42de,0x320458),core=light(0xf8a9ff);
    const stone=taper([[0,0,16],[3,39,27],[6,111,18],[-8,184,.1]]);
    const seam=strip(8,(u,s)=>[3-11*u+s*5*(1-u),42+140*u,26*(1-u)+11*sin(PI*u)]);
    const spikes=sequence(13,i=>{
      const v=group(g);mesh(v,stone,amethyst);mesh(v,seam,core);
      if(i%2){
        const side=mesh(v,stone,amethyst);side.rotation.z=-.64;side.scale.setScalar(.56)
      }
      return v
    });
    return (t,h,m)=>{
      const fall=m.pose.key==='shards',face=h.face;
      const target=m.pose.lockX??h.x;
      spikes.forEach((v,i)=>{
        const u=i/12,r=i%2?1:-1;
        const delay=fall?.034*(i%3):-.83*(1-u);
        const a=t-delay,k=fall?gate(a,-.76,-.42,.07,.34):gate(a,-.16,.03,.22,.41);
        v.visible=k>.002;if(!v.visible)return;
        const height=(i%2?.61:1)*(.88+.14*sin(i*5));
        if(fall){
          const drop=rise(a,-.33,.06),x=(u-.5)*338;
          v.position.set(target+x*(1.26-.43*drop),floor+486-319*drop+42*sin(i*2.2),r*90-80);
          v.rotation.set(.1*r,.5*sin(i),PI-.002*x)
        }else{
          v.position.set(mix(m.x-126*face,h.x+39*face,u),floor-2,mix(m.z||0,h.z||0,u)+r*67-35);
          v.rotation.set(.24*r,sin(3*i)*.53,face*(.21+.18*sin(i*2)))
        }
        v.scale.set(k,k*height*(fall?1:1.23),k)
      })
    }
  }

  function whirlwind(g){
    const funnel=group(g);
    const aqua=light(0x18f8c9,.59),silver=light(0xb7fff6,.9);
    const vanes=metal(0x169698,0x003d38);
    for(let i=0;i<3;i++){
      const spiral=group(funnel);spiral.rotation.y=tau*i/3;
      for(const edge of [0,1]){
        mesh(spiral,strip(52,(u,s)=>{
          const a=u*tau*1.16,r=58+140*u*u+edge;
          const y=381*u+(edge*15+s*(edge?2.7:17))*sin(PI*u);
          return [r*cos(a),y,r*sin(a)]
        }),edge?silver:aqua)
      }
    }
    const blade=taper([[0,0,.1],[-4,32,13],[3,65,9],[24,122,.1]],4);
    const bladeEdge=strip(9,(u,s)=>[u*u*32-9*u+s*3*sin(u*PI),u*120,13*sin(PI*u)**.68]);
    const feathers=sequence(12,()=>{
      const v=group(funnel);mesh(v,blade,vanes);mesh(v,bladeEdge,silver);return v
    });
    return (t,h,m)=>{
      const high=m.pose.key==='storm',k=gate(t,-.97,-.45,.035,.4);
      const x=high?(m.pose.lockX??h.x):mix(m.x-159*h.face,h.x,unit(1+t/.84));
      funnel.position.set(x,floor,high?20:mix(m.z||0,h.z||0,.6)-8);
      funnel.scale.set(k,k*(high?1.08:.66),k);
      funnel.rotation.y=-6.9*t;
      feathers.forEach((v,i)=>{
        const u=(i+.5)/12,a=u*10+i*2.4+t*1.5;
        const r=72+u*u*152;
        v.position.set(r*cos(a),u*364,r*sin(a));
        v.rotation.set(-1.26,-a,.63*sin(i+t*6),'YXZ');
        v.scale.setScalar(.68+.53*u)
      })
    }
  }

  function fireball(g){
    const origin=new T.Vector3(),target=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(0,1,0);
    const magma=light(0xff7915),basalt=metal(0x47170e,0x4e0b03);
    const fire=light(0xff3510,.69),hot=light(0xffc543,.81);
    const orb=group(g),ball=group(orb);
    const core=new T.IcosahedronGeometry(52,2);
    mesh(ball,core,magma);
    // Split the basalt crust into individual plates so the hot core shows through the cracks.
    const shell=new T.IcosahedronGeometry(60,2),pts=shell.attributes.position;
    const v=new T.Vector3(),center=new T.Vector3();
    for(let i=0;i<pts.count;i+=3){
      center.set(0,0,0);
      for(let j=0;j<3;j++)center.add(v.fromBufferAttribute(pts,i+j));
      center.multiplyScalar(1/3);
      for(let j=0;j<3;j++){
        v.fromBufferAttribute(pts,i+j).lerp(center,.20+.17*sin(i*5)).multiplyScalar(1+.044*cos(i));
        pts.setXYZ(i+j,v.x,v.y,v.z)
      }
    }
    mesh(ball,shell,basalt);
    const trails=sequence(6,i=>mesh(orb,strip(21,(u,s)=>{
      const r=(i%2?51:67)*(1-u*.91),a=i*tau/6+u*2.79+s*.59*(1-u);
      return [r*cos(a),-u*(i%2?252:174),r*sin(a)]
    }),i%2?hot:fire));
    const lump=new T.DodecahedronGeometry(12);
    const embers=sequence(14,i=>mesh(orb,lump,i%3?magma:basalt));
    const satellites=sequence(2,()=>{
      const o=group(g);mesh(o,shell,basalt);mesh(o,core,magma);return o
    });
    return (t,h,m,drake)=>{
      const burst=m.pose.key==='burst',q=unit(1+t/.77),k=gate(t,-1.08,-.74,-.04,.14);
      drake.muzzle.getWorldPosition(origin);
      target.set(h.x+96*h.face,810-h.y+183,h.z||0);
      const span=origin.distanceTo(target),size=k*(burst?.72:1)*(.54+.46*unit(span/442));
      orb.position.lerpVectors(origin,target,q);orb.position.y+=sin(PI*q)*63;
      dir.subVectors(target,origin);dir.y+=cos(PI*q)*PI*63;
      orb.quaternion.setFromUnitVectors(up,dir.normalize());
      orb.scale.setScalar(size);
      ball.rotation.set(4*t,-6*t,0);
      satellites.forEach((o,i)=>{
        o.visible=burst;
        if(!burst)return;
        o.position.lerpVectors(origin,target,q);o.position.y+=sin(PI*q)*(63+(i?100:-100));
        o.position.z+=(i?85:-85)*sin(PI*q);o.scale.setScalar(size*.62);o.rotation.set(7*t,5*t,i)
      });
      trails.forEach((v,i)=>{
        v.rotation.y=t*7;v.scale.y=rise(q,0,.29)*(.9+.16*sin(i+18*t))
      });
      embers.forEach((v,i)=>{
        const n=(i*.618+2*(t+2))%1,a=t*4+i*1.92;
        const r=54+sin(PI*n)*(burst?58:29);
        v.position.set(r*cos(a),-214*n*q,r*sin(a));v.rotation.set(a,t*7,0);
        v.scale.setScalar((1-n)*(.5+(burst?1.65:.74)*sin(PI*n)))
      })
    }
  }

  function sabres(g){
    const amber=metal(0xffaa14,0x763700),live=light(0xffed90),arc=light(0x4decff,.9);
    const ivory=taper([[0,0,19],[1,29,21],[9,89,13],[35,147,5],[64,184,.1]],5);
    const enamel=strip(15,(u,s)=>[63*u**2.61+s*3*(1-u),u*183,19*(1-u)+6*sin(PI*u)]);
    const jaws=sequence(2,()=>{
      const jaw=group(g);
      for(let i=0;i<3;i++){
        const fang=group(jaw);
        mesh(fang,ivory,amber);mesh(fang,enamel,live);
        fang.position.set(69*i,5*i,-56*i);fang.scale.setScalar(1-i*.16)
      }
      const bolt=strip(22,(u,s)=>[-21+285*u,9*sin(u*92)+7*sin(u*41)+s*3,4]);
      mesh(jaw,bolt,arc);return jaw
    });
    const sparks=sequence(3,i=>mesh(g,strip(18,(u,s)=>[
      145*u+11*sin(73*u+i),274*u,11*sin(43*u)+s*9
    ]),arc));
    return (t,h,m)=>{
      const bite=m.pose.key==='fang',k=gate(t,-.82,-.47,.05,.33);
      const speed=bite?rise(t,-.41,.015):unit(1+t/.77);
      const x=mix(m.x-h.face*148,h.x+h.face*53,speed);
      g.position.set(x,810-h.y+192,mix(m.z||0,h.z||0,speed)-26);
      g.scale.set(-h.face*k,k,k);
      const reach=bite?rise(t,-.24,.019):rise(t,-.42,-.09);
      jaws.forEach((jaw,i)=>{
        const side=i?1:-1;
        const opening=(bite?169-72*reach:142-44*reach)+i*21;
        jaw.position.set(-78,side*opening,i?42:-31);
        jaw.rotation.set(.15*side,.13*side,(i?PI:0)+side*(.13-.41*reach),'ZXY');
        jaw.scale.set(i?-1:1,bite?1:.82,1)
      });
      sparks.forEach((v,i)=>{
        v.position.set(-125+55*i,-136,31*i+40);
        v.rotation.set(.09*sin(t*32+i),.72,.16*sin(t*31+i));
        v.scale.setScalar(.29+.71*reach)
      })
    }
  }

  function breaker(g){
    const deep=light(0x0462cb,.74),foam=light(0xbafaff,.9),rim=light(0x1bedff,.61);
    const crest=group(g);
    // Width runs along Z. The crest overhangs the trough before the surf tips forward.
    const curve=points=>new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0)));
    const back=curve([[-204,3],[-125,71],[-76,166],[4,227],[72,236],[128,202],[140,149],[120,124]]);
    const tube=curve([[-204,3],[81,4],[52,35],[20,81],[37,139],[76,162],[113,149],[120,124]]);
    function sea(u,z,path=back){
      const p=path.getPoint(u);
      return [p.x-42*z*z,p.y*(1-.14*z*z)+7*sin(11*z+4*u),z*130]
    }
    const vertices=[],indices=[];
    for(let i=0;i<=30;i++)for(let j=0;j<=12;j++){
      vertices.push(...sea(i/30,j/6-1));
      const n=i*13+j;
      if(i<30&&j<12)indices.push(n,n+1,n+13,n+13,n+1,n+14)
    }
    mesh(crest,geometry(vertices,indices),deep);
    for(const z of [-1,1])mesh(crest,strip(38,(u,s)=>sea(u,z,s>0?back:tube)),deep);
    for(let i=0;i<6;i++){
      mesh(crest,strip(38,(u,s)=>{
        const p=sea(u,-1+i*.4);
        p[0]+=s*(i===5?4:9);p[1]+=2;
        return p
      }),i===5?foam:rim)
    }
    const drop=new T.IcosahedronGeometry(8);
    const spray=sequence(22,i=>mesh(crest,drop,i%3?foam:rim));
    return (t,h,m)=>{
      const column=m.pose.key==='column',q=unit(1+t/.84);
      const k=column?gate(t,-.49,-.07,.06,.39):gate(t,-.96,-.62,.035,.39);
      const x=column?(m.pose.lockX??h.x)+71*h.face:mix(m.x-130*h.face,h.x+69*h.face,q);
      g.position.set(x,floor+6,column?-80:mix(m.z||0,h.z||0,q)-60);
      g.scale.set(-h.face*k*(column?.72:1),k*(column?1.72:.95),k);
      crest.rotation.z=.038-.132*rise(t,-.32,.08);
      spray.forEach((v,i)=>{
        const n=(i*.716+1.83*(t+2))%1;
        v.position.set(82+n*(99+61*sin(i*3)),225+78*sin(PI*n)-180*n*n,132*cos(i*5));
        v.rotation.z=n*2.6;v.scale.set(.67,1.6,.68).multiplyScalar(1.1-.76*n)
      })
    }
  }

  function eclipse(g){
    const voidMat=light(0x110a16),rim=light(0xff5424),gold=light(0xffba55),haze=light(0xff3212,.32);
    const sun=group(g),orbit=group(sun);
    mesh(sun,new T.SphereGeometry(78,32,24),voidMat);
    mesh(sun,new T.TorusGeometry(79,4,6,64),gold);
    mesh(sun,new T.TorusGeometry(85,8,6,64),haze);
    const rock=new T.DodecahedronGeometry(11),basalt=metal(0x361421,0x3e0906);
    const pieces=sequence(13,i=>mesh(orbit,rock,i%4?basalt:rim));
    for(let i=0;i<5;i++){
      const ring=mesh(orbit,new T.TorusGeometry(129,3,5,18,.76),i%2?gold:rim);
      ring.rotation.z=i*tau/5
    }
    const flares=sequence(11,i=>mesh(sun,strip(14,(u,s)=>{
      const a=u*.53+i*tau/11,r=79+(1-u)**2*(42+13*cos(i))+s*8*sin(PI*u);
      return [r*cos(a),r*sin(a),u*11]
    }),i%3?haze:rim));
    const ray=mesh(g,new T.CylinderGeometry(2,5,1,7),rim);
    const from=new T.Vector3(),dy=new T.Vector3(),up=new T.Vector3(0,1,0);
    return (t,h,m,drake)=>{
      const portal=m.pose.key==='fissure';
      const k=gate(t,-1.16,-.55,.04,.38);
      const x=portal?(m.pose.lockX??h.x):mix(m.x,h.x,.46);
      sun.position.set(x,portal?628:553+35*sin(t*4),-133);
      sun.scale.setScalar(k*(portal?.81:1));
      sun.rotation.set(.09*sin(t*6),.13*cos(t*5),-.32*h.face);
      orbit.rotation.set(.12,.21*sin(3*t),-2.4*t);
      pieces.forEach((v,i)=>{
        const a=i*tau/13+t,r=137+15*sin(5*i);
        v.position.set(r*cos(a),r*sin(a),39*sin(a*1.9));v.rotation.set(t*5,i+t*8,0)
      });
      flares.forEach((v,i)=>v.rotation.z=t*1.62+.072*sin(i+12*t));
      drake.eyePoint.getWorldPosition(from);
      dy.subVectors(sun.position,from);ray.position.lerpVectors(from,sun.position,.5);
      ray.scale.set(k,dy.length(),k);
      ray.quaternion.setFromUnitVectors(up,dy.normalize());
    }
  }

  const casts=[
    ['spike','shards',crystals],['gale','storm',whirlwind],['bolt','burst',fireball],
    ['fang','claw',sabres],['tide','column',breaker],['eclipse','fissure',eclipse]
  ];
  let active;
  function update(scene,cam,h,m,suit,drake){
    if(active)active.visible=false;
    if(!T||!cam||cam.cast>.18||(typeof reduced!=='undefined'&&reduced))return;
    const {kind,key,impactTime:t,solved}=m.pose;
    if(!(t>-1.16&&t<.42)||!casts[kind]||solved&&(key==='fang'||key==='eclipse'))return;
    const [a,b,build]=casts[kind];
    if(key!==a&&key!==b)return;
    if(!pool[kind]){
      const root=group(scene);
      pool[kind]={root,draw:build(root)}
    }
    const {root,draw}=pool[kind];
    if(root.parent!==scene)scene.add(root);
    active=root;root.visible=true;
    draw(t,h,m,drake);
    return true
  }
  return {update}
})();
