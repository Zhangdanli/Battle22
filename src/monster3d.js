// Articulated machine beasts. Local joint axes sit at actual bearings, Y up, +Z camera side.
(() => {
  'use strict';
  window.createMonster3D = function createMonster3D(kind=0) {
    const T=window.THREE, V=(...p)=>new T.Vector3(...p);
    const winged=kind===1, king=kind===2;
    const metal=(color,roughness=.31,metalness=.62)=>new T.MeshStandardMaterial({color,metalness,roughness,flatShading:true});
    const dark=metal(0x131829,.42,.54), frame=metal(0x43536b,.33,.71),
      steel=metal(0xbfcfdd,.25,.68), trim=metal(king?0xffb331:winged?0xd3fbff:0xaa9ad9,.24),
      shell=metal([0x553297,0x078c84,0xb12714,0xff9c03,0x10509c,0x4d2839][kind],.28,.55),
      deep=metal([0x241845,0x093451,0x471321,0x201e27,0x071c4f,0x741620][kind],.35,.64),
      spark=new T.MeshBasicMaterial({color:[0xe33cff,0x15ffda,0xff4b05,0x4dfaff,0x00cfff,0xff330a][kind]}),
      core=new T.MeshBasicMaterial({color:[0xffc8ff,0xdaffff,0xffe276,0xfaffff,0xd6faff,0xffc636][kind]}),
      eye=new T.MeshBasicMaterial({color:[0xff333b,0xffbd0b,0xffd721,0x75faff,0x45fcff,0xff3300][kind]});
    const sides=[-1,1], pi=Math.PI;
    spark.name='plasma';
    // Preserve the saturated plasma highlights through the arena's filmic pass.
    for(const m of [core,spark,eye])m.toneMapped=false;
    function joint(parent,x=0,y=0,z=0) {
      const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
    }
    function mesh(g,geom,m) {
      const part=new T.Mesh(geom,m);g.add(part);return part;
    }
    // Chamfered castings with a faceted ridge. Both faces have real bevels, no decals.
    function plate(g,m,z,depth,points,bevel=.17,rise=.13) {
      const n=points.length/2, v=[];
      let area=0,cx=0,cy=0;
      for(let i=0;i<n;i++) {
        const x=points[2*i],y=points[2*i+1],j=2*((i+1)%n);
        area+=x*points[j+1]-y*points[j];cx+=x;cy+=y;
      }
      cx/=n;cy/=n;
      const ring=(i,d,s)=>{
        const j=(area>=0?i%n:(n-i)%n)*2;
        return [cx+(points[j]-cx)*s,cy+(points[j+1]-cy)*s,z+d*depth];
      };
      for(let i=0;i<n;i++) {
        const a=ring(i,-.29,1),b=ring(i+1,-.29,1),c=ring(i+1,.29,1),d=ring(i,.29,1);
        const e=ring(i,.5,1-bevel),f=ring(i+1,.5,1-bevel);
        const h=ring(i,-.5,1-bevel),j=ring(i+1,-.5,1-bevel);
        v.push(...a,...b,...c,...a,...c,...d,...d,...c,...f,...d,...f,...e,...a,...h,...j,...a,...j,...b,
          ...e,...f,cx,cy,z+depth*(.5+rise),...j,...h,cx,cy,z-depth*(.5+rise));
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.computeVertexNormals();
      return mesh(g,geo,m);
    }
    function rod(g,m,a,b,r,end=r,n=8) {
      const start=V(...a),v=V(...b).sub(start);
      const part=mesh(g,new T.CylinderGeometry(end,r,v.length(),n,1,false),m);
      part.position.copy(start).addScaledVector(v,.5);
      part.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return part;
    }
    function bearing(g,x,y,z,r,lit=false) {
      const s=z<0?-1:1;
      const disk=(m,d,rr,dep)=>rod(g,m,[x,y,z+s*d],[x,y,z+s*(d+dep)],rr,rr,12);
      disk(dark,-4,r,7);disk(frame,3,r*.87,2);disk(dark,5,r*.71,1.2);
      if(lit) {
        disk(spark,6.2,r*.61,1.2);disk(dark,7.4,r*.46,1);
        disk(core,8.4,r*.21,.6);
      } else disk(steel,6.2,r*.37,1.6);
      if(r>13)for(let j=0;j<6;j++){
        const a=pi*j/3,xx=x+r*.79*Math.cos(a),yy=y+r*.79*Math.sin(a);
        rod(g,steel,[xx,yy,z+s*5],[xx,yy,z+s*6],r*.061,r*.06,5);
      }
    }
    function blade(g,m,x,y,z,X,Y,Z,w,edge=false) {
      const a=V(x,y,z),b=V(X,Y,Z),d=b.clone().sub(a);
      const perp=V(-d.y,d.x,0).normalize().multiplyScalar(w);
      const side=d.clone().cross(perp).normalize().multiplyScalar(.62*w);
      const c=a.clone().lerp(b,.26);
      const pts=[perp,side,perp.clone().negate(),side.clone().negate()].map(p=>c.clone().add(p));
      const verts=[];
      for(let i=0;i<4;i++) {
        const p=pts[i],q=pts[(i+1)%4];
        verts.push(...p.toArray(),...q.toArray(),...b.toArray(),...q.toArray(),...p.toArray(),...a.toArray());
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();mesh(g,geo,m);
      if(edge) {
        const st=pts[1].clone().lerp(b,.02);
        rod(g,spark,st.toArray(),b.toArray(),Math.min(w*.32,3.4),.1,4);
      }
    }
    const root=new T.Group(),rig=joint(root);
    // A beveled shell lofted around a longitudinal X axis. Each section specifies
    // its center height, radius in Y and half beam, from bow to stern.
    function keel(g,m,sections,n=10) {
      const verts=[];
      let prev;
      for(const [x,y,r,w] of sections) {
        const row=Array.from({length:n},(_,i)=>{
          const a=(i+.5)*2*pi/n;
          return [x,y+r*Math.cos(a),w*Math.sin(a)];
        });
        if(prev)for(let i=0;i<n;i++){
          const j=(i+1)%n;
          verts.push(...prev[i],...prev[j],...row[j],...prev[i],...row[j],...row[i]);
        }
        prev=row;
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();
      return mesh(g,geo,m);
    }
    // Segments point down local +X. The anchors stay on the mechanism as it flexes.
    function connect(node,x,y,u,v,length){
      node.position.x=x;node.position.y=y;
      node.rotation.z=Math.atan2(v-y,u-x);
      node.scale.x=Math.hypot(u-x,v-y)/length;
    }
    function chargeLevel(w,f,r,b) {
      spark.color.setHex([0x57edff,0x17dfff,0xff310b][kind-3]).lerp(core.color,Math.min(.82,w*.28+f*.35+r*.09+.06+.05*b));
    }
    // All channels are sampled from battle time. Preserve the showcase pose when leaving a fight.
    const rest={key:'',idle:0,load:0,strike:0,returning:0,kick:0,flinch:0,stagger:0};
    function ease(x){
      x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);
    }
    function pulse(x,start,peak,end){
      return x<peak?ease((x-start)/(peak-start)):ease((end-x)/(end-peak));
    }
    function motion(pose){
      if(!pose.combat)return rest;
      const {key='',attack,wind=0,fire=0,sad=0,impactTime=99,hitAge=99,ultTime=99}=pose;
      // Wave and projectile attacks leave the body before they reach the player.
      const volley=attack==='burst',beam=attack==='inferno';
      const lead=attack==='quake'?.72:volley||attack==='bolt'?.70:
        key==='dive'||attack==='rush'?0:beam?.12:.22;
      const u=impactTime+lead;
      const load=pulse(u,-.79,-.22,-.015)*ease(Math.sqrt(wind)*3.3);
      // A perfect interrupt ends the telegraph immediately. Don't throw a fresh punch on that frame.
      const interrupted=impactTime>=0&&pose.wind===0&&(attack==='rush'&&pose.lunge===0||beam);
      const strike=interrupted?0:pulse(u,-.23,0,.29+lead*.39);
      const returning=pulse(u,.07,.23+lead*.35,.44+lead*.86);
      const kick=volley?pulse(u,-.1,0,.14)+pulse(u,.14,.24,.38)+pulse(u,.38,.48,.62):0;
      // The head snaps back first. The heavier torso follows and rocks past centre.
      const shock=ultTime>=0&&ultTime<2.2?1.42:1;
      const flinch=(pulse(hitAge,-.03,.045,.19)-.25*pulse(hitAge,.16,.23,.34))*shock;
      const stagger=(pulse(hitAge,0,.10,.29)-.28*pulse(hitAge,.23,.32,.46))*shock;
      const idle=(1-Math.max(wind,fire,load,strike))*(1-sad);
      return {key,idle,load,strike,returning,kick,flinch,stagger};
    }
    function signals(pose){
      const {time:t=0,wind:w=0,hit:h=0,fire:f=0,sad:d=0,rage:r=0,step:s=0,
        lunge:l=0,leap:j=0,smash:q=0,phase=0,attack:a=''}=pose;
      const dive=Math.max(j,a==='meteor'||a==='storm'?f*.7:0);
      const strike=Math.max(q,a==='quake'?f*.76:0);
      const rush=Math.max(l,a==='rush'?f*.57:0);
      const roar=f*(a==='inferno'?1:a==='bolt'||a==='burst'?.85:.58);
      const burst=a==='burst'?Math.sin(t*28)*f:0;
      const b=Math.sin(t*3.7+phase*.42);
      chargeLevel(w,f,r,b);
      return {t,w,h,f,d,r,s,j:dive,q:strike,l:rush,roar,burst,b};
    }

    if(kind===3) {
      // Amber pursuit cat. Elbows bend aft, stifles forward, paws plant in a diagonal gait.
      const trunk=joint(rig,2,145),neck=joint(trunk,-75,18),head=joint(neck,-47,-5);
      const jaw=joint(head,-5,-10),muzzle=joint(head,-73,-22),eyePoint=joint(head,-40,9,46);
      const legs=[],tail=[],ears=[],aux=[];
      const amber=metal(0xffb70c,.26,.48),bone=metal(0xfff6d4,.22);
      keel(trunk,dark,[[-116,3,1,1],[-92,3,49,41],[-54,17,55,48],[8,8,32,34],[69,8,46,38],[103,2,40,41],[128,8,1,1]]);
      for(let i=0;i<6;i++){
        const x=-80+i*32,y=49+11*Math.cos(i*1.35);
        plate(trunk,shell,0,75-16*Math.sin(i*.6),[x-23,y-25,x-16,y-2,x+9,y+6,x+28,y-6,x+11,y-31,x-13,y-38]);
        const z=39-9*Math.sin(i*.6);
        plate(trunk,deep,z,10,[x-10,y+1,x+6,y+4,x-11,y-20,x-20,y-22]);
        plate(trunk,amber,z,12,[x+9,y+4,x+22,y-11,x+11,y-41,x-12,y-54,x-2,y-20]);
      }
      for(const s of sides) {
        rod(trunk,frame,[-58,-12,36*s],[76,-4,36*s],6);
        rod(trunk,spark,[-32,-8,41*s],[49,-3,41*s],1.7);
        for(let i=0;i<4;i++){
          const x=-26+i*22;
          blade(trunk,deep,x,38,39*s,x-17,2,45*s,7);
        }
        for(let i=0;i<4;i++) {
          const y=52-i*20;
          blade(neck,i%2?amber:deep,-32,y,26*s,54-i*5,y+45-9*i,53*s,18,i===0);
        }
      }
      plate(neck,deep,0,73,[-74,7,-48,42,-4,64,39,48,18,-21,-29,-46,-52,-26]);
      for(let i=0;i<4;i++){
        const x=-36+i*19;
        blade(neck,amber,x,42,0,x+53,99-i*5,0,15,true);
      }
      // Brow, feline muzzle, shearing jaw and paired long upper canines.
      plate(head,dark,0,71,[-71,-15,-46,26,-11,45,20,35,28,-1,-4,-29,-49,-24]);
      plate(head,shell,0,60,[-72,-8,-56,13,-39,35,7,45,9,29,-36,8,-49,-8]);
      plate(head,steel,0,55,[-80,-14,-70,0,-52,3,-30,-10,-57,-20,-74,-21]);
      plate(head,dark,0,36,[-84,-8,-77,0,-68,-1,-67,-10,-77,-16]);
      plate(jaw,deep,0,40,[-69,-15,-22,-17,-3,0,5,-11,-18,-29,-59,-28]);
      plate(jaw,bone,0,45,[-69,-15,-42,-17,-31,-27,-58,-26]);
      for(const s of sides) {
        const ear=joint(head,4,30,24*s);ears.push(ear);
        plate(ear,amber,0,21,[-20,-3,-3,28,18,39,15,11,7,-4]);
        plate(ear,dark,9,7,[-12,4,12,30,7,6]);
        plate(head,amber,33*s,14,[-57,13,-31,38,20,35,5,14,-22,4]);
        plate(head,dark,40*s,6,[-58,9,-36,17,6,26,-20,3,-41,-1]);
        plate(head,spark,44*s,2,[-54,9,-20,18,-39,4]);
        rod(head,core,[-47,8,46*s],[-26,15,46*s],1.8,.5);
        plate(head,shell,s*38,14,[-42,-2,0,15,33,12,8,-17,-16,-34]);
        for(let i=0;i<3;i++){
          const x=-22+i*13;
          blade(head,dark,x,6+i*3,46*s,x+15,-22+i*7,48*s,5.6);
        }
        blade(head,steel,-34,-8,32*s,0,-50,51*s,11);
        plate(head,bone,26*s,13,[-63,-9,-46,-9,-44,-47,-31,-79,-55,-51]);
        rod(head,spark,[-60,-12,s*33],[-50,-46,s*33],1.8,.5,5);
        blade(head,bone,-67,-11,15*s,-59,-32,17*s,5);
        for(let i=0;i<4;i++)blade(jaw,steel,-54+i*9,-20,17*s,-54+i*9,-7,18*s,3.5);
        for(const front of [false,true]){
          const z=(front?41:39)*s,thigh=joint(rig,0,0,z),shin=joint(rig,0,0,z),foot=joint(rig,0,0,z);
          legs.push({s,front,thigh,shin,foot});
          if(front)aux.push(joint(foot,-42,1,0));
          rod(thigh,dark,[0,0,0],[72,0,0],31,18);
          plate(thigh,shell,0,44,[-26,-8,-19,-29,14,-35,68,-16,82,1,58,19,5,27,-19,17]);
          plate(thigh,amber,22,15,[-15,-18,28,-29,61,-8,54,7,1,19,-19,13]);
          for(let i=0;i<3;i++)blade(thigh,dark,17+i*11,-20+i*4,32,32+i*11,8,32,6);
          bearing(thigh,-1,0,29,17,true);
          rod(shin,frame,[0,0,0],[79,0,0],15,9);
          rod(shin,steel,[7,6,12],[73,5,9],4);
          plate(shin,shell,0,31,[3,-14,39,-16,74,-7,79,11,55,15,17,17]);
          plate(shin,deep,16,8,[7,-11,26,-14,55,6,19,13]);
          rod(shin,spark,[20,-6,21],[43,5,21],1.9,1.1,4);
          bearing(shin,0,0,17,11);
          plate(foot,deep,0,33,[-32,4,-6,18,11,13,17,-9,7,-16,-37,-16]);
          plate(foot,amber,0,36,[-29,6,-8,16,7,14,0,1,-21,-5]);
          for(let i=-1;i<=1;i++){
            plate(foot,frame,i*14,12,[-40,-9,-27,5,-9,0,-8,-16,-38,-16]);
            blade(foot,bone,-27,0,i*14,-52+6*i*i,-17,i*18,7);
          }
        }
      }
      let parent=trunk;
      for(let i=0;i<8;i++) {
        const seg=joint(parent,i?22:97,i?0:14),r=11-i*.63;
        rod(seg,deep,[0,0,0],[23,0,0],r,r*.87);
        rod(seg,i%2?amber:spark,[3,0,0],[i%2?16:6,0,0],r+1,r+1);
        tail.push(seg);parent=seg;
      }
      plate(parent,amber,0,17,[0,11,55,24,33,2,14,-6,-3,3]);
      plate(parent,deep,0,13,[30,14,24,-15,91,4,53,15]);
      plate(parent,spark,10,3,[10,11,45,20,24,3,15,1]);
      plate(parent,core,9,4,[40,11,25,-10,93,4,39,-1]);

      function update(pose={}){
        const {t,w,h,f,d,s,j,q,l,roar,burst,b}=signals(pose);
        const {key,idle,load,strike,returning,kick,flinch,stagger}=motion(pose);
        const pounce=key==='fang'?strike:0,snarl=key==='roar'?strike:0,arc=key==='spark'?strike:0;
        const stalk=key==='stalk'?strike:0,swipe=key==='claw'?strike:0;
        const run=Math.max(s,l), squat=26*w+(pose.combat?27:34)*q+40*d+16*load-13*snarl-21*pounce;
        const twist=.12*w-.095*j-.10*h+.12*q+.15*d+.073*load-.2*snarl-.15*pounce+.06*returning;
        const x=6+12*h-14*l+6*w+15*load-18*pounce-12*swipe+6*stagger;
        const y=143+4*b-squat+6*j+4*Math.sin(t*13)*run+4*idle*b;
        trunk.position.set(x,y,0);trunk.rotation.set(.16*stagger,.14*load-.19*stagger-.14*swipe,twist);
        rig.rotation.y=.23+.053*Math.sin(2*t)-.08*l;
        neck.rotation.z=-.06+.07*b-.22*roar+.16*l+.06*d-.23*snarl-.12*load-.27*arc-.18*flinch;
        head.rotation.z=.03-.26*w+.18*f-.14*h+.15*d+.04*burst+.13*stalk-.13*snarl-.08*returning;
        head.rotation.y=.12+.08*Math.cos(3*t)-.1*l+.24*flinch+.15*idle*Math.sin(t*2)-.17*kick;
        jaw.rotation.z=.08+.06*b+.48*roar+.19*l+.23*w+.45*snarl+.28*arc+.31*load-.33*pounce;
        ears.forEach((e,i)=>e.rotation.z=-.16-.12*Math.sin(4*t+i)-.28*h-.38*l-.41*load-.38*pounce+.26*returning);
        for(const {s:side,front,thigh,shin,foot} of legs){
          const dir=front?-1:1, gait=t*9+(dir*side<0?pi:0),u=dir*76;
          const X=x+u*Math.cos(twist),Y=y+u*Math.sin(twist)+(front?6:0);
          // Alternate left and right slashes, extend both paws at the apex of the pounce.
          const rake=front&&kick?kick*ease(.5+side*Math.cos((pose.impactTime+.7)*pi/.24)*.5):0;
          const reach=front?pounce+stalk*.63+rake:0;
          const toe=u+side*29+run*31*Math.cos(gait)+dir*(l*24+j*15)-64*reach+(front?9:-21)*load
            -(front&&side>0?47*pounce:0);
          const rise=17+Math.max(0,Math.sin(gait))*run*24+j*(front?38:22)+59*reach+(front?21:0)*swipe;
          const dx=toe-X,dy=rise-Y,dist=Math.max(1,Math.hypot(dx,dy));
          const bend=Math.sqrt(Math.max(90,77*77-dist*dist/4));
          const kx=(toe+X)*.5+dir*dy*bend/dist;
          const ky=Math.max(pose.combat?17:-Infinity,(rise+Y)*.5-dir*dx*bend/dist);
          connect(thigh,X,Y,kx,ky,72);connect(shin,kx,ky,toe,rise,79);
          foot.position.set(toe,rise,side*(front?41:39));foot.rotation.z=-.24*j-.08*run*Math.max(0,Math.sin(gait))-.51*reach;
        }
        tail.forEach((seg,i)=>{
          seg.rotation.z=(i===0?.19:.34)+.09*Math.sin(t*4-i*.47)+.041*w+.028*l+.075*d
            +.071*load-.22*pounce-.14*arc-.08*kick+.054*returning;
          seg.rotation.y=(.09+.075*idle)*Math.sin(t*3.8-i*.61)+.08*stagger-.1*snarl;
        });
      }
      update();return {root,update,muzzle,eyePoint,aux};
    }
    if(kind===4) {
      const whale=joint(rig,-38,189),jaw=joint(whale,-8,-6),fins=[],tail=[],aux=[];
      const eyePoint=joint(whale,-84,8,72),muzzle=joint(whale,-165,-13);
      // The blunt bow and expandable throat are independent watertight shells.
      keel(whale,deep,[[-164,2,1,1],[-148,26,34,52],[-112,34,50,69],[-40,34,54,73],[39,5,61,54],[99,4,30,32],[114,6,0,0]],16);
      keel(jaw,steel,[[-154,-8,0,0],[-131,-20,22,48],[-84,-28,33,66],[-34,-26,38,64],[27,-23,26,42],[64,-12,0,0]],14);
      rod(whale,dark,[12,-12,0],[-47,-12,0],21,17);
      rod(whale,spark,[-47,-12,0],[-67,-12,0],17,15);
      rod(whale,core,[-67,-12,0],[-76,-12,0],14,8);
      for(let i=0;i<5;i++){
        const x=-118+i*16;
        rod(jaw,frame,[x,-30,62],[x+21,-56,39],2.5,2);
        rod(jaw,deep,[x+2,-27,62],[x+23,-55,40],1.6,1);
      }
      plate(jaw,dark,0,97,[-153,-8,-131,4,8,9,27,-7,-105,-29]);
      plate(whale,shell,0,89,[-151,23,-128,72,-71,91,10,84,45,38,-96,47]);
      plate(whale,deep,0,32,[-43,76,9,118,62,130,34,96,21,64]);
      blade(whale,shell,-30,80,15,61,130,15,9,true);
      for(const s of sides){
        plate(whale,shell,s*56,22,[-149,23,-125,56,-73,75,-8,68,41,22,-18,-19,-95,2]);
        plate(whale,frame,s*66,14,[-152,9,-77,19,-24,43,-55,3,-106,-5]);
        plate(whale,dark,s*74,7,[-124,13,-62,24,-28,35,-54,8,-98,1]);
        plate(whale,spark,s*78,2,[-123,11,-79,17,-40,28,-64,13,-99,6]);
        bearing(whale,-83,13,s*79,10,true);
        for(let i=0;i<7;i++){
          const x=-128+16*i,z=s*(49+15*Math.sin(i*.43));
          rod(jaw,frame,[x,-10,z],[x+14,-44-i*2,z*.68],4,2);
          rod(whale,core,[x,3,z],[x,-15,z],2,1);
          rod(jaw,spark,[x+3,-16,z],[x+14,-37,z*.83],1.8);
        }
        plate(jaw,shell,s*53,15,[-152,-8,-108,-13,-11,-16,-28,-28,-119,-31]);
        rod(jaw,spark,[-150,-9,s*60],[-48,-20,s*64],2.3);
        for(let i=0;i<4;i++){
          const x=4+21*i,z=s*(55-i*7);
          plate(whale,shell,z,16,[x-15,36,x+9,55-i*6,x+31,20,x+9,-32,x-4,-25]);
          rod(whale,spark,[x+19,21,z+s*10],[x+6,-14,z+s*10],2.6);
        }
        const fin=joint(whale,-16,4,70*s);
        fins.push({fin,s});aux.push(joint(fin,143,-117,60*s));
        plate(fin,deep,s*21,35,[-21,3,26,18,86,-24,143,-117,59,-81,-4,-35]);
        for(let i=0;i<4;i++){
          const x=15-i*9,X=165-i*14,Y=-96-i*17,z=s*(33+i*5);
          plate(fin,i%2?deep:shell,z,13,[x,4-i*8,63-i*7,-1-i*16,X,Y,56-i*6,-37-i*14]);
          blade(fin,steel,x,-i*9,z+s*8,X,Y,z+s*12,7,true);
        }
        bearing(fin,0,0,52,22,true);
      }
      let prior=whale;
      for(let i=0;i<5;i++){
        const seg=joint(prior,i?21:91,i?0:4),r=36-i*5;
        rod(seg,deep,[0,0,0],[23,0,0],r,r-4,12);
        rod(seg,shell,[2,0,0],[14,0,0],r+2,r);
        rod(seg,spark,[15,0,0],[18,0,0],r-1,r-2);
        prior=seg;tail.push(seg);
      }
      for(const s of sides){
        plate(prior,deep,14*s,26,[0,0,17,25*s,84,85*s,71,28*s,40,0]);
        plate(prior,shell,26*s,14,[22,17*s,84,84*s,52,25*s,30,10*s]);
        blade(prior,steel,10,10*s,33*s,88,88*s,37*s,8,true);
      }
      function update(pose={}){
        const {t,w,h,f,d,j,q,l,roar,b,burst}=signals(pose);
        const {key,idle,load,strike,returning,kick,flinch,stagger}=motion(pose);
        const bite=key==='drown'?strike:0,inhale=key==='drown'?load:0;
        const wave=key==='tide'?strike:0,jet=key==='column'?strike:0,sonar=key==='sonar'?strike:0;
        const roll=.09*idle*Math.sin(t*2.28-.6)+.22*stagger-.18*load+.21*bite-.1*wave;
        rig.scale.set(.90,.95,1);rig.rotation.y=.17+.08*Math.sin(t*1.6);
        whale.position.set(-38-17*l+8*h+14*load-22*bite+12*sonar,
          193+11*Math.sin(t*2.28)+8*w-23*q-24*d+16*load-14*wave+14*returning+10*idle*b,0);
        whale.rotation.z=.06*Math.sin(t*2.28+.8)-.17*w+.16*l+.19*q-.1*h+.13*d
          -.14*load+.18*wave-.22*jet-.11*sonar+.12*bite-.08*returning;
        whale.rotation.x=roll;
        whale.rotation.y=.16*load-.21*stagger+.11*kick-.17*bite;
        jaw.rotation.z=.014+.025*(1+b)+.16*w+.32*roar+.045*burst+.11*j
          +.15*load+.28*inhale-.28*bite+.19*sonar+.16*jet+.12*kick+.14*flinch+.08*idle*(1+b);
        fins.forEach(({fin,s})=>{
          fin.rotation.z=(s===1?-.02:1.50)+.15*Math.cos(t*2.28)+.14*w-.17*l+.11*h
            +.61*load-.23*wave+.48*jet+.22*bite+.36*kick+.29*returning+.25*s*flinch+.11*idle;
          fin.rotation.x=s*(.31+.33*Math.sin(t*2.28)+.34*j+.28*load-.41*wave-.46*bite+.22*sonar);
          fin.rotation.y=s*(.16+.33*inhale-.42*bite+.49*kick+.12*idle*Math.cos(2*t));
        });
        tail.forEach((seg,i)=>{
          const bend=.16*load-.2*wave-.14*bite+.18*jet+.12*returning+.075*sonar;
          seg.rotation.z=(.116+.043*idle)*Math.sin(t*3-i*.61)-.023*d+.014*w+bend*(1-i*.08)+.052*stagger;
          seg.rotation.x=.085*Math.sin(t*2.6-i*.55)+.13*kick-.08*load+.08*wave;
          seg.rotation.y=.11*roll+.06*idle*Math.sin(t*1.8-i*.5)-.16*stagger;
        });
      }
      update();return {root,update,muzzle,eyePoint,aux};
    }
    if(kind===5) {
      const torso=joint(rig,0,174),mask=joint(torso,-53,85,18),arms=[],legs=[],rocks=[],aux=[];
      const eyePoint=joint(mask,-29,2,47),muzzle=joint(mask,-45,1,41);
      const gold=metal(0xffb341,.24,.71),obsidian=metal(0x272339,.48,.37);
      function rock(g,x,y,z,r,m=obsidian,seed=0) {
        const part=mesh(g,new T.DodecahedronGeometry(r,0),m);
        part.position.set(x,y,z);part.rotation.set(.2+seed,.7*seed,.1*seed);return part;
      }
      rock(torso,4,26,0,80,dark);
      rock(torso,-21,48,4,66,spark);
      for(const s of sides){
        plate(torso,obsidian,s*42,44,[-91,67,-30,96,43,73,73,25,24,-27,-61,-13]);
        for(let i=0;i<3;i++){
          const y=i*27;
          plate(torso,i===2?frame:dark,s*66,17,[-64,y,-31,y-16,28,y,49,y+21,-4,y+26]);
          rod(torso,spark,[-54,y-2,75*s],[-26,y-12,75*s],3);
          rod(torso,core,[-24,y-12,75*s],[23,y,75*s],2);
        }
        const shoulder=joint(torso,s*72,56,s*61),arm=joint(shoulder,-11,-61),hand=joint(arm,-11,-63);
        arms.push({s,shoulder,arm,hand});aux.push(joint(hand,-40,-16,0));
        rock(shoulder,0,1,0,51,deep,s);
        rock(shoulder,6,10,0,48,obsidian);
        for(let j=0;j<3;j++){
          const x=j*31-34;
          plate(shoulder,j===1?frame:dark,31,32,[x-15,33,x,52+9*j,x+16,21,x+10,-31,x-11,-23]);
          rod(shoulder,spark,[x+12,-24,46],[x+16,26,46],2.7);
          blade(shoulder,gold,x,23,0,x+16,70+12*j,7,11);
        }
        rod(shoulder,deep,[0,0,0],[-11,-64,0],23,18);
        rod(arm,spark,[0,0,0],[-11,-70,0],19,27);
        plate(arm,dark,0,74,[-42,13,22,10,42,-47,18,-79,-48,-65]);
        for(let j=0;j<3;j++){
          const y=-20*j;
          plate(arm,j===2?gold:obsidian,35,14,[-39,y+13,23,y+8,39,y-14,6,y-7,-34,y-16]);
          rod(arm,spark,[-32,y+7,43],[-14,y-3,43],2);
        }
        rock(hand,0,-15,0,42,dark);
        for(let j=0;j<4;j++){
          const z=j*20-28;
          plate(hand,obsidian,z,18,[-46,1,-21,11,21,-10,24,-39,-21,-56,-48,-31]);
          rod(hand,gold,[-37,-2,z],[-41,-27,z],7);
        }
        const leg=joint(rig,54*s,104,32*s);
        legs.push({leg,s});
        rod(leg,dark,[0,-81,0],[0,49,0],29,24);
        rock(leg,0,20,0,36,obsidian);
        plate(leg,obsidian,0,64,[-42,-9,-18,6,39,-8,24,-78,-28,-77]);
        for(let j=0;j<3;j++) {
          const y=-13-18*j;
          plate(leg,j===2?gold:dark,32,15,[-33,y+6,22,y+9,36,y-5,-12,y-13]);
          rod(leg,spark,[-21,y,41],[-2,y-6,41],2);
        }
        plate(leg,dark,0,73,[-67,-104,-64,-84,-18,-64,27,-71,43,-104]);
      }
      for(const {s,hand,arm} of arms){
        plate(hand,gold,41,10,[-46,0,-15,-4,14,-24,-12,-47,-38,-33]);
        plate(hand,dark,48,9,[-42,-7,-18,-10,5,-25,-14,-39,-30,-32]);
        plate(hand,spark,54,6,[-35,-12,-22,-15,-7,-27,-14,-31,-28,-26]);
        rod(hand,core,[-28,-18,58],[-14,-26,58],1.5);
        rod(arm,spark,[-30,2,44],[-9,-19,47],1.4,2.2);
        rod(arm,spark,[-9,-19,47],[-17,-28,47],2.1,1.8);
        rod(arm,spark,[-17,-28,47],[-4,-47,47],1.8,1.3);
      }
      for(let i=0;i<3;i++){
        const x=-24+20*i;
        blade(torso,gold,x,82,-17,x+26,170-12*i,-18,12);
      }
      plate(mask,obsidian,0,77,[-49,5,-30,42,27,45,48,5,20,-36,-32,-39]);
      mask.rotation.y=-.56;
      for(let i=0;i<12;i++){
        const a=i*pi/6;
        const pt=(r,v)=>[-25+r*Math.cos(a+v),3+r*Math.sin(a+v)];
        plate(mask,i%3===0?gold:frame,38,12,[...pt(27,-.22),...pt(42,-.22),...pt(41,.19),...pt(27,.2)]);
      }
      for(const [z,r,m] of [[39,28,dark],[44,24,spark],[49,18,core],[54,12,eye]])rod(mask,m,[-25,3,z],[-25,3,z+5],r,r,16);
      plate(mask,dark,61,4,[-25,19,-20,3,-25,-13,-30,3]);
      for(let i=0;i<10;i++){
        const node=joint(torso);
        rock(node,0,0,0,10+9*Math.abs(Math.sin(i*2)),i%3?obsidian:gold,i);
        blade(node,spark,0,2,8,-4,-22,9,3);
        rocks.push(node);
      }
      function update(pose={}){
        const {t,w,h,f,d,s,j,q,l,roar,b}=signals(pose);
        const {key,idle,load,strike,returning,kick,flinch,stagger}=motion(pose);
        const windup=key==='crush'?load:0,slam=key==='crush'?strike:0;
        const punch=key==='knuckle'?strike:0,aim=key==='knuckle'?load:0;
        const beam=key==='eclipse'?strike:0,rend=key==='fissure'?strike:0;
        rig.rotation.y=.21+.04*b+.07*l;rig.scale.x=.87;rig.position.x=16;
        torso.position.set(-14*l+8*h+12*load-24*punch-13*slam,
          171+b*5-31*d-17*q-9*w+21*windup-14*slam-9*aim+10*returning+4*idle*b,0);
        torso.rotation.z=.09*l+.12*d-.08*w-.12*windup+.13*slam+.11*punch-.13*stagger;
        torso.rotation.y=.085*idle*Math.sin(t*2.1)-.28*stagger+.27*aim-.18*punch+.17*beam;
        torso.rotation.x=.12*stagger+.09*aim-.13*punch;
        mask.rotation.y=-.56+.11*Math.sin(t*2.1)+.1*f+.23*flinch-.19*aim+.27*punch-.17*beam;
        mask.rotation.z=.06*b-.17*w+.11*roar+.29*d+.18*load-.19*flinch+.11*beam-.15*rend;
        arms.forEach(({s:side,shoulder,arm,hand})=>{
          // Straighten the elbows as the fists descend. Keep the rear arm as counterweight on a jab.
          const jab=side<0?punch:0,guard=side>0?punch:0;
          const swing=.09*side-.21+.15*b*side+.28*w-.50*l-.17*roar-.47*j+.12*q
            -1.95*windup+.56*guard-.59*side*aim-.77*rend-.48*kick-.28*returning+.24*side*stagger;
          shoulder.rotation.z=swing*(1-slam-jab)-.21*slam-1.38*jab;
          shoulder.rotation.x=-side*(.14*idle+.29*load+.45*beam+.18*stagger);
          const curl=-.34+.11*side-.55*w-.68*roar-.11*h-.34*q
            +.29*windup+.34*guard-.26*rend-.22*kick+.14*idle*Math.sin(2*t+side);
          arm.rotation.z=curl*(1-slam-jab)-.07*slam+.19*jab;
          hand.rotation.z=.08*b-.26*f+.56*windup+.16*slam+1.14*jab-.46*aim+.28*returning-.16*flinch;
        });
        legs.forEach(({leg,s:side})=>{leg.position.y=104+Math.max(0,side*Math.sin(t*6))*s*22+15*j});
        rocks.forEach((node,i)=>{
          const a=i*pi*.2+t*.55+.72*load+1.78*beam+.64*rend-.28*stagger;
          const spread=1-.26*load+.26*strike+.17*kick+.21*flinch;
          node.position.set(168*spread*Math.cos(a),49+74*spread*Math.sin(a)+10*Math.sin(t*3+i)
            +34*windup-54*slam+34*rend,(44+41*beam+27*load)*Math.sin(a));
          node.rotation.z=i+t*.89+load+1.3*strike;
        });
      }
      update();return {root,update,muzzle,eyePoint,aux};
    }
    if(kind===0) {
      const hull=joint(rig,14,110),legs=[],clamps=[],links=[];
      // Eight independent outriggers around the low, interlocking abdominal casing.
      plate(hull,dark,0,89,[-110,18,-61,46,49,42,108,16,69,-28,-72,-32]);
      for(let i=0;i<5;i++){
        const x=-66+i*31,y=47-(i-1.4)**2*3.1;
        plate(hull,i%2?deep:shell,0,95-i*5,[x-29,y-48,x-20,y-9,x+7,y+6,x+26,y-8,x+20,y-39,x+4,y-58]);
        plate(hull,shell,41-i*2,13,[x-16,y-41,x-21,y-13,x,y+4,x+13,y-3,x+5,y-32]);
        blade(hull,deep,x-11,y-12,6,x+20,y+32-i*3,3,13,true);
        blade(hull,shell,x-12,y-18,29,x+21,y+20-i*3,37,9,true);
      }
      const face=joint(hull,-82,35);
      plate(hull,deep,0,61,[-107,38,-56,51,-34,6,-64,-6,-103,-7]);
      plate(face,dark,0,69,[-53,-12,-44,17,-23,26,20,11,19,-25,-25,-30]);
      plate(face,shell,0,70,[-54,6,-38,27,8,30,26,19,-4,8,-42,0]);
      for(const s of sides) {
        plate(face,frame,s*32,13,[-37,-8,-5,-3,15,14,4,-12,-11,-27,-35,-25]);
        plate(face,shell,s*32,15,[-48,6,-25,26,14,37,5,17,-30,6]);
        plate(face,dark,s*39,7,[-51,4,-32,12,6,20,-11,0,-39,-11]);
        plate(face,eye,s*43,3,[-48,4,-30,-5,-4,13,-31,6]);
        blade(face,deep,-36,17,38*s,18,41,48*s,9,true);
        rod(face,core,[-42,2,s*46],[-16,7,s*46],2.2,.7);
        blade(face,steel,-41,-9,s*21,-64,-36,s*14,8,true);
        blade(face,deep,-20,-15,s*27,-53,-43,s*26,11,true);
        for(let i=0;i<4;i++){
          const x=-44+i*40,y=-13,dir=i<2?-1:1,span=18+Math.abs(i-1.5)*19;
          const hip=joint(hull,x,y,s*38),knee=joint(hip,dir*span,24,29*s);
          legs.push({s,i,hip,knee,dir,span});
          rod(hip,dark,[0,0,0],[dir*span,24,29*s],15,12);
          rod(hip,steel,[0,6,8*s],[dir*span,35,32*s],4);
          plate(hip,deep,19*s,35,[-9,-7,dir*span-11,26,dir*span+2,41,dir*span+12,14,7,-7]);
          const a=dir*(i===1||i===2?8:24);
          rod(knee,frame,[0,0,0],[a,-71,8*s],13,8);
          plate(knee,shell,0,26,[-15,7,6,15,17,-6,a+8,-65,a-10,-60]);
          plate(knee,dark,12,7,[-11,0,5,3,a+6,-47,a-7,-57]);
          rod(knee,spark,[1,-10,16],[a-1,-47,16],2.4,.7);
          bearing(knee,0,0,14,11);
          blade(knee,steel,a,-55,s*8,a+dir*17,-121,s*18,10);
          blade(knee,deep,a-4,-46,s*4,a+dir*11,-95,s*10,12,true);
          blade(knee,frame,0,0,s*3,dir*13,29,s*7,7);
        }
        // Opposing cutting edges rotate around the main pin on each pincer.
        const fore=joint(hull,-63,-8,50*s),hand=joint(fore,-62,4,31*s),finger=joint(hand,-19,2,0);
        clamps.push({s,fore,hand,finger});
        rod(fore,dark,[0,0,0],[-60,3,s*32],15,17);
        rod(fore,steel,[-5,14,0],[-59,19,s*34],5);
        plate(fore,shell,18*s,34,[15,11,-19,21,-49,8,-51,-10,-16,-18,4,-11]);
        bearing(fore,0,0,s*20,13,true);
        plate(hand,deep,0,42,[19,8,-18,29,-53,20,-63,-6,-42,-25,-6,-30,23,-14]);
        plate(hand,shell,13,26,[20,5,-9,25,-32,23,-52,5,-27,-22,9,-26]);
        plate(hand,frame,0,27,[-21,-7,-65,-18,-93,-14,-115,2,-89,-34,-42,-39,-15,-24]);
        plate(hand,shell,13,16,[-18,-19,-56,-20,-87,-22,-112,0,-81,-34,-40,-38]);
        blade(hand,steel,-81,-30,6,-117,8,0,8,true);
        for(let j=0;j<3;j++)blade(hand,steel,-48-j*13,-22,0,-52-j*14,-8,0,4);
        plate(finger,frame,0,30,[11,12,-31,41,-64,40,-92,14,-53,18,-22,-1,1,-13]);
        plate(finger,shell,13,11,[6,12,-32,44,-57,37,-82,23,-31,24]);
        blade(finger,steel,-53,36,6,-97,7,1,9,true);
        rod(finger,spark,[-22,20,19],[-58,30,20],2);
        bearing(hand,-19,2,25,20,true);
        for(let i=0;i<3;i++)blade(hand,shell,-11+i*9,14-i*6,14,9+i*10,47-i*9,19,7,true);
        if(s<0)hand.scale.setScalar(.84);
      }
      // A short, armored kinetic chain curves over the hull, ending in a venom injector.
      const joints=[[95,113],[149,132],[182,178],[186,232],[158,276],[113,304],[61,304],[17,282]];
      for(let i=0;i<joints.length-1;i++){
        const g=joint(rig),radius=22-i*1.2;links.push(g);
        rod(g,dark,[0,0,0],[50,0,0],radius,radius*.9);
        plate(g,i%2?deep:shell,0,radius*1.87,[-4,7,9,23,36,23,48,5,39,-radius,13,-radius-3]);
        plate(g,shell,radius*.9,9,[5,-4,10,16,30,18,43,0,34,-14,13,-16]);
        rod(g,spark,[9,-13,radius+3],[9,14,radius+3],2);
        blade(g,frame,15,-12,0,44,-33,0,8,true);
        rod(g,frame,[0,0,-16],[0,0,16],radius*.52);
      }
      const sting=joint(rig);
      plate(sting,deep,0,45,[-51,3,-25,27,6,27,24,3,9,-25,-14,-28,-39,-20]);
      plate(sting,shell,20,16,[-59,8,-29,31,7,21,13,-5,-21,-22,-50,-11]);
      blade(sting,shell,-12,17,5,11,49,9,10,true);
      blade(sting,deep,-26,14,6,-7,39,11,8,true);
      plate(sting,frame,0,27,[-60,11,-36,5,-38,-20,-68,-52,-70,-26]);
      blade(sting,steel,-54,-20,4,-80,-72,0,13,true);
      blade(sting,shell,-45,4,9,-74,30,0,8,true);
      bearing(sting,-17,0,26,16,true);
      for(let i=0;i<3;i++){
        const x=-46+i*31;
        plate(hull,frame,49,12,[x,25,x+24,36,x+28,24,x+13,5,x,11]);
        rod(hull,spark,[x+3,23,55],[x+23,31,55],1.8);
      }
      const eyePoint=joint(face,-34,4,46),muzzle=joint(sting,-80,-72);
      function update(pose={}){
        const {time:t=0,step=0,wind=0,fire=0,hit=0,lunge=0,leap=0,sad=0,smash=0,rage=0}=pose;
        const {key,idle,load,strike,returning,kick,flinch,stagger}=motion(pose);
        const pinch=key==='rush'?strike:0,slam=key==='spike'?strike:0;
        const stingShot=key==='needle'?strike:key==='salvo'?kick:0;
        const rain=key==='shards'?strike:0;
        const b=Math.sin(t*3),lift=3*b-10*wind-22*sad-11*smash-10*load-13*slam+6*returning+5*stagger;
        rig.rotation.y=.25+.04*Math.sin(t*2)+.05*hit;
        hull.position.y=110+lift;
        hull.rotation.y=.06*idle*Math.sin(3*t+.7)-.19*stagger+.1*load-.15*pinch;
        face.rotation.z=.05*b+.26*sad-.16*hit-.23*flinch+.16*load-.22*pinch+.16*slam;
        face.rotation.y=.15*idle*Math.sin(2*t)+.24*flinch;
        legs.forEach(({s,i,hip,knee,dir,span})=>{
          const phase=t*11+i*2.3+s*1.57,amplitude=.04+.27*step+.055*idle;
          hip.rotation.z=dir*(Math.sin(phase)*amplitude+.13*wind+.33*leap+.24*load-.2*strike+.1*s*stagger);
          knee.rotation.z=-hip.rotation.z+.21*step*Math.cos(phase)+.12*leap*dir;
          const reach=(i===1||i===2?25:41)*dir, tilt=knee.rotation.z+hip.rotation.z;
          const height=97+lift+24*Math.cos(hip.rotation.z)+span*dir*Math.sin(hip.rotation.z);
          knee.scale.y=(height+reach*Math.sin(tilt)-step*20*Math.max(0,Math.sin(phase)))/(121*Math.cos(tilt));
        });
        clamps.forEach(({s,fore,hand,finger})=>{
          const sweep=(s<0?.96:-.49)*pinch+(s<0?1.21:-.08)*slam;
          fore.rotation.z=(s<0?-1.08:.49)+.10*Math.sin(t*3.3+s)+.16*wind-.22*lunge-.14*sad
            +s*.11*idle*Math.sin(t*4)-.49*load+sweep-.23*returning-.32*stagger;
          fore.rotation.y=s*(.36*load-.38*pinch+.16*flinch);
          hand.rotation.z=(s<0?.28:-.39)-.25*wind+.37*lunge+.08*b-sweep*.6+.33*load+.11*s*returning;
          finger.rotation.z=-.23-.10*Math.sin(t*4.7+s)-.32*wind+.26*lunge+.13*sad
            -.28*load+.28*pinch+.25*slam+.11*idle*Math.sin(6*t+s);
        });
        let x,y;
        joints.forEach(([u,v],i)=>{
          const a=i/7,bend=a*a*(fire+.43*lunge);
          // Curl the last links back, then whip the injector forward over the pincers.
          const curl=27*load+16*returning-52*stingShot-21*rain+26*stagger;
          const X=u+a*(7*Math.sin(t*3+a)-43*fire+18*wind+18*hit+38*sad+8*idle*Math.sin(t*4-a*3)+a*curl);
          const Y=v+lift*(1-a)+a*(4*Math.cos(t*3-a)+7*wind-107*sad+15*load+54*rain-20*slam
            -23*a*stingShot+9*idle*Math.cos(t*4-a*3))-39*bend;
          if(i){
            const g=links[i-1];g.position.set(x,y,0);
            g.rotation.z=Math.atan2(Y-y,X-x);g.scale.x=Math.hypot(X-x,Y-y)/50;
          }
          x=X;y=Y;
        });
        sting.position.set(x,y,0);sting.rotation.z=.14*b+.22*wind-.54*fire-.26*lunge+.13*hit
          +.24*load-.48*stingShot-1.07*rain+.28*returning+.20*flinch;
        spark.color.setHex(0xd72dff).lerp(core.color,.08+.06*b+.33*wind+.3*fire+.1*rage);
      }
      const aux=clamps.map(({hand})=>joint(hand,-103,-3,0));
      update();return {root,update,muzzle,eyePoint,aux};
    }
    if(winged) {
      rig.scale.set(.92,.87,1);
      const breast=joint(rig,-40,187),head=joint(breast,-96,18),beak=joint(head,-21,-8);
      const eyePoint=joint(head,-24,6,26),muzzle=joint(head,-62,-14),aux=[];
      const wings=[],talons=[],tail=[];
      plate(breast,dark,0,57,[-69,9,-41,38,14,36,87,-1,111,-17,48,-33,-10,-47,-48,-32]);
      for(let i=0;i<6;i++) {
        const x=-40+i*25,y=29-i*6;
        plate(breast,i%2?deep:shell,0,66-i*6,[x-22,y-13,x-9,y+13,x+23,y+7,x+29,y-18,x-1,y-49,x-15,y-42]);
        blade(breast,steel,x-10,y-23,31-i*3,x+31,y-38,33-i*3,8,true);
      }
      plate(breast,steel,0,40,[-88,19,-62,11,-25,-47,-70,-22]);
      // Hooked upper mandible and swept-back sensor feathers.
      plate(head,dark,0,39,[-48,10,-21,29,13,26,36,8,12,-19,-29,-16]);
      plate(head,shell,0,43,[-52,8,-25,31,18,32,43,29,16,13,-24,4]);
      const gold=metal(0xffbf49,.26);
      plate(head,gold,0,26,[-74,-9,-58,10,-32,10,-39,-8,-63,-15,-71,-32]);
      plate(head,steel,0,27,[-73,-8,-51,6,-33,3,-44,-4,-67,-11]);
      plate(beak,gold,0,17,[-41,-4,-8,1,9,-9,-19,-14]);
      for(const s of sides){
        plate(head,deep,s*20,9,[-42,8,-17,18,25,19,34,-5,-2,-20,-36,-12]);
        plate(head,eye,s*25,2,[-37,7,-6,13,-21,1,-31,2]);
        rod(head,core,[-33,6,s*26],[-12,10,s*26],1.6,.2);
        plate(head,steel,s*23,9,[-46,7,-17,24,33,26,7,16,-22,10]);
        for(let i=0;i<3;i++){
          const y=8-9*i;
          blade(head,i===1?steel:shell,-18,y,s*24,50+13*i,y+5-5*i,s*(34+i*7),7,true);
        }
        blade(head,steel,-19,20,8*s,61,51,35*s,8,true);
        blade(head,deep,-8,23,0,35,63,3,8,true);
        bearing(head,7,0,24*s,9,true);
        // The two wings have separately hinged wrists and eight independently fanned primaries.
        const wing=joint(breast,-5,25,26*s),fan=joint(wing,64,61,17*s),feathers=[];
        wings.push({s,wing,fan,feathers});
        rod(wing,dark,[0,0,0],[66,61,s*17],18,13);
        plate(wing,deep,s*8,26,[-17,6,6,30,61,74,77,62,51,24,15,-5]);
        plate(wing,shell,s*21,12,[-14,0,-2,25,38,58,70,64,35,30,19,2]);
        blade(wing,steel,3,18,27*s,64,77,21*s,10,true);
        bearing(wing,0,0,26,20,true);
        for(let i=0;i<8;i++) {
          const feather=joint(fan,-4*i,-6*i,s*(16-i*4));
          const L=137+i*5-(i>4?19*(i-4):0);
          feathers.push(feather);
          if(i===1)aux.push(joint(feather,L,0,s*14));
          plate(feather,deep,0,11,[-18,-3,2,12,L-62,15,L,0,L-48,-20,26,-24]);
          plate(feather,i%2?steel:shell,6,7,[-9,7,19,14,L-57,12,L-6,0,L-79,0,3,-10]);
          blade(feather,shell,4,-7,11,L,0,14,9,true);
          rod(feather,spark,[21,-13,9],[L-26,-7,9],3.6,.3,5);
          plate(feather,frame,10,6,[-10,9,22,14,48,0,19,-11,-12,-6]);
          rod(feather,core,[7,5,14],[33,4,14],1,.5);
        }
        bearing(fan,0,0,34,16,true);
        blade(fan,steel,-7,6,2,43,50,5,9,true);
        for(let i=0;i<3;i++){
          blade(breast,i===0?steel:shell,-72+i*15,12-i*8,27*s,-20+i*20,-29-i*7,33*s,10,true);
        }
        const thigh=joint(breast,33,-25,20*s),foot=joint(thigh,24,-39,2*s);
        talons.push({thigh,foot,s});
        plate(thigh,deep,0,22,[-13,2,0,10,29,-7,33,-39,19,-46,4,-24]);
        rod(thigh,steel,[6,-7,11],[24,-32,11],4);
        bearing(thigh,22,-36,12,10);
        plate(foot,steel,0,19,[-41,-8,-18,2,3,4,9,-4,-21,-20,-42,-24]);
        plate(foot,shell,6,12,[-45,-18,-19,-3,-15,-14,-31,-28]);
        for(let i=-1;i<=1;i++){
          blade(foot,gold,-32,-14,i*7,-58-i*7,-39,i*14,6);
          blade(foot,steel,-55-i*7,-32,i*14,-47-i*7,-51,i*14,4);
        }
      }
      let p=breast;
      for(let i=0;i<7;i++){
        const node=joint(p,i?22:88,i?0:-17),r=14-i*1.7;
        tail.push(node);p=node;
        rod(node,deep,[0,0,0],[24,0,0],r,r*.9);
        blade(node,shell,-2,4,r*.4,37,10,r*.5,r*.71,true);
      }
      for(let i=-1;i<=1;i++){
        blade(p,steel,0,0,0,77-Math.abs(i)*16,29*i,25*i,10,true);
        blade(p,shell,-12,1,3,61-Math.abs(i)*11,28*i,21*i+3,8,true);
      }
      function update(pose={}){
        const {time:t=0,wind:w=0,fire:f=0,step=0,hit:h=0,lunge:l=0,leap:j=0,smash:q=0,rage:r=0,sad:d=0}=pose;
        const {key,idle,load,strike,returning,kick,flinch,stagger}=motion(pose);
        const dive=key==='dive'?strike:0,gust=key==='gale'?strike:0;
        const spread=key==='storm'?strike:key==='feathers'?kick:0;
        const spit=key==='thunder'?strike:0;
        const b=Math.sin(t*4.35),beat=Math.cos(t*4.35);
        rig.rotation.y=.25+.06*Math.sin(t*2)-.15*l;
        breast.position.set(-40+5*Math.cos(t*2.175)-17*l+13*h+14*load-19*dive-11*spit,
          186+10*b+7*w-16*l-39*q-58*d+7*idle*b+14*load-17*dive+14*returning-9*stagger+14*gust,0);
        breast.rotation.z=.052*beat-.16*w+.11*l-.18*h+.27*q+.24*d
          -.17*load+.54*dive+.12*spit-.16*returning-.09*spread;
        breast.rotation.x=.1*idle*b+.31*stagger+.24*dive-.16*load;
        breast.rotation.y=.14*load-.22*dive-.15*stagger+.09*spread;
        head.rotation.z=-.03-.075*b+.14*w+.14*f-.17*h+.32*d-.13*dive-.19*flinch+.13*load;
        head.rotation.y=.12*Math.sin(t*2)-.1*l+.19*flinch+.15*idle*Math.cos(2*t);
        beak.rotation.z=.09+.16*w+.55*f+.13*r+.32*spit+.16*gust-.28*dive+.07*idle*b;
        for(const {s,wing,fan,feathers} of wings){
          const far=s<0;
          const sweep=.36*load-.55*gust-.58*dive+.32*spread+.24*returning;
          wing.rotation.z=(far?.87:.017)+.22*beat-.21*l+.07*w-.26*d+sweep+.13*idle*beat-.23*s*stagger;
          wing.rotation.x=s*(.18+.19*b+.12*j+.18*f+.36*gust-.33*dive-.21*load+.25*spread);
          wing.rotation.y=(far?.46:.1)+s*(.36*dive-.23*spread+.21*flinch);
          fan.rotation.z=(far?.02:.13)+.15*Math.cos(t*4.35-.8)-.20*l-.26*d
            +.18*load-.23*gust-.29*dive+.19*spread+.23*returning+.22*s*flinch;
          feathers.forEach((feather,i)=>{
            feather.rotation.z=(far?.04:.38)-i*(.116+.034*w+.012*beat+.043*spread-.082*dive)
              +(.09+.066*idle)*Math.cos(t*4.35-.19*i);
            feather.rotation.y=s*(.23+.036*i+.10*b-.23*dive+.17*gust);
          });
        }
        for(const {thigh,foot,s} of talons) {
          thigh.rotation.z=.02+.36*s-.34*w-.60*f+.12*beat-.26*l-.84*q+.47*load-.82*dive+.28*returning;
          foot.rotation.z=.23*s-.18*b+.20*l+.26*q+.38*dive+.18*gust-.38*load;
        }
        tail.forEach((node,i)=>{
          node.rotation.z=(i===0?-.55:i<3?-.10:.18)+.089*Math.sin(t*4-i*.57)+.055*d+.043*step+.03*h+.02*w
            +.074*load+.051*dive-.014*gust+.044*returning+.068*stagger;
          node.rotation.y=(.09+.055*idle)*Math.cos(t*3.2-i*.62)+.08*dive-.07*stagger;
        });
        spark.color.setHex(0x13ffd5).lerp(core.color,.07+.05*b+.39*f+.28*w);
      }
      update();return {root,update,muzzle,eyePoint,aux};
    }
    const body=joint(rig,38,133,0);
    // Furnace brute. Opposed piston banks frame the moving annular lava chamber.
    const furnace=joint(body,-21,60,58);
    const rotor=joint(furnace,0,0,5);
    for(let i=0;i<10;i++){
      const a=i*pi/5;
      const along=(radius,angle=a)=>[radius*Math.cos(angle),radius*Math.sin(angle)];
      plate(furnace,i%2?shell:frame,0,15,[...along(25,a-.18),...along(32,a-.3),...along(i%2?36:39,a+.09),...along(28,a+.32),...along(24,a+.21)]);
      plate(rotor,i%2?trim:deep,6,6,[...along(13,a-.07),...along(24,a-.41),...along(23,a-.06),...along(15,a+.25)]);
    }
    rod(furnace,dark,[0,0,-27],[0,0,4],29,26,20);
    rod(furnace,spark,[0,0,4],[0,0,7],24,22,20);
    rod(furnace,core,[0,0,7],[0,0,11],14,11,12);
    rod(furnace,spark,[0,0,11],[0,0,14],9,8,6);
    rod(furnace,core,[0,0,14],[0,0,17],5,4,6);
    for(let i=0;i<4;i++){
      const x=-70+i*30,y=101-i*18;
      plate(body,deep,0,76,[x-25,y-25,x-8,y+16,x+26,y+40,x+23,y+15,x+6,y-25]);
      for(const side of sides){
        plate(body,shell,side*36,19,[x-29,y-18,x-9,y+11,x+24,y+41,x+10,y+3,x+8,y-18]);
        blade(body,trim,x-24,y-7,side*42,x+22,y+43,side*39,8,true);
        rod(body,spark,[x-9,y-19,side*46],[x+7,y+12,side*45],3.5,1.4);
      }
    }
    const neck=joint(body,-76,66,0),head=joint(neck,-49,46,0);
    const jaw=joint(head,0,-9,0),muzzle=joint(head,-83,-22,0);
    // Hydraulic rib cage, layered breastplate, exhaust louvers and spinal rails.
    plate(body,dark,0,67,[-118,78,-76,107,-19,88,37,38,61,3,34,-25,-41,-23,-96,10]);
    plate(body,deep,0,70,[-102,94,-51,111,12,78,50,27,17,13,-65,55]);
    plate(body,frame,0,58,[-121,64,-111,28,-72,4,-45,35,-83,75]);
    for(const s of sides) {
      for(let i=0;i<5;i++) {
        const x=-98+i*19,y=43-i*6;
        plate(body,i%2?deep:frame,s*33,13,[x-9,y+13,x+19,y+9,x+12,y-23,x+3,y-31,x-5,y-21]);
        rod(body,spark,[x+8,y-18,s*41],[x+14,y+4,s*41],1,2,4);
      }
      for(let i=0;i<3;i++){
        const x=-46+i*25,y=84-i*15;
        plate(body,shell,s*35,19,[x-22,y-7,x-7,y+18,x+20,y+9,x+34,y-23,x+1,y-12,x-15,y-23]);
        plate(body,deep,s*45,5,[x-6,y+10,x+12,y+5,x+22,y-11,x+2,y-5]);
      }
      plate(body,deep,s*30,18,[-121,65,-97,92,-59,73,-85,19,-106,21]);
      plate(body,shell,s*40,10,[-116,66,-91,86,-74,58,-93,26,-111,48]);
      blade(body,trim,-101,38,s*41,-92,1,s*51,6);
      rod(body,steel,[-41,22,s*39],[19,1,s*39],3);
      rod(body,dark,[-17,14,s*39],[15,3,s*39],5);
    }
    for(let i=0;i<5;i++) {
      const x=-114+i*5,y=54-i*10;
      plate(body,i===0?steel:frame,0,52,[x-10,y+8,x+18,y+15,x+24,y,x,y-5]);
      rod(body,spark,[x-6,y+3,-15],[x-6,y+3,15],2);
    }
    for(let i=0;i<7;i++){
      const x=-89+i*24,y=102-Math.pow(i/6,1.5)*83;
      const len=105-i*6+Math.sin(i*.69)*21-(i%2?24:0);
      blade(body,deep,x,y-15,0,x+len*.78,y+len*.88,0,17-i*1.3,true);
      blade(body,shell,x+1,y-4,2,x+len*.73,y+len*.9,3,10-i*.6,true);
      for(const s of sides)blade(body,trim,x,y-13,19*s,x+len*.78,y+len*.58,47*s,9-i*.5,s>0);
    }
    // Flexible neck sleeve and overlapping scale guards.
    rod(neck,dark,[7,0,0],[-55,46,0],33,21,10);
    for(let i=0;i<4;i++) {
      const x=-i*13,y=i*11;
      plate(neck,i%2?shell:deep,0,53-i*4,[x-30,y-13,x-13,y+26,x+16,y+34,x+17,y+10,x-11,y-16]);
      rod(neck,spark,[x-17,y-1,26-i*2],[x+5,y+20,26-i*2],1.3);
      blade(neck,frame,x,y+14,0,x+26,y+52-i*4,0,9);
    }
    // Crocodilian skull, slotted eye, forked crest, plasma throat.
    plate(head,dark,0,43,[-79,-16,-65,3,-31,19,10,19,29,-6,10,-25,-16,-24]);
    plate(head,shell,0,39,[-88,-11,-77,4,-47,7,-22,27,15,24,30,14,-10,0,-50,-6]);
    plate(head,deep,0,29,[-88,-10,-52,0,-26,-10,-50,-15,-82,-17]);
    plate(head,frame,0,33,[-88,-17,-93,-10,-84,4,-63,7,-68,-11]);
    rod(head,dark,[-29,-17,0],[-77,-21,0],10,8,10);
    rod(head,steel,[-58,-20,0],[-78,-21,0],7,8,10);
    rod(head,spark,[-79,-21,0],[-83,-22,0],5,4,10);
    rod(head,core,[-82,-22,0],[-84,-22,0],2);
    plate(jaw,dark,0,32,[-85,-18,-55,-15,-20,-13,0,3,8,-9,-34,-27,-74,-27]);
    for(const s of sides) {
      plate(jaw,frame,17*s,7,[-85,-17,-48,-20,-2,0,-9,-13,-38,-27,-75,-26]);
      plate(jaw,shell,21*s,5,[-74,-21,-45,-21,-21,-14,-36,-25,-62,-28]);
      for(let i=0;i<7;i++) {
        const x=-82+i*8,y=-9+Math.max(i-4,0)*1.5;
        blade(head,steel,x,y,s*17,x+2,y-(i===1||i===5?21:16),s*17,3.8);
        blade(jaw,steel,x+3,-22+i*.9,s*14,x+2,-11+i*1.2,s*14,2.4);
      }
      plate(head,deep,s*22,9,[-60,-4,-43,16,3,23,30,-4,-10,-17,-37,-8]);
      plate(head,dark,s*27,5,[-56,2,-39,12,-1,15,-19,-5,-42,-5]);
      plate(head,eye,s*30,2,[-51,3,-42,0,-17,10,-10,15,-42,6],.02,0);
      rod(head,core,[-44,3,s*31.5],[-22,10,s*31.5],1.5,.25,4);
      plate(head,shell,s*25,14,[-61,5,-30,25,13,28,-10,16,-43,7]);
      plate(head,trim,s*30,6,[-59,8,-20,24,-11,21,-41,9]);
      plate(head,shell,s*27,12,[-38,-8,-11,9,34,17,13,-6,35,-12,-7,-22]);
      bearing(head,-4,-7,s*33,9,true);
      blade(head,shell,2,1,s*26,64,26,s*45,10,true);
      blade(head,trim,4,13,s*15,50,91,s*42,10,true);
      blade(head,deep,-20,18,s*9,15,74,s*17,8);
      blade(head,trim,-51,9,s*12,-70,57,s*20,7);
      for(let i=0;i<3;i++)rod(head,dark,[8+i*6,-6,s*33],[12+i*6,4,s*33],1);
      plate(head,frame,s*19,7,[-91,-8,-84,5,-65,4,-54,-9,-69,-13]);
      plate(head,dark,s*23,2,[-85,-5,-78,1,-68,0,-73,-5]);
      rod(head,spark,[-79,-9,23*s],[-56,-6,23*s],.9,1.1,4);
    }
    const legs=[],arms=[],tail=[];
    for(const s of sides) {
      // Reversed hock and opposed talons. Neutral stance is deliberately staggered.
      const leg=joint(rig,36,134,s*38),knee=joint(leg,-49,-51),ankle=joint(knee,42,-40),foot=joint(ankle,-12,-28);
      legs.push({s,leg,knee,ankle,foot});
      rod(leg,dark,[5,3,0],[-49,-51,0],29,21);
      plate(leg,deep,0,48,[-68,-46,-33,9,-4,30,33,17,28,-22,-29,-65,-58,-68]);
      plate(leg,shell,18*s,22,[-58,-36,-37,7,-10,27,26,18,30,-6,-30,-44,-45,-57]);
      plate(leg,frame,30*s,8,[-52,-36,-35,-11,-9,-16,1,-31,-29,-54]);
      for(let j=0;j<3;j++)rod(leg,spark,[-42+j*8,-36-j*4,35*s],[-29+j*7,-21-j*4,35*s],1.3);
      bearing(leg,1,0,31*s,21,true);
      plate(leg,dark,s*33,5,[-48,-30,-33,-13,-12,-24,-27,-48]);
      for(let i=0;i<3;i++)rod(leg,steel,[-45+i*8,-32-i*5,s*36],[-33+i*8,-16-i*5,s*36],.8);
      plate(leg,deep,s*32,6,[10,-21,26,-2,19,-24,-6,-40]);
      plate(leg,steel,16*s,7,[-51,-16,-42,9,-10,32,-19,14]);
      blade(leg,trim,11,11,15*s,63,30,24*s,10,true);
      rod(knee,dark,[0,0,0],[44,-41,0],17,13);
      rod(knee,steel,[3,-10,14*s],[39,-44,13*s],3);
      rod(knee,frame,[19,-26,14*s],[41,-45,13*s],4.6);
      plate(knee,deep,0,28,[-11,-8,7,12,50,-24,53,-42,34,-40]);
      plate(knee,shell,s*16,12,[-17,13,9,21,33,-10,14,-25,-12,-18]);
      bearing(knee,-1,0,21*s,12);
      blade(knee,trim,-11,-1,s*10,-33,-14,s*14,6);
      rod(ankle,dark,[1,0,0],[-12,-28,0],13,15);
      rod(knee,frame,[21,-18,0],[42,-40,0],17,15);
      plate(knee,deep,0,36,[8,-4,28,-3,54,-20,46,-46,23,-36]);
      rod(knee,steel,[17,-18,19],[42,-31,19],2.8);
      plate(ankle,frame,0,25,[-4,12,17,3,-6,-32,-29,-25]);
      plate(ankle,deep,s*11,8,[-4,10,25,9,1,-24,-20,-20]);
      bearing(ankle,3,-1,s*15,9);
      rod(ankle,steel,[-9,2,12*s],[-20,-24,12*s],3);
      rod(ankle,frame,[-13,-9,12*s],[-21,-26,12*s],4.5);
      plate(ankle,shell,0,32,[-9,2,7,-6,0,-28,-22,-25,-30,-13]);
      plate(ankle,shell,s*14,10,[-11,-3,-24,-5,-28,-21,-10,-26,-3,-14]);
      blade(ankle,frame,4,-3,6*s,34,16,12*s,6);
      plate(foot,dark,0,34,[-38,-9,-19,9,2,15,21,-5,17,-15,-35,-15]);
      plate(foot,shell,0,38,[-31,-2,-19,13,2,18,16,-3,-7,-7]);
      for(let i=-1;i<=1;i++) {
        const x=-29+7*i*i;
        plate(foot,frame,14*i,13,[x-14,-4,x,5,x+17,4,x+20,-14,x-12,-14]);
        blade(foot,steel,x,-5,i*14,x-30,-15,i*20,7);
      }
      blade(foot,frame,2,0,0,32,-13,0,7);

      const arm=joint(body,-75,58,s*47),elbow=joint(arm,27,-53),wrist=joint(elbow,-47,-36);
      arms.push({s,arm,elbow,wrist});
      rod(arm,dark,[0,0,0],[27,-53,0],18,12);
      rod(arm,steel,[-7,-9,14*s],[18,-51,10*s],4);
      plate(arm,deep,0,33,[-15,5,5,20,31,-28,37,-52,18,-55,3,-34]);
      plate(arm,shell,8*s,30,[-32,0,-17,25,9,30,42,7,22,-21,-10,-30]);
      plate(arm,frame,23*s,10,[-27,4,-13,22,10,21,20,0,3,-22,-21,-13]);
      bearing(arm,-2,2,s*28,16,true);
      blade(arm,trim,-2,18,s*9,39,72,s*28,10,true);
      blade(arm,deep,6,7,s*19,55,21,s*29,10);
      plate(arm,deep,s*28,8,[-33,4,-21,26,4,31,-13,20,-22,-6]);
      for(let i=0;i<4;i++) rod(arm,steel,[12+2*i,15-4*i,s*26],[22+2*i,13-4*i,s*23],1.25,1);
      for(let i=0;i<3;i++) rod(elbow,dark,[-30+i*7,-26+i*5,21*s],[-38+i*7,-18+i*5,21*s],2.2,1);
      rod(elbow,spark,[-36,-32,21*s],[-11,-15,21*s],1.2);
      rod(elbow,dark,[0,0,0],[-47,-36,0],12,15);
      plate(elbow,shell,0,33,[8,15,-14,8,-52,-20,-54,-38,-37,-53,-12,-35]);
      plate(elbow,frame,16*s,9,[-11,4,-44,-20,-48,-33,-30,-37,-6,-19]);
      blade(elbow,deep,-25,-10,14*s,21,25,24*s,8,true);
      bearing(elbow,0,-1,s*16,10);
      plate(wrist,dark,0,34,[-29,-6,-18,11,9,9,12,-1,0,-18,-23,-18]);
      for(let i=-1;i<=1;i++) {
        const x=-20+5*i,y=-4-9*i,l=38;
        rod(wrist,frame,[0,0,9*i],[x,y,15*i],7,6,6);
        blade(wrist,deep,x+5,y,15*i,x-l*.76,y-8,20*i,8,true);
        blade(wrist,steel,x-l*.49,y-6,20*i,x-l,y-37,23*i,6,!kind);
      }
      blade(wrist,trim,-7,-3,-10,-20,-31,-17,5);
    }
    let parent=body;
    for(let i=0;i<7;i++){
      const seg=joint(parent,i===0?35:22,i===0?4:0,0),r=19-2*i;
      parent=seg;tail.push(seg);
      rod(seg,dark,[0,0,0],[26,0,0],r,r*.84);
      plate(seg,i%2?shell:deep,0,r*1.9,[-5,r*.7,1,r*1.2,24,r*.85,28,-r*.5,8,-r,-3,-r*.45]);
      rod(seg,spark,[18,r*.8,r*.95],[23,-r*.35,r*.95],1.6,1,4);
      blade(seg,i===6?trim:frame,4,r*.6,0,i===6?39:28,i===6?7:r+16,0,6,i%2===0);
    }
    function update(pose={}) {
      const {time:t=0,wind:w=0,hit:h=0,fire:f=0,sad:s=0,rage:r=0,step:walk=0,lunge:l=0,leap:j=0,smash:q=0,phase=0,attack=''}=pose;
      const {key,idle,load,strike,returning,kick,flinch,stagger}=motion(pose);
      const stomp=key==='quake'?strike:0,raise=key==='quake'?load:0,ram=key==='ram'?strike:0;
      const overheat=key==='inferno'?strike:0,sky=key==='meteor'?strike:0;
      const breath=key==='bolt'?strike:kick;
      const sin=Math.sin,b=sin(t*3.6+kind),a=t*10,walkCycle=sin(a)*walk;
      const heavy=attack==='quake'||attack==='inferno'||attack==='meteor';
      const crouch=w*(heavy?17:9)+q*24+s*28,run=17*l+7*walk;
      const bob=b*3+walk*Math.abs(sin(a))*6-crouch+5*h+idle*4*b+20*raise-6*stomp-8*load+8*returning+8*sky;
      const brace=11*load-16*ram-9*breath+9*stagger;
      rig.rotation.y=.20+.045*sin(t*1.8)+.12*w-.17*l+.09*h;
      rotor.rotation.z=t*.64+w*1.36+f*.67+phase*.42+load*1.45+overheat*4.5+.58*breath;
      furnace.scale.setScalar(.955+.04*b+.13*w+.07*f+.17*overheat+.07*breath);
      body.position.set(38-run+13*w+16*h+brace,133+bob,0);
      body.rotation.x=.13*stagger+.057*idle*sin(t*2.2);
      body.rotation.y=.1*load-.23*stagger-.21*ram-.11*stomp+.27*overheat;
      body.rotation.z=.023*b-.12*w+.105*l-.13*h+.19*s+.10*q+.036*walkCycle
        -.11*load+.12*stomp+.14*ram+.08*breath-.12*sky-.06*returning;
      neck.rotation.z=.118+.065*sin(t*3.6+.9)-.22*w+.18*l+.25*f-.21*h+.27*s+.18*q
        -.17*load+.25*breath-.46*sky-.26*overheat-.11*returning-.13*flinch;
      head.rotation.z=.113+.036*sin(t*4.8)+.04*w-.046*f-.08*l-.17*h+.17*s+.055*sin(t*13)*r
        +.13*ram-.16*overheat+.07*idle*sin(2*t);
      head.rotation.y=.075*sin(t*2.25)+.2*w-.08*f+.28*flinch-.18*ram+.11*idle*sin(t*1.8);
      jaw.rotation.z=.07+.042*sin(t*4.8)+w*.22+f*.45+h*.34+s*.16+.04*r
        +.24*breath+.31*sky-.39*ram+.22*overheat;
      for(const {s:side,leg,knee,ankle,foot} of legs) {
        const stride=side*walkCycle, lift=Math.max(0,Math.cos(a)*side)*walk;
        leg.position.set(36-run+8*h+10*w+brace,134+bob,38*side);
        // Two-link inverse kinematics for the loaded thigh and compound hock.
        // Distribute striding and recoil through the knees instead of sliding the toes.
        const targetX=side>0?68:-35-25*raise-12*stomp, targetY=15+lift*23+j*(side>0?28:12)+(side<0?54*raise+(pose.combat?3*j:0):0);
        const A=Math.hypot(49,51),B=Math.hypot(30,68);
        let dx=targetX-leg.position.x+stride*31+l*22*side;
        const dy=targetY-leg.position.y;
        if(pose.combat){
          // Slide the hip bearing inside the shell when a long stride would lock the knee.
          const limit=Math.sqrt(Math.max(0,(A+B-7)**2-dy*dy));
          const reach=Math.min(limit,Math.abs(dx))*Math.sign(dx);
          leg.position.x+=dx-reach;dx=reach;
        }
        const dist=Math.hypot(dx,dy),phi=Math.atan2(dy,dx);
        const angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,(dist*dist+a*a-b*b)/(2*dist*a))));
        leg.rotation.z=phi-angle(A,B)-Math.atan2(-51,-49);
        knee.rotation.z=phi+angle(B,A)-Math.atan2(-68,30)-leg.rotation.z;
        foot.rotation.z=-leg.rotation.z-knee.rotation.z+.19*lift+.24*j-(side<0?.38*raise:0);
      }
      for(const {s:side,arm,elbow,wrist} of arms) {
        arm.rotation.z=.23*side+.105*sin(t*3.7+side)+.29*walkCycle*side+.41*w-.48*l-.41*f-.12*j+.28*q-.28*s
          -.72*raise-.41*stomp+.33*ram-.53*sky+.41*overheat+.31*side*stagger-.23*returning;
        arm.rotation.x=-side*(.15+.16*w+.31*j+.16*h+.53*overheat+.26*load);
        elbow.rotation.z=-.12+.12*sin(t*4.1+side)+.25*w+.27*l-.12*j-.23*s+.12*q-.44*load+.19*breath-.32*sky;
        wrist.rotation.z=.14*sin(t*5.1+side)+.32*w-.21*l-.33*q-.25*overheat-.41*load-.39*stomp;
      }
      tail.forEach((seg,i)=>{
        seg.rotation.z=(i===0?-.57:i===1?-.14:.31)+.083*sin(t*4-i*.65)+.05*w-.061*l-.1*s+.075*j
          +.07*load+.061*ram+.06*stomp+.05*returning+.04*stagger;
        seg.rotation.y=.087*sin(t*3.5-i*.55)+.021*r+.11*load-.12*strike+.08*stagger;
      });
      spark.color.setHex([0xe33cff,0x15ffda,0xff4b05,0x4dfaff,0x00cfff,0xff330a][kind]).lerp(core.color,.06+.045*b+.31*w+.12*phase+.23*f);
    }
    update();
    return {root,update,muzzle,eyePoint:joint(head,-31,7,33)};
  };
})();
