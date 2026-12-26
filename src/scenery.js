// Distant solid objects for the orthographic battle pass. The opaque meshes
// share the arena lighting. Lamps, search cones and exhaust have a second,
// depth-tested vertex-colour pass. Never cast a shadow onto the fighters.
const Scenery=(()=>{
  const T=window.THREE;
  if(!T)return {update(){}};
  const TAU=2*Math.PI, q=Math.PI/2, {sin,cos}=Math;
  const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const pale=0xb7cde2,white=0xe3f5ff,blue=0x3b699c,iron=0x35445c,ink=0x14223b;
  const cyan=0x69edff,gold=0xffbd4d,orange=0xe86928;
  const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,10);
  const sphere=new T.SphereGeometry(1,12,8),ring=new T.TorusGeometry(1,.12,5,20);
  const rock=new T.IcosahedronGeometry(1,0);
  const bloom=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide,forceSinglePass:true});
  const paint=new Map();
  function enamel(tint){
    if(!paint.has(tint))paint.set(tint,new T.MeshPhongMaterial({
      vertexColors:true,flatShading:true,side:T.DoubleSide,emissive:tint,specular:0x354653,shininess:24
    }));
    return paint.get(tint);
  }
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  // Bake one pair of vertex buffers per moving assembly, regardless of the
  // number of coloured plates, braces, windows and navigation lights.
  function body(g,tint=0x102442){
    const pts=[],rgb=[],lights=[],rgba=[];
    const v=vec(),a=vec(),b=vec(),m=new T.Matrix4(),rot=new T.Quaternion(),color=new T.Color();
    function vertex(x,y,z,c,alpha){
      color.setHex(c);
      if(alpha==null){pts.push(x,y,z);rgb.push(color.r,color.g,color.b)}
      else{lights.push(x,y,z);rgba.push(color.r,color.g,color.b,alpha)}
    }
    function form(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,lit){
      rot.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
      m.compose(a.set(x,y,z),rot,b.set(w,h,d));
      const p=geo.attributes.position,ix=geo.index;
      for(let i=0;i<(ix?ix.count:p.count);i++){
        v.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(m);
        vertex(v.x,v.y,v.z,c,lit);
      }
    }
    const box=(...args)=>form(cube,...args);
    const oval=(...args)=>form(sphere,...args);
    const cyl=(c,x,y,z,r,h,rx=0,rz=0)=>form(tube,c,x,y,z,r,h,r,rx,0,rz);
    const lamp=(c,x,y,z,w,h,d=1)=>form(cube,c,x,y,z,w,h,d,0,0,0,.75);
    function beam(c,x,y,z,width,height,angle,alpha=.21){
      // Soft-edged wedge, fading to zero at its far edge and both sides.
      const point=(u,len,k)=>vertex(x+len*cos(angle)-u*sin(angle),y+len*sin(angle)+u*cos(angle),z,c,k);
      for(const side of [-1,1]){
        point(0,0,alpha);point(width*side,height,0);point(0,height,0);
        point(0,0,alpha);point(width*.45*side,height*.52,0);point(0,height*.52,0);
      }
    }
    function brace(c,x,y,z,X,Y,Z,d){
      const dx=X-x,dy=Y-y,dz=Z-z;
      form(cube,c,(x+X)/2,(y+Y)/2,(z+Z)/2,d,d,Math.hypot(dx,dy,dz),
        -Math.atan2(dy,Math.hypot(dx,dz)),Math.atan2(dx,dz));
    }
    // Horizontal elliptical sections [x, y, radiusY, radiusZ, zOffset].
    function hull(top,bottom,rows,n=10){
      const emit=(r,i,c)=>vertex(r[0],r[1]+r[2]*sin(TAU*i/n),(r[4]||0)+r[3]*cos(TAU*i/n),c);
      for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
        const l=rows[j-1],r=rows[j],c=i<n/2?top:bottom;
        emit(l,i,c);emit(r,i,c);emit(l,i+1,c);
        emit(l,i+1,c);emit(r,i,c);emit(r,i+1,c);
      }
    }
    function finish(){
      function add(pos,col,material,n){
        if(!pos.length)return;
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(col,n));
        if(n===3)geo.computeVertexNormals();
        g.add(new T.Mesh(geo,material));
      }
      add(pts,rgb,enamel(tint),3);add(lights,rgba,bloom,4);
      return g;
    }
    return {box,cyl,oval,lamp,form,hull,brace,beam,finish};
  }
  const cycle=(start,speed,t,edge=180)=>((start+edge+t*speed)%(1440+2*edge)+1440+2*edge)%(1440+2*edge)-edge;
  function place(g,x,y,z,size=1,rx=0,ry=0,rz=0){
    g.position.set(x,810-y,z);g.rotation.set(rx,ry,rz,'YXZ');g.scale.setScalar(size);
  }
  function city(root){
    const b=body(group(root));
    b.hull(blue,ink,[[-52,1,0,0],[-43,1,9,17],[3,0,11,19],[41,-1,7,12],[63,-2,0,0]]);
    b.hull(iron,0x0b3a72,[[-35,6,0,0],[-15,9,9,12],[8,9,8,13],[34,6,0,0]]);
    for(const s of [-1,1]){
      b.hull(blue,ink,[[-62,1,0,0,s*18],[-50,1,6,6,s*18],[-16,0,4,6,s*18],[12,0,0,0,s*15]]);
      b.box(iron,-37,8,s*16,12,27,3,0,0,.52);
      b.lamp(cyan,-50,2,s*23,17,3,2);
      b.lamp(white,41,0,s*11,13,2);
      for(let i=-3;i<=2;i++)b.lamp(cyan,i*7,10,12*s,5,2);
      b.beam(cyan,-52,1,s*18,5,95,Math.PI,.6);
      b.beam(cyan,-52,1,s*18,2,145,Math.PI,.55);
    }
    b.lamp(0xff712b,-7,0,19,45,2);
    const taxi=b.finish();
    const traffic=[taxi,...[1,2,3,4].map(()=>{const g=taxi.clone();root.add(g);return g})];
    const towers=[[449,365],[925,393]].map(([x,y])=>{
      const base=group(root,x,810-y,-1040),mast=body(base);
      mast.box(ink,0,-4,0,17,9,16);mast.cyl(blue,0,4,0,5,11);mast.finish();
      const lens=group(base,0,8,0),s=body(lens);
      s.cyl(iron,0,0,0,5.5,12,0,q);s.lamp(cyan,6,0,0,3,9,10);
      s.beam(cyan,6,0,0,68,315,0,.43);s.beam(white,6,0,0,22,260,0,.23);s.finish();
      return lens;
    });
    return t=>{
      traffic.forEach((g,i)=>{
        const dir=i%2?-1:1;
        const x=cycle([613,952,72,180,1250][i],dir*[77,48,177,103,133][i],t);
        const scale=[1.02,.6,.32,.38,.31][i];
        place(g,x,[249,190,276,316,344][i]+17*sin(t*.82+i)+.029*dir*(x-720),
          -760-110*i,scale,.17+.08*sin(t+i),dir>0?-.31:3.44,.05*cos(.75*t+i));
      });
      towers.forEach((g,i)=>g.rotation.z=q+(i?1:-1)*(.55+.46*sin(.57*t+i)));
    };
  }
  function debris(root,ice,count){
    const geo=ice?new T.OctahedronGeometry(1):new T.IcosahedronGeometry(1,1);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const k=ice?1:1+.21*sin(x*19+y*7+z*43);
      p.setXYZ(i,x*k,y*k,z*k);
    }
    geo.computeVertexNormals();
    geo.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(p.count*3).fill(1),3));
    const cloud=new T.InstancedMesh(geo,enamel(ice?0x184674:0x17142d),count);
    cloud.frustumCulled=false;root.add(cloud);
    const node=new T.Object3D();
    for(let i=0;i<count;i++)cloud.setColorAt(i,new T.Color((ice?[0x76c6ec,0x2398b9,0xe2ffff]:[0x594961,0x78626a,0x3c354b])[i%3]));
    return t=>{
      for(let i=0;i<count;i++){
        const h=i*2.399, f=(i*41%67)/67, size=(ice?4:7)+(ice?13:32)*f*f;
        const x=cycle(i*383,ice?8+13*f:-11-23*f,t);
        const y=ice?347+62*sin(h)+24*cos(t*.87+h):218+121*sin(h)+29*cos(h+t*.42);
        node.position.set(x,810-y,-1280+575*f);
        node.rotation.set(t*.35+h,t*(.32+f*.39),ice?.42*sin(t+h):h);
        node.scale.set(size,size*(ice?2.2:.83),size*.72);
        node.updateMatrix();cloud.setMatrixAt(i,node.matrix);
      }
      cloud.instanceMatrix.needsUpdate=true;
    };
  }
  function glacier(root){
    const drift=debris(root,true,19);
    const drone=group(root),b=body(drone,0x112e4b);
    b.oval(pale,0,0,0,22,14,23);b.oval(ink,0,-2,6,21,12,22);
    b.cyl(blue,0,0,27,11,6,q);b.oval(cyan,0,0,31,8,8,4,0,0,0,.72);
    b.lamp(white,0,1,35,8,2);
    for(const s of [-1,1]){
      b.brace(iron,0,2,0,42*s,9,0,8);
      b.form(ring,pale,47*s,9,0,23,23,23,q);
      b.cyl(blue,47*s,9,0,6,12);
      b.brace(iron,9*s,-9,0,17*s,-22,3,3);
      b.box(blue,17*s,-22,3,4,2,21);
      b.lamp(cyan,47*s,9,23,13,3);
    }
    b.finish();
    const blades=[];
    for(const s of [-1,1]){
      const g=group(drone,47*s,10,0),rotor=body(g);
      for(let i=0;i<3;i++)rotor.box(ink,0,0,0,41,1.2,3,0,i*Math.PI/3);
      rotor.finish();blades.push(g);
    }
    const scout=drone.clone();root.add(scout);
    return t=>{
      drift(t);
      place(drone,682+203*sin(t*.48),247+26*cos(t*.91),-615,1.07,.34+.09*cos(1.64*t),.61*cos(.48*t),-.1*cos(t*.73));
      place(scout,cycle(1160,-51,t),183+24*sin(t),-988,.47,.44,-.66,.08);
      for(const [i,g] of blades.entries()){
        g.rotation.y=(i?1:-1)*t*17;
        scout.children[scout.children.length-2+i].rotation.y=g.rotation.y;
      }
    };
  }
  function foundry(root){
    const tower=group(root,390,810-452,-935),base=body(tower,0x301420);
    for(const s of [-1,1]){
      base.brace(iron,s*25,0,0,s*9,168,0,8);
      for(let j=0;j<6;j++)base.brace(iron,s*(23-2*j),j*26,0,-s*(20-2*j),j*26+26,0,3);
    }
    base.cyl(orange,0,161,0,18,11);base.box(iron,0,2,0,65,9,41);base.finish();
    const jib=group(tower,0,171,0),j=body(jib,0x321617);
    j.box(iron,28,5,0,244,10,12);
    j.brace(iron,-4,0,0,-10,54,0,8);j.brace(iron,27,0,0,-10,54,0,6);
    j.brace(iron,-91,6,0,-10,54,0,2);j.brace(iron,145,6,0,-10,54,0,2);
    j.box(iron,-73,-7,0,34,23,35);j.box(orange,31,-9,0,24,20,23);j.lamp(gold,34,-6,12,17,6);
    for(let i=0;i<18;i++)j.box(orange,i*13-87,5,7,6,9,2,0,0,-.38);
    j.lamp(orange,-10,56,0,6,5,6);j.finish();
    const cable=group(jib),c=body(cable,0x34161e);
    for(const s of [-1,1])c.box(iron,s*9,-.5,0,1.7,1,1.6);
    c.finish();
    const load=group(jib),l=body(load,0x371317);
    l.box(iron,0,-9,0,38,22,22);
    for(let i=-2;i<=2;i++)l.lamp(orange,6*i,-9,12,3,15);
    l.finish();
    const vessel=group(root),d=body(vessel,0x291527);
    d.hull(0x665257,0x302739,[[-120,0,0,0],[-96,0,19,26],[72,0,20,27],[117,8,8,20],[123,10,0,0]],8);
    d.box(iron,-78,22,0,41,27,33);d.box(0x8b5040,-76,39,0,47,10,37);
    d.lamp(gold,-73,39,19,36,4);d.box(iron,-89,53,0,3,22,3);d.lamp(orange,-89,65,0,4,4,4);
    for(let i=0;i<4;i++){
      const x=-39+i*36;
      d.box(0x934529,x,14,0,32,21,43);d.box(iron,x,23,0,34,5,45);
      for(let k=-1;k<=1;k++){
        d.form(rock,k===1?0xb44326:iron,x+k*8,27,0,10,8+3*sin(i+k),15,.2,k,.5);
        d.box(iron,x+k*7,15,22,3,15,2);
      }
      d.lamp(orange,x,0,26,25,3);
    }
    for(const s of [-1,1]){
      d.cyl(iron,s*75,-17,0,20,19);d.cyl(orange,s*75,-26,0,18,4);
      d.beam(orange,s*75,-27,1,26,65,-q,.61);
      d.beam(gold,s*75,-27,1,17,35,-q,.74);
    }
    d.finish();
    return t=>{
      jib.rotation.y=.21+.58*sin(.39*t);
      cable.position.x=load.position.x=102+36*cos(.52*t);
      cable.scale.y=43+42*(1+sin(t*.64));load.position.y=-cable.scale.y;
      place(vessel,cycle(678,34,t),224+11*sin(t*.61),-658,.88,.16,-.34+.17*sin(t*.28),.025*sin(t*.64));
    };
  }
  function skyport(root){
    const ship=group(root),b=body(ship,0x182849);
    b.hull(pale,iron,[[-150,0,0,0],[-132,1,22,33],[-24,-6,33,46],[51,0,21,36],[162,10,0,0]]);
    b.box(blue,-27,14,0,223,8,94);b.box(white,-27,19,0,222,4,90);
    b.box(iron,-52,34,-17,36,25,19);b.box(pale,-45,45,-17,57,9,21);
    b.box(iron,-48,58,-17,3,30,4);b.lamp(cyan,-45,41,-6,41,3);
    for(const s of [-1,1]){
      b.hull(white,blue,[[-133,0,0,0,37*s],[-123,0,13,12,37*s],[-18,-3,17,16,48*s],[64,0,11,13,34*s],[172,9,0,0,13*s]]);
      b.box(white,-108,24,s*39,17,59,4,0,0,.53);
      b.box(orange,-118,39,s*41,17,9,4,0,0,.53);
      for(let i=0;i<10;i++)b.lamp(cyan,-107+i*17,-4,s*(61-.24*Math.abs(i*12-77)),11,3);
      b.cyl(iron,-131,1,s*32,14,22,0,q);
      b.beam(cyan,-140,1,s*34,11,91,Math.PI,.82);
    }
    b.finish();
    const fleet=[ship,ship.clone(),ship.clone()];root.add(fleet[1],fleet[2]);
    const jet=group(root),f=body(jet);
    f.hull(white,blue,[[-62,0,0,0],[-43,0,9,11],[16,0,8,9],[74,1,0,0]],8);
    f.hull(iron,blue,[[2,4,0,0],[17,7,8,7],[40,4,0,0]],8);
    for(const s of [-1,1]){
      f.hull(pale,blue,[[-48,0,0,0,s*53],[-32,1,2,18,s*38],[6,1,3,16,s*19],[32,1,0,0,s*6]],6);
      f.box(blue,-44,13,s*9,12,31,3,0,0,.57);
      f.box(orange,-50,22,s*9,13,6,4,0,0,.57);
      f.cyl(iron,-41,0,s*9,7,30,0,q);
      f.beam(cyan,-57,0,s*9,6,70,Math.PI,1);
      f.beam(white,-57,0,s*9,2.6,245,Math.PI,.59);
    }
    f.finish();
    const wing=jet.clone();root.add(wing);
    return t=>{
      fleet.forEach((g,i)=>{
        const x=cycle([661,367,958][i],16,t,235);
        place(g,x,[212,273,155][i]+12*sin(.41*t+i),-882-158*i,[1.05,.46,.33][i],
          .23+.045*sin(.51*t+i),-.34+.2*sin(.18*t),.04*cos(.46*t));
      });
      for(const [i,g] of [jet,wing].entries()){
        const x=cycle(979-i*169,232,t,282);
        place(g,x,332+29*i+39*sin(x/258)-.051*(x-720),-629-53*i,.79-i*.21,.61+.39*cos(t*.96),-.19,.15*cos(x/258)+.051);
      }
    };
  }
  function abyss(root){
    const animal=group(root);
    const back=0x153658,belly=0x4f92aa;
    const b=body(animal,0x082e46);
    b.hull(back,belly,[[-113,2,17,23],[-67,2,32,38],[17,0,46,54],[88,1,45,53],[133,7,32,42],[154,6,16,26],[161,9,0,0]],16);
    b.hull(back,back,[[-105,54,0,0],[-72,34,11,5],[-65,29,11,8],[-27,29,0,0]],8);
    for(const s of [-1,1]){
      b.oval(ink,93,6,s*51,8,6,3);b.oval(cyan,96,6,s*54,4,3,1,0,0,0,.88);
      for(let j=0;j<15;j++){
        const x=j*13-96;
        const size=1.2+.68*cos(j*1.6);
        b.oval(cyan,x,7+4*cos(j*.5),s*(52-Math.max(0,-x-4)*.27),size*1.45,size,size,0,0,0,.55);
      }
      b.brace(back,94,-7,s*50,153,1,s*27,3);
      for(let i=0;i<4;i++)b.brace(0x2b6c8e,49-i*7,-39,s*25,103-i*7,-17,s*48,2.4);
    }
    b.finish();
    const fins=[-1,1].map(s=>{
      const g=group(animal,45,-17,s*37),f=body(g,0x0d273e);
      f.hull(back,belly,[[-124,-12,0,0,121*s],[-82,-6,5,13,102*s],[-32,0,8,21,47*s],[-16,0,9,20,24*s],[19,1,0,0,-7*s]]);
      f.brace(0x60dbe7,-121,-11,121*s,-79,-3,109*s,2);
      f.finish();return g;
    });
    const tail=group(animal,-96,1,0),u=body(tail,0x082e46);
    u.hull(back,belly,[[-102,0,5,10],[-78,1,10,14],[-24,0,17,23],[6,0,23,26]],12);
    u.finish();
    const fluke=group(tail,-93,0,0),v=body(fluke,0x082e46);
    for(const s of [-1,1])v.hull(back,belly,[[-65,0,0,0,81*s],[-38,1,5,30,44*s],[-25,0,6,32,34*s],[3,0,6,21,13*s],[16,0,0,0]]);
    v.finish();
    const sub=group(root),d=body(sub,0x0c3449);
    d.oval(orange,0,0,0,51,21,18);d.oval(ink,25,1,2,20,19,19);
    d.cyl(gold,24,1,21,16,5,q);d.cyl(blue,24,1,25,13,5,q);
    d.oval(cyan,27,4,28,7,5,2,0,0,0,.66);
    d.box(iron,-8,21,0,19,14,9);
    d.box(pale,-8,31,0,4,14,4);d.box(gold,-3,38,0,13,4,4);
    d.box(blue,-41,7,0,12,39,4,0,0,.29);
    d.cyl(ink,-53,0,0,13,14,0,q);
    for(let i=0;i<3;i++){d.cyl(iron,-26+12*i,2,16,5,5,q);d.lamp(cyan,-26+12*i,2,19,6,5)}
    d.finish();
    const light=group(sub,45,-6,3),lens=body(light);
    lens.lamp(white,0,0,0,10,9,9);
    lens.beam(0xa3faff,3,0,0,65,234,0,.39);lens.beam(white,3,0,0,24,149,0,.22);
    lens.finish();
    return t=>{
      place(animal,745+260*sin(.147*t),229+34*sin(.56*t),-982,1.06,.26+.19*sin(.37*t),-.28+.36*cos(.35*t),.12*sin(.58*t));
      fins.forEach((g,i)=>g.rotation.x=(i?1:-1)*(.41+.39*sin(1.23*t)));
      tail.rotation.z=.29*sin(1.46*t);fluke.rotation.z=.42*sin(1.46*t-.8);
      fluke.rotation.x=.36+.21*cos(1.4*t);
      place(sub,cycle(376,54,t),380+25*sin(.85*t),-605,.88,.08,-.17,.06*sin(.83*t));
      light.rotation.z=-.22+.42*cos(t*.86);
    };
  }
  function orbit(root){
    const drift=debris(root,false,14);
    const probe=group(root),b=body(probe,0x241d3b);
    b.cyl(iron,0,0,0,27,88);b.cyl(gold,0,0,0,29,42);
    for(let i=-1;i<=1;i+=2){
      b.cyl(pale,0,i*38,0,30,10);
      b.box(white,i*44,0,0,32,6,7);
      b.cyl(iron,i*33,0,0,9,27,0,q);
      b.lamp(cyan,0,24*i,28,24,4,3);
    }
    b.cyl(blue,0,-52,0,18,15);b.cyl(white,0,-62,0,20,6);b.finish();
    const panels=[-1,1].map(s=>{
      const g=group(probe,45*s,0,0),panel=body(g,0x0e1733);
      for(let i=0;i<3;i++){
        const x=s*(22+46*i);
        panel.box(pale,x,0,0,45,65,3);
        panel.box(0x1a386e,x,0,0,41,61,4);
        for(let j=-2;j<=2;j++)panel.box(0x528ecd,x,j*10,2.5,41,.91,1);
        for(let j=-1;j<=1;j++)panel.box(0x548dcc,x+j*10,0,2.5,.87,61,1);
      }
      panel.finish();return g;
    });
    const dish=group(probe,0,43,0),d=body(dish,0x1a2441);
    d.cyl(iron,0,11,0,7,25);
    d.form(new T.CylinderGeometry(32,6,15,18,1,true),pale,0,26,0,1,1,1);
    d.form(ring,white,0,33,0,31,31,15,q);
    d.cyl(iron,0,43,0,2,27);d.oval(gold,0,56,0,5,5,5);
    d.finish();
    return t=>{
      drift(t);
      place(probe,684+255*sin(.146*t),227+30*cos(.39*t),-885,.86+.06*sin(t*.25),
        .15+.32*sin(t*.367),.65*sin(.35*t),-.26+.31*sin(t*.27));
      dish.rotation.z=.67*sin(t*.48);
      panels.forEach((g,i)=>g.rotation.x=.42+.76*sin(t*.52+i*.24));
    };
  }
  const factories=[city,glacier,foundry,skyport,abyss,orbit],cache=new WeakMap();
  function update(scene,map,t,reduced){
    if(!factories[map])return;
    let state=cache.get(scene);
    if(!state){state={levels:[]};cache.set(scene,state)}
    if(state.active!==map){
      if(state.current)scene.remove(state.current.root);
      if(!state.levels[map]){
        const root=new T.Group();root.name='scenery-'+map;
        state.levels[map]={root,animate:factories[map](root)};
      }
      state.current=state.levels[map];state.active=map;
      scene.add(state.current.root);
    }
    const time=reduced ? .72 : t;
    if(state.current.time!==time){
      state.current.animate(time);
      state.current.time=time;
    }
  }
  return {update};
})();
