// Articulated exosuits. Model-space Y is height, each armour panel faces local +Z.
(() => {
  'use strict';
  let haloMap;
  window.createHero3D = function createHero3D(kind=0) {
    const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
    const red=kind===1, violet=kind===2, half=Math.PI/2;
    const root=new T.Group();
    const rig=new T.Group();
    root.add(rig);
    const metal=(color,metalness=.66,roughness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness,flatShading:true});
    const ink=metal(0x101825,.53,.38), carbon=metal(0x26354a,.72,.41),
      silver=metal(violet?0xc9edff:0xc5d6e7), steel=metal(0x6b8093,.78,.25),
      shell=metal([0x1453c6,0xd82b1a,0x5632b9,0x176453,0xfffbea,0x172536][kind],.56,.26),
      deep=metal([0x0b2865,0x790e13,0x241848,0x0a352e,0x202d46,0x070e18][kind],.65,.32),
      trim=metal([0xffb32a,0xfb6618,0xacddff,0xc88936,0xffaf18,0x379498][kind],.65,.24),
      light=new T.MeshBasicMaterial({color:[0x11eaff,0xff6510,0xc366ff,0x4aff9c,0xffcb23,0x06ffce][kind]}),
      hot=new T.MeshBasicMaterial({color:[0xdbffff,0xffeb9b,0xf8ddff,0xeeffc3,0xfffcbf,0xbfffee][kind]});
    const heavy=kind===0,bastion=kind===3,falcon=kind===4,diver=kind===5, sides=[-1,1];
    const rack=[],drones=[],jets=[],pods=[],aux=[];
    let array,gyro,katana,blade;
    const nose=heavy?new T.MeshBasicMaterial({color:0xff4325}):null;
    const add=(parent,obj,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
      parent.add(obj);obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz,'YXZ');return obj;
    };
    const group=(parent,...args)=>add(parent,new T.Group(),...args);
    const mesh=(parent,geo,mat,...args)=>add(parent,new T.Mesh(geo,mat),...args);
    function cylinder(o,m,x,y,z,r,len,rx=0,rz=0,end=r,n=12){
      return mesh(o,new T.CylinderGeometry(r,end,len,n),m,x,y,z,rx,0,rz);
    }
    // Faceted plates: rows of [height, width, depth, x shift, z shift].
    function hull(o,m,rows,x=0,y=0,z=0,rx=0,ry=0,rz=0){
      const pts=[];
      let prev=null;
      const tri=(a,b,c)=>pts.push(...a,...b,...c);
      for(let i=0;i<rows.length;i++){
        const [h,w,d,u=0,v=0]=rows[i],a=w*.5,b=d*.5,e=Math.min(a,b)*.44;
        const cur=[[-a+e,h,b],[a-e,h,b],[a,h,b-e],[a,h,-b+e],[a-e,h,-b],[-a+e,h,-b],[-a,h,-b+e],[-a,h,b-e]];
        for(const pt of cur){pt[0]+=u;pt[2]+=v}
        if(prev){
          for(let j=0;j<8;j++){
            const k=(j+1)%8;
            tri(prev[j],prev[k],cur[k]);tri(prev[j],cur[k],cur[j]);
          }
        }
        if(!i||i===rows.length-1){
          for(let j=1;j<7;j++) i?tri(cur[0],cur[j],cur[j+1]):tri(cur[0],cur[j+1],cur[j]);
        }
        prev=cur;
      }
      const b=new T.BufferGeometry();
      b.setAttribute('position',new T.Float32BufferAttribute(pts,3));b.computeVertexNormals();
      return mesh(o,b,m,x,y,z,rx,ry,rz);
    }
    function panel(o,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      const a=h/2,e=Math.min(3,h*.21,w*.19,d*.19);
      return hull(o,m,[[-a,w-e*2,d-e*2],[e-a,w,d],[a-e,w,d],[a,w-e*2,d-e*2]],x,y,z,rx,ry,rz);
    }
    function strut(o,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      return mesh(o,new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
    }
    // Tapered blade with a short raised spine.
    function fin(o,m,x,y,z,w,h,d,rx,ry,rz){
      return hull(o,m,[[0,w*.61,d*.81],[h*.22,w,d],[h*.6,w*.48,d*.5],[h,.42,.42]],x,y,z,rx,ry,rz);
    }
    function disc(o,m,x,y,z,r,len,n=12){
      return cylinder(o,m,x,y,z,r,len,half,0,r,n);
    }
    function turbo(o,x,y,z,r){
      disc(o,ink,x,y,z,r,5);
      disc(o,steel,x,y,z+3,r*.89,2.8);
      disc(o,light,x,y,z+4.6,r*.78,1.4);
      disc(o,carbon,x,y,z+5.6,r*.62,1.7);
      disc(o,light,x,y,z+6.8,r*.48,1.4);
      disc(o,hot,x,y,z+7.6,r*.32,1.2);
    }
    if(!haloMap){
      const a=new Uint8Array(64*64*4);
      for(let i=0;i<4096;i++){
        const r=Math.hypot(i%64-31.5,(i>>6)-31.5)/32;
        a.set([255,255,255,Math.round(255*Math.pow(Math.max(0,1-r),2.4))],4*i);
      }
      haloMap=new T.DataTexture(a,64,64);haloMap.magFilter=T.LinearFilter;haloMap.needsUpdate=true;
    }
    const glowMaterial=new T.SpriteMaterial({map:haloMap,color:light.color,blending:T.AdditiveBlending,depthWrite:false,opacity:.84});
    function glow(o,x,y,z,w,h=w){
      const s=add(o,new T.Sprite(glowMaterial),x,y,z);s.scale.set(w,h,1);return s;
    }

    const hips=group(rig), shoulders=group(rig), helm=group(shoulders,0,129,1);
    const build=[1.16,.78,.88,1.22,.8,1.10][kind];
    hips.scale.set(build,1,build);
    shoulders.scale.set(build,1,build);
    helm.scale.set((heavy?1.14:1)/build,1,1/build);
    const tabs=[],packs=[];
    function original(){
      panel(hips,carbon,0,0,0,52,23,34);
      panel(hips,ink,0,9,0,59,13,38);
      hull(hips,steel,[[-21,13,14,0,12],[2,24,14,0,17],[10,25,9,0,18]]);
      panel(hips,deep,0,3,24,20,13,6);
      strut(hips,trim,0,6,27.5,11,3,1.6);
      hull(shoulders,ink,[[0,36,29],[24,43,33],[47,51,38],[70,64,43]]);
      for(let i=0;i<3;i++)for(const s of sides){
        panel(shoulders,i===2?deep:carbon,s*11,19+i*10,16+i,25,9,12,-.1,.17*s,.21*s);
        strut(shoulders,i===1?trim:steel,s*12,22+i*10,22+i,19,2,1,0,.17*s,.21*s);
      }
      hull(shoulders,carbon,[[40,41,38],[55,68,49],[81,90,50],[93,60,39],[101,25,28]]);
      panel(shoulders,shell,0,89,-6,74,15,43);
      cylinder(shoulders,ink,0,104,0,15,25);
      cylinder(shoulders,steel,0,104,0,15.5,5);
      for(const s of sides){
        panel(hips,shell,s*26,-4,8,20,33,28,-.23,s*.21,s*.34);
        panel(hips,steel,s*27,2,22,13,7,4,0,s*.21,s*.34);
        for(let i=0;i<2;i++)strut(hips,ink,s*30,-5-4*i,22,9,2.2,1.7,0,s*.21,s*.34);
        cylinder(shoulders,steel,s*23,35,3,4.6,47,0,-s*.24);
        cylinder(shoulders,ink,s*25,41,3,6,26,0,-s*.24);
        panel(shoulders,deep,s*26,57,14,26,20,19,.17,s*.35,.46*s);
        panel(shoulders,red?carbon:silver,s*27,68,23,34,17,15,.16,s*.43,s*.52);
        panel(shoulders,shell,s*24,81,18,44,21,24,.25,s*.28,s*.29);
        strut(shoulders,trim,s*25,76,30,29,2,1.9,.12,s*.28,s*.34);
        strut(shoulders,light,s*24,82,31,16,2.2,1.4,.12,s*.28,s*.31);
        panel(shoulders,steel,s*17,97,10,31,8,18,-.07,s*.32,s*.29);
        for(let i=0;i<3;i++)strut(shoulders,ink,s*(21+5*i),93,23,2.5,3,9,.21,0,s*.3);
      }
      const core=group(shoulders,0,70,28);
      if(heavy) {
        panel(core,ink,0,0,-2,37,33,13);
        turbo(core,0,0,2,16);
        for(const s of sides) {
          panel(shoulders,silver,s*27,56,21,20,31,12,.2,.32*s,-s*.18);
          for(let i=0;i<3;i++)strut(shoulders,ink,s*25,56-6*i,28-i,14,3,3,.1,.32*s);
          panel(shoulders,shell,s*20,32,9,24,30,38,.09,.28*s,s*.14);
        }
      }else if(red){
        for(const s of sides) {
          fin(core,trim,0,-13,2,12,48,11,.02,.1,-s*.92);
          fin(core,light,0,-8,8,5,32,4,0,0,-s*.92);
          fin(hips,deep,s*23,6,3,17,51,23,-.1,0,s*2.64);
        }
        panel(core,hot,0,1,9,9,11,5,0,0,.78);
      }else{
        panel(core,silver,0,2,0,27,27,16,0,0,.785);
        panel(core,deep,0,2,9,20,20,10,0,0,.785);
        mesh(core,new T.OctahedronGeometry(11),light,0,2,16);
        for(const s of sides){
          fin(hips,silver,s*28,0,2,17,71,17,-.37,0,2.65*s);
          fin(hips,shell,s*19,6,-7,28,108,30,-.68,0,s*2.8);
        }
      }
      const reactor=glow(core,0,0,12,47);
      // Helmet, angular visor insert and swept antennae.
      hull(helm,ink,[[-22,13,16,0,7],[-15,26,29,0,3],[-4,34,34,0,0],[12,32,30],[18,24,26]]);
      hull(helm,shell,[[3,35,35,0,-1],[14,33,33],[22,19,24,0,-3],[24,8,14,0,-4]]);
      hull(helm,deep,[[2,6,8,0,15],[13,16,11,0,13],[22,11,12,0,5],[25,4,8,0,-2]]);
      hull(helm,carbon,[[-23,10,10,0,11],[-18,15,10,0,15],[-6,20,9,0,16],[-3,7,8,0,18]]);
      for(const s of sides){
        panel(helm,steel,s*12,-11,10,7,19,14,-.28,.38*s,-.3*s);
        strut(helm,ink,s*9,-12,19,8,3,3,0,.53*s,-.48*s);
        panel(helm,silver,s*9,4,15,22,5.4,6,.09,.42*s,.40*s);
        strut(helm,light,s*8,-1,17,18,4.1,4,-.08,.47*s,.34*s);
        strut(helm,hot,s*7,-.6,19,14,1.5,2,-.08,.47*s,.34*s);
        panel(helm,deep,s*15,7,3,8,21,20,.18,.17*s,0);
        cylinder(helm,ink,s*17,-2,-3,9.7,7,0,half);
        cylinder(helm,shell,s*20,-2,-3,8.4,4,0,half);
        cylinder(helm,trim,s*22,-2,-3,6,2,0,half);
        cylinder(helm,carbon,s*23,-2,-3,5,2,0,half);
        cylinder(helm,light,s*24,-2,-3,2.5,1.5,0,half);
        if(red){
          fin(helm,shell,s*17,1,3,10,55,10,-1.16,0,-s*.51);
          fin(helm,trim,s*12,5,8,8,45,8,-.65,0,-s*.61);
          fin(helm,trim,s*19,-4,-4,6,27,9,-1.65,0,-s*.5);
        }else if(violet){
          fin(helm,silver,s*10,5,11,5,38,8,-.44,0,-.09*s);
          fin(helm,shell,s*18,3,3,8,38,8,-.72,0,-.41*s);
          fin(helm,trim,s*16,1,0,8,32,7,-1.06,0,-.93*s);
        }else{
          panel(helm,silver,18*s,2,0,12,28,32,.09);
          panel(helm,deep,19*s,11,-4,14,20,30);
          panel(helm,ink,22*s,-8,8,8,13,20);
          strut(helm,trim,25*s,-9,11,3,5,10);
          cylinder(helm,steel,18*s,20,-11,1.6,s<0?31:20);
          cylinder(helm,light,18*s,s<0?35:30,-11,2,4);
        }
      }
      if(heavy){
        helm.position.set(0,132,10);
        cylinder(shoulders,carbon,0,111,6,18,23);
        panel(helm,shell,0,14,6,41,18,35,-.1);
        panel(helm,silver,0,9,21,40,8,8);
        panel(helm,ink,0,1,21,39,13,10);
        strut(helm,light,0,1,26,35,6,1.5);
        glow(helm,1,1,32,55,22);
        strut(helm,hot,0,1,27,24,2,1.5);
        panel(helm,carbon,0,-12,18,25,16,13,-.15);
        for(let i=-2;i<=2;i++)strut(helm,ink,i*4,-12,25,2.1,10,3,-.15);
      } else if(violet){
        fin(helm,trim,0,6,14,11,43,8,-.59,0,0);
        mesh(helm,new T.OctahedronGeometry(7),light,0,14,19);
        hull(helm,silver,[[-29,1,2,0,18],[-9,18,9,0,19],[-6,4,4,0,21]]);
        strut(helm,light,0,-14,22,2,15,3,.21);
      } else {
        fin(helm,shell,0,8,8,9,52,15,-1.05,0,0);
        for(const s of sides){
          hull(helm,trim,[[3,6,7,9*s,18],[14,11,8,21*s,15],[24,6,5,32*s,11],[42,.6,1,37*s,7]]);
          fin(helm,deep,s*11,-8,10,12,23,17,.13,0,s*2.69);
        }
        panel(helm,trim,0,10,19,11,11,4,0,0,.78);
      }
      glow(helm,-5,-1,20,24,17);
      const visor=glow(helm,3,-1,heavy?33:24,54,11);
      // Twin variable sweep packs and vector nozzles.
      // A segmented woven neck guard trails the body even while the torso turns.
      const ribbon=metal([0xc9172b,0xff6e0a,0x7b51e1][kind],.21,.54);
  
      if(red)hull(shoulders,ribbon,[[98,38,40],[103,48,40],[108,39,33]],0,0,-1,0,0,.12);
      for(let i=0;red&&i<10;i++){
        const width=26-i;
        const tab=group(rig);
        hull(tab,ribbon,[[0,width,4],[14,width+3,5],[26,i===9?0.4:width-1,4]],0,0,0,0,0,half);
        strut(tab,trim,-11,width*.38,2,20,1,1.4);
        tabs.push(tab);
      }
  
      if(heavy)panel(shoulders,ink,0,72,-32,47,53,33);
      for(const s of heavy?sides:[]){
        const pack=group(shoulders,s*23,71,-44);
        hull(pack,carbon,[[-30,18,23],[-6,27,28],[30,23,20,0,4],[44,16,17,0,6]]);
        panel(pack,shell,s*8,6,-12,17,53,17,.2,0,-s*.05);
        for(let i=0;i<3;i++)strut(pack,light,s*16,2+i*7,-11,3,3,12,.16);
        // Independent counterweight and twin telescoping artillery tubes.
        const gun=group(shoulders,30*s,83,-45);
        panel(gun,deep,0,9,0,29,52,34);
        panel(gun,silver,0,27,0,26,14,30);
        cylinder(gun,ink,0,61,0,10,62);
        const slide=group(gun);
        cylinder(slide,steel,0,60,0,9,33);
        cylinder(slide,trim,0,68,0,11,5);
        panel(slide,shell,0,87,0,22,29,25);
        strut(slide,light,-11,89,0,2,12,5);
        cylinder(slide,steel,0,104,0,12,11);
        cylinder(slide,ink,0,110,0,9,3);
        cylinder(slide,light,0,112,0,5,2);
        const mount=group(shoulders);
        cylinder(mount,steel,0,-32,0,9,64);
        cylinder(mount,carbon,0,-47,0,12,34);
        cylinder(mount,trim,0,-30,0,13,5);
        rack.push({gun,slide,mount,s});
        cylinder(pack,steel,0,-31,0,10,18,0,0,13);
        cylinder(pack,ink,0,-40,0,11.5,3);
        cylinder(pack,light,0,-43,0,9,3);
        const flame=group(pack,0,-44,0,Math.PI);
        fin(flame,light,0,0,0,12,55,12,0,0,0);
        fin(flame,hot,0,0,1,13,32,13,0,0,0);
        glow(flame,0,14,8,46,77);
        packs.push({pack,flame,s});
      }
      if(red){
        // Lacquered long scabbard, pierced guard and bound sword hilt.
        katana=group(rig);
        hull(katana,ink,[[-162,3,5,-9],[-112,12,11,-3],[-10,16,16],[27,16,16]]);
        strut(katana,shell,-3,-42,7,7,130,4,0,0,-.04);
        strut(katana,trim,-4,-95,6,12,5,9);
        strut(katana,trim,-7,-129,1,11,7,10);
        panel(katana,trim,0,29,0,36,6,24);
        cylinder(katana,ink,0,67,0,6,73);
        for(let i=0;i<8;i++)cylinder(katana,i%3?deep:trim,0,40+i*8,0,7,4,0,.16);
        cylinder(katana,trim,0,104,0,8,7);
      }
      if(violet){
        // The gravitational cage keeps its plane independent from torso twists.
        array=group(rig,-38,198,-148,0,.38,-.04);
        gyro=group(array);
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          mesh(gyro,new T.TorusGeometry(105,5.5,6,12,.595),silver,0,0,0,0,0,a+.095);
          mesh(gyro,new T.TorusGeometry(112,2.3,6,12,.66),light,0,0,0,0,0,a+.06);
          mesh(gyro,new T.TorusGeometry(96,1.6,5,10,.47),hot,0,0,0,0,0,a+.155);
          const x=Math.cos(a),y=Math.sin(a);
          panel(gyro,deep,106*x,106*y,2,24,15,18,0,0,a);
          panel(gyro,light,108*x,108*y,13,11,11,5,0,0,a+.785);
          fin(gyro,trim,110*x,110*y,3,15,i%2?17:32,13,0,0,a-half);
          strut(gyro,light,85*x,85*y,0,11,3,2,0,0,a);
          // Four floating glyphs bridge the two rotating tracks.
          if(i%2===1){
            strut(gyro,light,75*x-4*y,75*y+4*x,0,3.8,17,1.4,0,0,a-.68);
            strut(gyro,hot,74*x,74*y,0,12,3,1.6,0,0,a);
            strut(gyro,light,73*x+4*y,73*y-4*x,0,3.8,17,1.4,0,0,a-.68);
          }
          mesh(gyro,new T.TorusGeometry(62,1.3,5,8,.55),light,0,0,0,0,0,a+.11);
        }
        for(const s of sides)for(const k of [0,1]){
          const drone=group(rig);
          hull(drone,deep,[[-49,1,3],[-15,18,16],[8,25,21],[27,17,14],[54,1,1]]);
          for(const j of sides){
            fin(drone,silver,j*6,-4,5,10,k?51:70,12,-.06,0,-j*.18);
            fin(drone,light,j*7,-15,8,4,43,5,0,0,-j*.13);
          }
          panel(drone,silver,0,-4,12,19,19,8,0,0,.785);
          panel(drone,shell,0,-4,17,13,13,6,0,0,.785);
          panel(drone,hot,0,-4,21,7,7,3,0,0,.785);
          glow(drone,0,-4,25,38);
          if(s===-1)aux.push(group(drone,0,-4,25));
          fin(drone,light,0,-12,4,8,47,8,0,0,Math.PI);
          drones.push({drone,s,k});
        }
      }
      // Hip, knee and foot armour. Long bones are authored along negative Y.
      const legs=[];
      for(const s of sides){
        const upper=group(rig),lower=group(rig),foot=group(rig);
        cylinder(upper,ink,0,-37,0,11,75);
        panel(upper,steel,0,-34,1,28,48,32,-.05);
        hull(upper,red?carbon:silver,[[-56,20,25,0,4],[-39,30,29,0,6],[-10,36,28,0,4],[-5,28,24]],0,0,0);
        panel(upper,shell,14*s,-26,-2,13,43,29,.11,-.23*s,.07*s);
        panel(upper,deep,1,-16,17,22,24,9,-.07);
        panel(upper,deep,s*14,-42,4,9,19,14,-.12);
        strut(upper,trim,s*18,-40,4,2,9,4,-.12);
        for(let i=0;i<3;i++)strut(upper,carbon,0,-37-i*5,20-i*.28,14,2,3,-.13);
        cylinder(lower,ink,0,0,0,14,34,0,half);
        cylinder(lower,steel,0,0,0,10,37,0,half);
        cylinder(lower,trim,0,0,0,6,38,0,half);
        cylinder(lower,ink,0,0,0,4.5,39,0,half);
        cylinder(lower,light,0,0,0,3,40,0,half);
        cylinder(lower,carbon,0,-44,0,12,68);
        cylinder(lower,steel,-s*11,-39,3,4,52);
        hull(lower,deep,[[-69,22,23],[-47,36,35,0,-4],[-20,40,40,0,-6],[-4,26,25]]);
        hull(lower,shell,[[-66,20,17,0,5],[-47,30,30,0,3],[-17,40,28,0,5],[-11,27,22,0,6]]);
        hull(lower,steel,[[-55,9,8,0,15],[-20,18,9,0,18],[-9,10,9,0,19]]);
        strut(lower,light,0,-32,21,3.5,20,2,.13);
        panel(lower,shell,s*16,-34,-1,9,34,23,-.18,-.14*s,-s*.05);
        panel(lower,steel,s*20,-34,0,4,21,13,-.18,-.14*s,-s*.05);
        strut(lower,light,s*22,-34,0,1.6,13,3,-.18,-.14*s,-s*.05);
        panel(lower,ink,0,-3,16,27,23,14);
        hull(lower,red?deep:silver,[[-17,10,10,0,20],[0,25,13,0,23],[16,16,10,0,19]]);
        panel(lower,shell,0,5,29,16,12,4,.17);
        strut(lower,light,0,3,31,9,2,2);
        panel(lower,trim,0,-61,2,28,8,31);
        fin(lower,red?trim:deep,14*s,-45,-7,12,55,13,-.53,0,-.16*s);
        for(let i=0;i<3;i++)strut(lower,ink,18*s,-23-i*6,2,4,3,15,.28);
        // Pivot at ankle, foot sole 15 units below origin.
        panel(foot,ink,0,-11,9,33,8,56);
        panel(foot,steel,0,-7,7,34,4,52);
        hull(foot,shell,[[-7,34,52,0,9],[1,32,52,0,9],[11,27,30,0,3],[17,19,21]]);
        panel(foot,carbon,0,2,30,31,10,17,.26);
        strut(foot,trim,0,5,37,20,2,3);
        strut(foot,light,s*16,0,16,2,3,14);
        panel(foot,deep,0,4,-14,32,19,15);
        if(heavy){
          panel(upper,shell,s*17,-31,9,16,41,30,-.24);
          panel(lower,ink,s*18,-32,-8,21,69,42);
          for(let i=0;i<8;i++)panel(lower,steel,s*28,-6-7.3*i,-8,6,5,37);
          hull(lower,silver,[[-68,22,11,0,17],[-43,44,22,0,16],[-3,46,21,0,17],[16,31,12,0,20]]);
          panel(lower,shell,0,-17,27,36,48,12);
          panel(lower,trim,0,-31,34,29,7,3);
          strut(lower,light,0,-13,34,22,4,3);
          panel(foot,silver,0,-1,29,40,16,25,.13);
          for(let i=0;i<4;i++)panel(foot,ink,0,-10,-15+15*i,41,9,11);
        }else if(red){
          fin(lower,trim,11*s,-44,-16,7,61,12,-.74,0,-.18*s);
          fin(lower,shell,11*s,-40,-12,15,65,15,-.65,0,-.24*s);
        }else{
          fin(lower,silver,16*s,-28,-9,14,60,19,-.48,0,-.42*s);
          const plume=group(foot,0,-14,1,Math.PI);
          cylinder(foot,light,0,-14,2,12,3);
          fin(plume,light,0,0,0,16,28,14,0,0,0);
          fin(plume,hot,0,0,3,10,20,10,0,0,0);
          glow(plume,0,10,6,50,59);
          jets.push(plume);
        }
        upper.scale.x=lower.scale.x=foot.scale.x=heavy?1.09:red?.77:.79;
        upper.scale.z=lower.scale.z=foot.scale.z=heavy?1.07:red?.75:.72;
        legs.push({s,upper,lower,foot});
      }
      const arms=[];
      for(const s of sides){
        const upper=group(rig),cap=group(rig),fore=group(rig);
        cylinder(upper,ink,0,-28,0,12,60);
        cylinder(upper,steel,0,-16,0,16,19);
        cylinder(upper,trim,0,-25,0,15,4);
        panel(upper,carbon,0,-36,0,25,21,26);
        panel(upper,red?deep:silver,0,-33,11,24,23,11,-.06);
        panel(upper,shell,s*10,-34,1,12,19,18);
        cylinder(upper,ink,0,-56,0,12,31,0,half);
        cylinder(upper,steel,0,-56,0,8,32,0,half);
        cylinder(upper,light,0,-56,0,5,33,0,half);
        // Floating lames over the ball joint.
        panel(cap,ink,0,-4,0,41,36,42);
        hull(cap,deep,[[-20,50,46,s*6],[-2,48,53,s*4],[11,38,45]]);
        hull(cap,shell,[[-9,61,55,s*8],[-1,58,60,s*6],[16,43,55,s],[23,26,38,-s*4]]);
        panel(cap,silver,s*9,7,27,30,11,7,.24,s*.13,-s*.29);
        panel(cap,ink,s*4,7,31,19,5,2,0,0,-s*.29);
        strut(cap,light,s*4,7,32,14,2,2,0,0,-s*.29);
        panel(cap,trim,s*10,-10,26,31,4,5,0,.11*s,-.16*s);
        for(let i=-1;i<=1;i++){
          strut(cap,carbon,s*28,4,i*9,8,6,4,0,0,-.7*s);
          strut(cap,steel,s*31,-12,i*12,4,11,7,0,0,-.38*s);
        }
        upper.scale.x=upper.scale.z=build;
        if(red){
          if(s===-1){
            cap.scale.set(.83,.93,.84);
            for(let i=0;i<3;i++){
              panel(cap,i===1?deep:shell,-25-i*4,8-i*14,0,28,16,61,.04,0,-.19);
              panel(cap,trim,-25-i*4,3-i*14,29,25,4,5,0,0,-.19);
              strut(cap,trim,-39-i*4,1-i*14,0,3,4,51);
            }
            fin(cap,shell,-19,3,-4,20,57,25,-.77,0,.72);
            fin(cap,trim,-22,7,3,7,50,10,-.64,0,.83);
          }else cap.scale.set(.59,.61,.6);
        }else if(violet){
          cap.scale.set(.72,.79,.78);
          fin(cap,trim,s*18,5,-4,23,83,26,-.52,0,-s*.59);
          fin(cap,shell,s*28,1,-2,15,66,18,-.73,0,-s*.82);
          fin(cap,light,s*20,9,7,7,59,8,-.54,0,-s*.61);
          panel(cap,light,0,3,30,10,10,6,0,0,.78);
        }else{
          // Box launchers: armour perimeter, recessed round cells and live warheads.
          const pod=group(cap);
          pods.push({pod,s});
          aux.push(group(pod,s*13,38,47));
          panel(pod,ink,s*13,24,-3,62,38,67);
          panel(pod,shell,s*13,30,-3,63,39,70);
          panel(pod,silver,s*13,30,32,60,37,8);
          panel(pod,carbon,s*13,30,37,55,33,6);
          for(let j=-1;j<=1;j++)for(const y of [22,38]){
            disc(pod,ink,s*13+17*j,y,40,7.4,4,8);
            disc(pod,nose,s*13+17*j,y,42,5.2,4,8);
            disc(pod,trim,s*13+17*j,y,44,2.5,2,8);
          }
          for(let j=-2;j<=2;j++)strut(pod,steel,s*45,26,j*11,5,21,6,-.21);
          strut(pod,trim,s*13,50,-6,39,2,7);
          cap.scale.set(1.06,1.02,1.04);
        }
        arms.push({s,upper,cap,fore});
      }
      const arm=arms[0].fore, cannon=arms[1].fore;
      // Forearms face local +Z. Independent recoil carriage and rotating barrel.
      const sleeve=group(cannon),barrel=group(sleeve);
      disc(cannon,carbon,0,0,12,15,34);
      disc(cannon,steel,0,0,18,22,17);
      disc(cannon,ink,0,0,28,23,7);
      disc(cannon,trim,0,0,30,24,3);
      if(violet){
        disc(sleeve,silver,0,0,38,22,15);
        disc(sleeve,deep,0,0,44,20,9);
        for(let i=0;i<4;i++){
          const a=group(barrel,0,0,0,0,0,i*half);
          fin(a,silver,0,16,28,12,63,14,half-.23,0,0);
          fin(a,light,0,14,28,7,55,9,half-.16,0,0);
        }
        mesh(sleeve,new T.IcosahedronGeometry(17,0),light,0,0,74);
        mesh(sleeve,new T.TorusGeometry(28,2,5,24),hot,0,0,73);
        mesh(sleeve,new T.TorusGeometry(33,2,5,24),light,0,0,60);
      }else{
        disc(sleeve,deep,0,0,51,23,44);
        disc(sleeve,carbon,0,0,68,24,11);
        disc(sleeve,steel,0,0,77,20,11);
        disc(sleeve,trim,0,0,76,22,4);
        for(let i=0;i<6;i++){
          const a=group(barrel,0,0,0,0,0,i*Math.PI/3);
          panel(a,shell,0,21,48,20,13,41);
          panel(a,ink,0,27,47,12,4,24);
          strut(a,light,0,29,48,6,2,16);
          panel(a,steel,0,23,67,16,11,13,.22);
          strut(a,trim,0,23,30,13,5,5);
          panel(a,steel,0,17,12,10,9,15,-.25);
          if(!red){
            panel(a,deep,0,19,77,10,7,13,.18);
            strut(a,light,0,20,83,6,4,3);
          }
        }
        if(red){
          for(const s of sides){
            fin(sleeve,shell,0,19*s,32,15,72,17,half-s*.17,0,0);
            fin(sleeve,trim,0,27*s,44,10,60,10,half-s*.07,0,0);
            fin(sleeve,light,0,28*s,55,6,45,8,half-s*.12,0,0);
          }
        }else{
          for(const s of sides) {
            panel(sleeve,carbon,s*26,0,51,16,20,58);
            strut(sleeve,light,s*33,0,51,5,9,44);
            panel(sleeve,silver,s*27,0,74,19,22,10);
            strut(sleeve,hot,s*36,0,51,2,3,32);
          }
        }
        turbo(sleeve,0,0,82,19);
      }
      const muzzle=group(sleeve,0,0,91);
      const gunGlow=glow(sleeve,0,0,95,41);
      disc(arm,ink,0,0,24,15,52);
      disc(arm,steel,0,0,41,17,14);
      panel(arm,deep,0,0,20,39,34,37);
      panel(arm,shell,0,9,19,33,27,39,.11);
      panel(arm,trim,0,21,18,19,5,23,.11);
      panel(arm,carbon,0,23,16,10,5,19,.11);
      strut(arm,light,0,26,16,5,3,13,.11);
      for(const s of sides){
        panel(arm,steel,s*17,5,21,9,22,26,.17,-s*.19);
        strut(arm,light,s*21,7,19,3,4,17,0,-s*.19);
        fin(arm,red?trim:shell,s*13,10,27,10,red?58:38,10,-.84,0,-s*.16);
      }
      disc(arm,trim,0,0,43,18,5);
      if(red){
        // Wrist blade projects behind the elbow and folds flush for close combat.
        blade=group(arm,-8,18,17);
        hull(blade,trim,[[0,11,7],[28,19,10],[116,9,8,-8],[155,.3,.4,-16]]);
        hull(blade,light,[[7,7,5,1,4],[30,13,7,2,6],[113,7,6,-6,4],[152,.2,.2,-15,1]]);
        for(const side of sides){
          hull(blade,light,[[14,12,4,0,side*6],[105,8,2,-6,side*4],[155,.3,.5,-16,side]]);
          hull(blade,hot,[[20,5,3,-9,side*5],[100,5,3,-12,side*3],[154,.5,.5,-16,side]]);
        }
        glow(blade,-7,84,6,51,48);
        panel(blade,carbon,0,10,0,28,19,15);
        panel(blade,shell,0,18,0,22,16,14);
      }else if(heavy){
        panel(arm,deep,-9,20,18,49,26,66);
        panel(arm,silver,-10,30,17,45,15,49);
        for(let i=0;i<3;i++)strut(arm,ink,-10,38,i*9+5,34,2,4);
        strut(arm,light,-34,23,18,5,8,48);
      }
      arm.scale.x=arm.scale.y=heavy?1.16:.87;
      cannon.scale.x=cannon.scale.y=heavy?1.19:red?.66:.91;
      return {legs,arms,sleeve,barrel,muzzle,gunGlow,visor,reactor};
    }
    // The second squad has its own hulls, loadouts and secondary articulation.
    // It shares the two-bone limb targets and wrist sockets, including tracking.
    function expedition(){
      const legs=[],arms=[],wings=[],cables=[],plumes=[];
      let shield,shellPack,pupil;
      const core=group(shoulders,0,72,bastion?39:diver?36:27);
      const ball=(o,m,x,y,z,w,h,d)=>{
        const node=mesh(o,new T.SphereGeometry(1,16,10),m,x,y,z);node.scale.set(w,h,d);return node;
      };
      const ring=(o,m,x,y,z,r,d,n=20)=>mesh(o,new T.TorusGeometry(r,d,6,n),m,x,y,z);
      const hex=(o,m,x,y,z,r,len)=>disc(o,m,x,y,z,r,len,6);
      const jewel=(o,m,x,y,z,r)=>mesh(o,new T.OctahedronGeometry(r),m,x,y,z);
      // Raised gilded plates repeat the defensive crest across armour and shield.
      function scute(o,x,y,z,r,inset){
        hex(o,trim,x,y,z,r,7);
        hex(o,deep,x,y,z+4,r*.90,6);
        hex(o,shell,x,y,z+7,r*.77,5);
        if(inset){
          hex(o,trim,x,y,z+10,r*.52,4);
          hex(o,ink,x,y,z+13,r*.42,4);
          hex(o,light,x,y,z+15,r*.31,3);
          jewel(o,hot,x,y,z+17,r*.22);
        }
      }
      function port(o,x,y,z,r){
        disc(o,carbon,x,y,z,r,8);
        ring(o,trim,x,y,z+4,r*.84,2.1);
        disc(o,ink,x,y,z+5,r*.7,3);
        ring(o,light,x,y,z+7,r*.53,1.6);
        disc(o,hot,x,y,z+8,r*.20,3);
      }
      function pinion(o,x,y,z,w,len,s,rot){
        const feather=group(o,x,y,z,0,0,-s*rot);
        hull(feather,shell,[[0,w*.4,7],[.21*len,w,13],[len*.68,w*.72,7,w*s*.23],[len,1,1,w*s*.23]]);
        hull(feather,trim,[[3,w*.18,5,-w*s*.11,5],[len*.25,w*.41,5,-w*s*.28,6],[len*.96,1,1,w*s*.2,2]]);
        fin(feather,deep,w*s*.24,7,5,w*.23,len*.63,4,0,0,0);
        fin(feather,light,w*s*.09,8,8,w*.15,len*.63,3,0,0,0);
      }
      // Pelvis couplings are independent from the twisting upper hull.
      panel(hips,ink,0,-1,0,61,26,36);
      panel(hips,steel,0,8,0,59,9,39);
      hull(hips,shell,[[-19,11,8,0,16],[0,27,19,0,18],[14,31,9,0,18]]);
      panel(hips,trim,0,3,27,17,6,5);
      cylinder(shoulders,steel,0,28,0,18,59);
      for(let i=0;i<4;i++)cylinder(shoulders,i%2?carbon:deep,0,10+i*10,0,23+i,9,0,0,21+i,8);
      for(const s of sides){
        cylinder(shoulders,ink,s*22,33,-3,5,51,0,-s*.22);
        cylinder(shoulders,trim,s*24,39,-3,5.6,16,0,-s*.22);
      }
      cylinder(shoulders,ink,0,100,0,16,32);
      cylinder(shoulders,trim,0,103,0,18,7);
      if(bastion){
        // Xuan Yue: sloped breastplate, crenellated helm and overlapping carapace.
        hull(shoulders,deep,[[24,46,41],[48,82,65],[85,95,68],[99,68,51],[107,45,42]]);
        scute(core,0,-3,-3,22,true);
        for(const s of sides){
          panel(hips,deep,s*26,-10,9,23,43,36,-.26,s*.18,.17*s);
          for(let i=0;i<3;i++)panel(hips,i===1?trim:shell,s*27,-i*12+2,25+i*2,22,12,8,-.32,s*.35,.13*s);
          panel(shoulders,shell,s*29,76,23,43,44,30,.27,s*.49,.29*s);
          panel(shoulders,trim,s*25,92,24,43,7,26,.2,s*.37,.27*s);
          for(let i=0;i<3;i++)strut(shoulders,ink,s*30,77-6*i,38-i,16,3,4,.28,s*.42,.22*s);
          panel(shoulders,trim,s*23,51,25,24,10,18,0,s*.37,.43*s);
          aux.push(group(shoulders,s*30,85,38));
          panel(shoulders,light,s*30,85,37,10,4,6,0,s*.3,.23*s);
        }
        helm.position.set(0,126,10);
        hull(helm,ink,[[-23,24,25,0,8],[-13,40,48],[16,47,42],[24,26,38]]);
        hull(helm,shell,[[4,53,52],[12,56,54],[26,29,34],[29,15,20]]);
        panel(helm,trim,0,5,23,52,5,12);
        panel(helm,light,0,-2,24,33,4,3);
        panel(helm,hot,0,-2,26,14,2,3);
        panel(helm,deep,0,-14,21,22,15,11);
        for(let i=-2;i<=2;i++)strut(helm,trim,4*i,-14,27,2,11,2);
        for(const s of sides){
          panel(helm,shell,21*s,-8,7,12,27,31,-.24,s*.28,-s*.13);
          hull(helm,trim,[[5,11,15,s*18,-3],[15,17,15,s*28,-9],[28,10,10,s*34,-12],[43,1,1,s*31,-11]]);
        }
        scute(helm,0,14,26,9,false);
        shellPack=group(rig,-57,185,-68,0,-.71,-.09);
        ball(shellPack,deep,0,0,0,88,107,33);
        ring(shellPack,trim,0,0,2,88,6,12).scale.y=1.2;
        ring(shellPack,shell,0,0,-8,81,7,12).scale.y=1.2;
        scute(shellPack,0,0,28,38,true);
        for(let i=0;i<6;i++){
          const angle=i*Math.PI/3;
          const x=Math.cos(angle),y=Math.sin(angle);
          scute(shellPack,59*x,68*y,18,32,false);
          fin(shellPack,trim,x*79,y*94,0,18,i===3?32:25,22,.1,0,angle-half);
          hex(shellPack,light,72*x,81*y,28,4,2);
        }
      }else if(falcon){
        // Sun lance: a jet intake at the waist, nosecone chest, falcon mask.
        hull(shoulders,deep,[[41,41,31],[64,76,42],[89,89,41],[98,57,32]]);
        hull(shoulders,shell,[[14,12,13,0,16],[48,39,23,0,18],[75,56,28,0,20],[90,32,23,0,18]]);
        hull(shoulders,carbon,[[37,4,7,0,27],[64,23,9,0,32],[81,15,6,0,31]]);
        jewel(core,trim,0,0,10,14);
        jewel(core,light,0,0,17,8);
        for(const s of sides){
          fin(hips,shell,s*24,5,3,21,52,17,-.53,0,s*2.59);
          hull(shoulders,trim,[[56,6,6,s*4,35],[76,17,13,s*31,27],[95,9,13,s*46,6]]);
          panel(shoulders,shell,s*34,82,12,33,26,27,.25,.3*s,.55*s);
          for(let i=0;i<3;i++)strut(shoulders,ink,s*(26+i*6),82+i*2,28-i*2,3,12,4,0,.34*s,-.32*s);
        }
        helm.position.set(0,128,2);
        hull(helm,ink,[[-21,14,16,0,9],[-7,32,34,0,4],[10,34,35],[17,26,25]]);
        hull(helm,shell,[[-1,9,17,0,18],[8,37,41,0,1],[20,29,38,0,-4],[24,10,25,0,-9]]);
        hull(helm,trim,[[-23,2,3,0,25],[-9,14,16,0,23],[5,13,24,0,17],[10,7,16,0,14]]);
        fin(helm,trim,0,9,-1,8,54,16,-.84,0,0);
        for(const s of sides){
          strut(helm,light,s*11,-1,18,16,5,5,0,s*.39,s*.47);
          fin(helm,shell,s*14,-12,4,11,48,16,-.86,0,-.52*s);
          fin(helm,trim,s*16,-4,0,5,35,14,-.93,0,-.74*s);
          panel(helm,silver,s*12,-12,11,7,15,11,-.22,.37*s,-.31*s);
        }
        // Two independently hinged feather assemblies, each carrying a thruster.
        for(const s of sides){
          const wing=group(rig,0,220,-54);
          panel(wing,deep,42*s,8,-4,107,24,23,0,0,s*.45);
          hull(wing,shell,[[4,28,15,25*s],[14,59,21,47*s],[43,57,13,86*s],[60,14,8,111*s]]);
          strut(wing,trim,s*76,32,9,104,6,8,0,0,s*.54);
          for(let i=0;i<5;i++)pinion(wing,(87-i*10)*s,36-i*13,-6+i*3,27,116-i*5,s,.91+i*.35);
          port(wing,44*s,8,19,17);
          flattenMounts(wing);
          const fan=group(wing,s*40,-4,-3,-.63);
          cylinder(fan,steel,0,-14,0,13,31,0,0,17);
          cylinder(fan,deep,0,-28,0,17,9);
          cylinder(fan,light,0,-34,0,12,5);
          const flame=group(fan,0,-35,0,Math.PI);
          fin(flame,light,0,0,0,16,66,16,0,0,0);
          fin(flame,hot,0,0,5,12,40,12,0,0,0);
          glow(flame,0,14,8,45,76);
          wings.push({s,wing,flame});
          aux.push(group(wing,s*44,8,28));
        }
      }else{
        // Pressure hull, stacked oxygen tanks and a nested optical aperture.
        ball(shoulders,deep,0,66,0,47,56,38);
        cylinder(shoulders,carbon,0,59,0,43,57,0,0,31,14);
        for(let i=0;i<3;i++)cylinder(shoulders,i===1?light:steel,0,39+i*8,0,37+i*2,4);
        cylinder(shoulders,shell,0,86,0,47,19,0,0,41);
        cylinder(shoulders,trim,0,96,0,47,6);
        port(core,0,1,4,18);
        for(const s of sides){
          panel(hips,deep,26*s,-3,3,23,29,28);
          cylinder(hips,steel,27*s,-5,-10,9,33);
          cylinder(shoulders,steel,s*27,66,-37,16,90);
          ball(shoulders,shell,s*27,111,-37,16,14,16);
          for(let j=0;j<3;j++)cylinder(shoulders,j===1?light:ink,s*27,36+j*31,-37,17.5,6);
          // Ribbed hoses run from the respirator to the diving suit.
          const hose=new T.CatmullRomCurve3([V(s*16,112,19),V(s*29,96,36),V(s*34,59,30),V(s*31,34,17),V(s*21,21,2)]);
          mesh(shoulders,new T.TubeGeometry(hose,16,5,7,false),ink);
          for(let j=0;j<9;j++) {
            const t=.08+j*.10,point=hose.getPoint(t);
            cylinder(shoulders,j===3?light:steel,point.x,point.y,point.z,6.2,3).quaternion.setFromUnitVectors(V(0,1,0),hose.getTangent(t));
          }
        }
        helm.position.set(0,120,10);
        ball(helm,shell,0,0,-2,38,37,36);
        ring(helm,steel,0,1,20,32,6);
        ring(helm,trim,0,1,26,29,3);
        ring(helm,light,0,1,29,25,2.4);
        ball(helm,ink,0,1,26,25,25,12);
        pupil=group(helm,0,1,38);
        port(pupil,0,0,0,13);
        glow(pupil,0,0,10,36);
        for(let j=0;j<10;j++){
          const a=j*Math.PI/5;
          disc(helm,carbon,32*Math.cos(a),1+32*Math.sin(a),26,3,4,6);
        }
        for(const s of sides){
          cylinder(helm,carbon,34*s,-1,-2,14,13,0,half);
          cylinder(helm,light,40*s,-1,-2,10,3,0,half);
          panel(helm,silver,15*s,31,4,8,14,14);
        }
        // Four segmented, servo-driven tentacles curve around the rear silhouette.
        for(let i=0;i<4;i++){
          const chain=[];
          for(let j=0;j<7;j++){
            const bone=group(rig), r=12-j*.91;
            cylinder(bone,carbon,0,15,0,r*.82,32,0,0,r,8);
            cylinder(bone,shell,0,16,0,r+1,15,0,0,r+3,8);
            cylinder(bone,light,0,24,0,r+.6,3,0,0,r+1,8);
            cylinder(bone,steel,0,5,0,r+1,3,0,0,r+1,8);
            chain.push(bone);
          }
          const claw=group(rig);
          ball(claw,steel,0,2,0,11,12,11);
          for(const s of sides) {
            hull(claw,shell,[[0,8,8,s*4],[13,11,11,s*12],[29,3,6,s*7]]);
            fin(claw,trim,s*12,12,3,4,16,3,0,0,s*.33);
          }
          jewel(claw,light,0,16,0,8);glow(claw,0,16,7,35);
          if(i<2)aux.push(group(claw,0,16,0));
          cables.push({chain,claw});
        }
      }
      const reactor=glow(core,0,0,diver?14:20,46);
      const visor=glow(helm,0,0,diver?49:29,55,12);
      for(const s of sides){
        const upper=group(rig),lower=group(rig),foot=group(rig);
        cylinder(upper,carbon,0,-35,0,13,72);
        cylinder(lower,ink,0,-37,0,12,74);
        cylinder(lower,steel,0,0,0,13,32,0,half);
        cylinder(lower,trim,0,0,0,8,35,0,half);
        if(bastion){
          hull(upper,deep,[[-59,31,34],[-32,46,47],[-6,39,38]]);
          for(let i=0;i<3;i++)panel(upper,shell,s*9,-18-i*15,14,34,18,24,-.21,s*.45,.18*s);
          hull(lower,shell,[[-76,42,46],[-52,52,55],[-11,54,59],[4,32,35]]);
          for(const h of [-59,-19])panel(lower,trim,0,h,0,54,7,59);
          scute(lower,0,-5,27,23,true);
          panel(lower,deep,s*26,-34,0,9,50,32);
          for(let j=-1;j<=1;j++)strut(lower,trim,s*31,-32,9*j,3,29,4);
          panel(foot,ink,0,-9,8,52,12,72);
          panel(foot,shell,0,1,12,49,18,64);
          for(let j=-1;j<=1;j++)panel(foot,trim,j*16,-3,35,13,17,23,.35);
        }else if(falcon){
          hull(upper,shell,[[-61,15,19],[-21,29,30],[-10,24,29]]);
          strut(upper,trim,0,-32,14,7,29,5);
          hull(lower,shell,[[-73,17,21],[-44,30,33],[-18,33,36],[3,16,19]]);
          fin(lower,trim,0,-12,17,13,47,14,.17,0,0);
          for(let i=0;i<3;i++)fin(lower,i===1?trim:shell,s*10,-53+i*10,-3,9,54,13,-.89,0,-.25*s);
          panel(lower,light,0,-33,16,4,18,4);
          panel(foot,deep,0,-6,4,23,18,41);
          for(const j of sides)fin(foot,trim,j*7,-3,7,11,39,12,half+.25,j*.18,0);
          panel(foot,shell,0,6,8,24,16,31,.23);
        }else{
          cylinder(upper,shell,0,-33,0,21,40,0,0,17);
          cylinder(upper,trim,0,-48,0,19,7);
          cylinder(lower,shell,0,-36,0,25,62,0,0,19);
          for(let i=0;i<4;i++)cylinder(lower,i===1?light:steel,0,-17-i*12,0,25-i,4);
          port(lower,0,-3,16,16);
          cylinder(lower,steel,19*s,-40,-8,6,53);
          panel(foot,ink,0,-10,12,43,10,71);
          panel(foot,shell,0,1,7,37,20,48);
          for(const j of sides)panel(foot,trim,j*10,-5,34,12,6,30,.14);
        }
        legs.push({s,upper,lower,foot});
      }
      for(const s of sides){
        const upper=group(rig),cap=group(rig),fore=group(rig);
        cylinder(upper,ink,0,-27,0,13,59);
        cylinder(upper,steel,0,-29,0,16,22);
        cylinder(upper,trim,0,-41,0,15,5);
        cylinder(upper,carbon,0,-56,0,12,31,0,half);
        if(bastion){
          hull(cap,deep,[[-27,52,53,s*9],[-5,75,67,s*7],[18,65,63],[30,38,40]]);
          for(let i=0;i<3;i++){
            panel(cap,shell,s*(5+i*7),15-i*13,0,61,20,66,0,0,-.16*s);
            panel(cap,trim,s*(5+i*7),9-i*13,0,63,5,68,0,0,-.16*s);
          }
          scute(cap,s*6,7,32,18,true);
          fin(cap,trim,s*25,6,-5,14,37,18,-.37,0,-s*.83);
          disc(fore,deep,0,0,19,23,52,8);
          disc(fore,trim,0,0,39,25,7,8);
          fore.scale.x=fore.scale.y=1.32;
        }else if(falcon){
          hull(cap,shell,[[-13,33,37],[-1,46,42],[18,27,29,s*4]]);
          pinion(cap,s*10,3,0,20,49,s,1.05);
          panel(cap,trim,0,1,21,31,6,5,0,0,.39*s);
          disc(fore,shell,0,0,20,17,44,9);
          disc(fore,trim,0,0,38,18,6,9);
          for(let j=0;j<2;j++)fin(fore,j===0?shell:trim,0,9+j*5,34,12,56-j*7,12,-1.1,0,.09);
          fore.scale.x=fore.scale.y=.83;
        }else{
          ball(cap,shell,0,0,0,34,31,32);
          port(cap,0,1,26,18);
          cylinder(cap,steel,29*s,1,0,20,11,0,half);
          cylinder(cap,light,34*s,1,0,13,5,0,half);
          cylinder(cap,ink,37*s,1,0,9,4,0,half);
          disc(fore,carbon,0,0,22,20,48);
          for(let i=0;i<4;i++)disc(fore,i===2?light:steel,0,0,8+i*11,23,5);
        }
        arms.push({s,upper,cap,fore});
      }
      const arm=arms[0].fore,cannon=arms[1].fore,sleeve=group(cannon),barrel=group(sleeve);
      if(bastion){
        shield=group(rig);
        hex(shield,deep,0,0,0,64,21);
        hex(shield,trim,0,0,10,62,8);
        hex(shield,shell,0,0,15,55,9);
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3;
          scute(shield,37*Math.cos(a),37*Math.sin(a),19,19,false);
          hex(shield,light,37*Math.cos(a),37*Math.sin(a),29,5,2);
        }
        scute(shield,0,0,22,23,true);
        for(let j=0;j<5;j++)hex(sleeve,j%2?trim:deep,0,0,44+j*8,24,8);
        hex(sleeve,shell,0,0,76,24,13);
        turbo(sleeve,0,0,83,20);
      }else if(falcon){
        disc(sleeve,deep,0,0,53,16,47);
        for(const s of sides){
          fin(sleeve,shell,s*14,0,27,19,73,22,half,s*.03,0);
          fin(sleeve,trim,0,s*14,29,9,73,12,half,0,0);
        }
        turbo(sleeve,0,0,82,14);
      }else{
        disc(sleeve,steel,0,0,46,22,28);
        for(const s of sides){
          panel(sleeve,shell,0,22*s,65,25,18,58,-.12*s);
          panel(sleeve,trim,0,24*s,82,26,20,8);
          panel(sleeve,light,-13,22*s,68,4,8,51,-.11*s);
          fin(sleeve,light,0,24*s,82,13,31,14,half+s*.1,0,0);
        }
        jewel(sleeve,light,0,0,80,11);
        disc(sleeve,light,0,0,70,5,24);
      }
      const muzzle=group(sleeve,0,0,91),gunGlow=glow(sleeve,0,0,95,43);
      function articulate({t,track,stance,dash,guard,shotArm,air,charge,punch,hit,pose}){
        const {w,drive,beat,dive,lift,spin,raise}=pose;
        if(bastion){
          const fold=Math.max(track,stance,punch);
          shield.position.copy(local(arm,0,0,20));
          shield.position.z+=32;
          shield.position.x+=guard*41-8;
          shield.rotation.set(-.07,.42+.48*guard,-.13-.32*punch,'ZXY');
          shield.scale.setScalar(.91-.54*fold+.21*guard);
          shellPack.position.copy(local(shoulders,-20,53,-74));
          shellPack.position.z=Math.min(-52,shellPack.position.z);
          shellPack.rotation.set(-.09,-.61+.15*Math.sin(t*2)-.42*punch,.08*charge-.2*dash);
          if(w){
            const scale=1.03+.43*drive+.12*beat;
            const anchor=local(arm,0,0,48);
            anchor.z+=39;
            anchor.y=Math.max(66*scale,anchor.y-14*drive);
            shield.position.lerp(anchor,w);
            shield.rotation.set(mix(shield.rotation.x,-.22+.36*drive,w),
              mix(shield.rotation.y,.53+.38*raise,w),mix(shield.rotation.z,.42*(1-drive)+.08*beat,w),'ZXY');
            shield.scale.setScalar(mix(shield.scale.x,scale,w));
            shellPack.rotation.y+=w*(.35-.58*drive);
            shellPack.rotation.z+=w*(.22-.43*drive);
            shellPack.position.y+=w*(22-39*drive+23*raise);
          }
        }else if(falcon){
          for(const {s,wing,flame} of wings){
            wing.position.set(-22+s*4,shoulders.position.y+65,-58);
            wing.rotation.set(.16*Math.cos(t*3.8),.46*s+.13,s*(.08*Math.sin(t*4)+.1*shotArm-.32*dash-.11*charge),'ZXY');
            flame.scale.y=.33+1.21*dash+.72*air+.18*charge+.05*Math.sin(t*47);
            if(w){
              const sweep=.62-1.03*drive+.92*lift+.79*dive;
              wing.position.lerp(local(shoulders,13*s,75,-46),w);
              wing.position.z-=w*30;
              wing.rotation.y=mix(wing.rotation.y,s*(.89*(1-drive)+.075)+.34*dive,w);
              wing.rotation.z=mix(wing.rotation.z,s*(sweep-.45)+.29*dive,w);
              wing.rotation.x+=w*(.36*lift-.76*dive);
              flame.scale.y+=w*(.51+1.71*lift+1.84*dive);
            }
          }
        }else{
          pupil.position.set(3*Math.sin(2*t),1+2*Math.cos(t),38);
          if(w)pupil.position.lerp(V(8*Math.cos(spin),1+7*Math.sin(spin),40),w);
          cables.forEach(({chain,claw},i)=>{
            const origin=V(i%2?19:-25,shoulders.position.y+(i<2?68:39)+10*w,-45);
            const high=i<2, sign=i%2?1:-1;
            const base=[2.94,.18,-2.55,-.62][i];
            const curl=[-.31,.31,-.275,.275][i];
            const push=.47*shotArm+.31*charge;
            let dx,dy,dz;
            for(let j=0;j<chain.length;j++){
              const joint=chain[j];
              let a=base+curl*j+(high?sign:-sign)*push*Math.sin(j*.53)+.055*Math.sin(t*3.13+i*1.65+j*.52);
              dz=.26*Math.cos(t*1.34+i+j*.44);
              if(w){
                // A travelling bend rolls out from the spine to each claw.
                const wave=spin-j*.52+i*half;
                const swirl=[2.39,.81,-1.65,-.57][i]+(.71-.47*drive)*j*(i===2?-1:1)+.36*Math.sin(wave);
                a+=w*(swirl-a);
                dz=mix(dz,.54*Math.cos(wave)+.19*drive,w);
              }
              dx=Math.cos(a);dy=Math.sin(a);
              const dir=V(dx,dy,dz).normalize();
              joint.position.copy(origin);joint.quaternion.setFromUnitVectors(V(0,1,0),dir);
              origin.addScaledVector(dir,29);
            }
            claw.position.copy(origin);
            claw.rotation.z=Math.atan2(dy,dx)-half;
          });
        }
      }
      return {legs,arms,sleeve,barrel,muzzle,gunGlow,visor,reactor,articulate};
    }

    const {legs,arms,sleeve,barrel,muzzle,gunGlow,visor,reactor,articulate}=kind<3?original():expedition();
    const arm=arms[0].fore,cannon=arms[1].fore;
    const secondBlade=red?blade.clone():null;
    if(secondBlade)cannon.add(secondBlade);
    // The second fist unfolds through the barrel as the outer carriage retracts.
    const glove=group(cannon), sockets=[];
    // Wrist coupling bridges the retracted barrel and the sliding knuckle plate.
    disc(glove,ink,0,0,40,12,28);
    disc(glove,steel,0,0,42,14,7);
    disc(glove,trim,0,0,46,15,3);
    let currentHand=0;
    for (const [i,hand] of [arm,glove].entries()){
      const s=i?-1:1;
      panel(hand,ink,0,0,56,29,25,22);
      panel(hand,shell,0,10,55,29,13,18,.06);
      strut(hand,trim,0,17,54,22,2,5,.08);
      strut(hand,light,0,17,59,18,2.3,2,.08);
      for(let j=0;j<4;j++){
        panel(hand,steel,-11+j*7.4,3,67,6.5,16,10,.12);
        panel(hand,carbon,-11+j*7.4,-9,65,6.5,8,10,.76);
      }
      panel(hand,steel,s*12,-8,59,10,13,18,.25,-s*.42,s*.09);
      sockets.push(group(hand,0,0,73));
    }
    // Collapse static mounts into their owning joints so the material pass can batch them.
    function flattenMounts(o) {
      for (const g of [...o.children]) {
        if (!g.isGroup) continue;
        g.updateMatrix();
        for (const child of [...g.children]) {
          child.applyMatrix4(g.matrix);
          o.add(child);
        }
        o.remove(g);
      }
    }
    flattenMounts(barrel);
    // Two-bone legs: lock planted ankles and solve the knees in a bending plane.
    const mat=new T.Matrix4();
    const local=(o,x,y,z)=>V(x,y,z).applyQuaternion(o.quaternion).add(o.position);
    function align(o,a,b,front,length){
      const y=a.clone().sub(b),stretch=y.length()/length;
      y.normalize();
      const x=y.clone().cross(front).normalize(),z=x.clone().cross(y);
      o.quaternion.setFromRotationMatrix(mat.makeBasis(x,y,z));
      o.position.copy(a);
      o.scale.y=stretch;
    }
    function solveLeg(l,ankle,kneeDir,yaw,pitch){
      const from=local(hips,l.s*18,0,0),v=ankle.clone().sub(from),d=v.length();
      v.normalize();
      const side=kneeDir.addScaledVector(v,-v.dot(kneeDir)).normalize();
      const halfLength=d*.5;
      const offset=Math.sqrt(Math.max(14,75*75-halfLength*halfLength));
      const knee=from.clone().addScaledVector(v,halfLength).addScaledVector(side,offset);
      align(l.upper,from,knee,side,75);
      align(l.lower,knee,ankle,side,75);
      l.foot.position.copy(ankle);
      l.foot.rotation.set(pitch,yaw,0,'YXZ');
    }
    function solveArm(a,dir,capRot,yaw,pitch,roll,mix=1){
      const start=local(shoulders,a.s*52*build,77,0);
      dir.normalize();
      if(mix<1)dir.lerp(a.fore.position.clone().sub(start).normalize(),1-mix).normalize();
      const elbow=start.clone().addScaledVector(dir,56);
      align(a.upper,start,elbow,V(.25,.1,1),56);
      a.cap.position.copy(start);a.cap.position.y+=5;
      if(mix===1){
        a.cap.rotation.set(0,capRot,roll*.3,'YXZ');
        a.fore.rotation.set(pitch,yaw,roll,'YXZ');
      }else{
        const target=new T.Quaternion(), rot=new T.Euler(0,capRot,roll*.3,'YXZ');
        a.cap.quaternion.slerp(target.setFromEuler(rot),mix);
        a.fore.quaternion.slerp(target.setFromEuler(rot.set(pitch,yaw,roll,'YXZ')),mix);
      }
      a.fore.position.copy(elbow);
    }
    const unit=n=>Math.min(1,Math.max(0,n||0));
    // Shoulder-relative, mirrored camera axes. The target sets the direction
    // and reach; the elbow observation only chooses the bending plane. Never
    // resize an armour plate to fit the player's limb proportions.
    function followArm(a,h,weight,crouch){
      const w=weight*unit(h?.weight??1);
      if(!w || !Number.isFinite(h?.x) || !Number.isFinite(h.y))return;
      const s=a.s, upper=56, fore=58, span=90;
      const out=V(s,0,0).applyQuaternion(shoulders.quaternion);
      const front=V(0,0,1).applyQuaternion(shoulders.quaternion);
      const target=V(h.x,h.y,Number.isFinite(h.z)?h.z:0).multiplyScalar(span);
      const high=unit((h.y+.08)*1.55),low=unit(-h.y);
      // Slide an inward reach in front of the chest, and a low fist outside
      // the advancing knee. Fold the floating shoulder plates behind a lift.
      target.addScaledVector(out,low*(7+19*crouch));
      const inside=unit(-target.dot(out)/42);
      const clearZ=12+59*inside+high*20;
      target.addScaledVector(front,Math.max(0,clearZ-target.dot(front)));
      // A crossed arm can request a nearly straight reach through the hull.
      // Make the target feasible before choosing a point on the elbow circle.
      const safety=out.clone().addScaledVector(front,.72);
      target.addScaledVector(safety,Math.max(0,10-target.dot(safety))/safety.lengthSq());
      const d=Math.min(upper+fore-.35,Math.max(53,target.length()));
      const axis=target.normalize(),along=(upper*upper-fore*fore+d*d)/(2*d);
      const radius=Math.sqrt(upper*upper-along*along);
      const project=v=>v.addScaledVector(axis,-axis.dot(v));
      const outside=project(safety.clone());
      const pole=project(out.clone().add(V(0,-.84,-.13))).normalize();
      if(Number.isFinite(h.ex)&&Number.isFinite(h.ey)){
        const elbow=project(V(h.ex,h.ey,Number.isFinite(h.ez)?h.ez:0));
        // A nearly straight arm has no reliable elbow plane.
        const trust=.76*unit(elbow.length()/.25);
        pole.lerp(elbow.normalize(),trust);
      }
      if(pole.lengthSq()<1e-5)pole.copy(outside);
      // Keep the elbow on its fixed-radius IK circle while clipping the
      // inward arc that would run through the torso.
      pole.normalize();
      const clearance=(4-along*axis.dot(safety))/radius;
      if(outside.lengthSq()>1e-6 && pole.dot(outside)<clearance){
        const cosine=Math.min(1,clearance/outside.length());
        outside.normalize();
        pole.addScaledVector(outside,-pole.dot(outside));
        if(pole.lengthSq()<1e-6)pole.crossVectors(axis,outside);
        pole.setLength(Math.sqrt(1-cosine*cosine)).addScaledVector(outside,cosine);
      }
      const elbow=axis.clone().multiplyScalar(along).addScaledVector(pole,radius);
      const hand=axis.multiplyScalar(d).sub(elbow).normalize();
      const q=new T.Quaternion();
      a.upper.quaternion.slerp(q.setFromUnitVectors(V(0,-1,0),elbow.normalize()),w);
      a.fore.position.copy(local(a.upper,0,-upper,0));
      a.fore.quaternion.slerp(q.setFromUnitVectors(V(0,0,1),hand),w);
      a.cap.position.addScaledVector(front,-w*(6+15*high));
      a.cap.quaternion.slerp(q.setFromEuler(new T.Euler(0,.24,-s*high*.30,'YXZ')),w);
    }
    // Wind-up and contact keys for each strike. Third and fourth fields control
    // the depth of the elbow and the amount of forearm sweep through the target.
    const strikes={
      straight:{load:[-.6,-.78,.31,-.18,-.51],end:[1,-.23,.05,.04,.06],turn:.78,bend:-.15,rise:2},
      hook:{load:[-.56,-.4,.92,.15,-.65],end:[1,-.08,.45,-.76,.12],turn:1.12,bend:-.24,rise:-9},
      upper:{load:[-.6,-1,.39,.1,.24],end:[1,-.44,.05,-.1,-.96],turn:.88,bend:.04,rise:11},
      down:{load:[-.23,.72,.68,.24,-1.12],end:[1,-.55,.14,-.05,.75],turn:.9,bend:-.29,rise:-18},
      diagonal:{load:[-.41,.24,.8,.36,-1.05],end:[1,-.31,.27,-.57,.38],turn:1.02,bend:-.22,rise:-5}
    };
    function closeCombat(stance,move,turn,power,load,block,bob,sway){
      for(const [i,a] of arms.entries()){
        const side=i===0?1:-1;
        const strike=i===currentHand;
        const k=strike?power:0,prep=strike?load:0;
        const support=strike?0:power;
        // Bent elbows spring from guard. The free hand stays tucked by the chin.
        const guard=[.21-.28*side+.06*bob+.26*block+.36*support,
          -.94+.12*block,.34+.14*side-.21*block,.24-.47*support,-.91-.32*block-.08*bob];
        const v=guard.map((g,j)=>g+prep*(move.load[j]-g)+k*(move.end[j]-g));
        v[2]=v[2]*side;
        // A lateral arc, strongest halfway through extension, distinguishes hooks
        // and diagonal cuts from an axial jab even when seen from the side.
        const arc=4*k*(1-k);
        if(move===strikes.hook){
          v[2]+=side*arc*.68;v[1]+=.49*arc;v[3]+=.72*arc;
        }else if(move===strikes.upper){
          v[1]-=.7*arc;v[4]+=.53*arc;
        }else if(move===strikes.down||move===strikes.diagonal){
          v[1]+=.88*arc;v[4]-=.46*arc;
        }
        const yaw=half+side*(.24*(1-k)-v[3])+.04*sway;
        solveArm(a,V(v[0],v[1],v[2]),turn*.54,yaw,v[4],
          side*(-.68-.33*prep+.82*k+.43*block),stance);
      }
    }
    const mix=(a,b,k)=>a+(b-a)*k;
    function ramp(t,lo,hi){
      const v=unit((t-lo)/(hi-lo));
      return v*v*(3-2*v);
    }
    const impulse=(t,start,rise,end)=>ramp(t,start,rise)*(1-ramp(t,rise,end));
    // All tracks are absolute in game time. Dropped frames and pauses never
    // accumulate rotations, and a new input immediately takes over recovery.
    function combatTrack(p,track){
      const age=p.ultTime??99;
      const live=p.combat?(1-track)*(1-unit(p.win)):0;
      const active=live>0&&age>=0&&age<2.15;
      const u=active?age:0;
      const release=unit(Math.max(p.punch||0,p.shoot||0,p.dash||0,p.hit||0,p.guard||0));
      const w=active?live*ramp(u,0,.33)*(1-ramp(u,1.48,2.15))*(1-release*ramp(u,1.39,1.62)):0;
      const drive=ramp(u,.36,.56),beat=impulse(u,.5,.57,.84);
      const lift=impulse(u,.34,.66,1.1),dive=impulse(u,.78,1.19,1.55);
      const raise=ramp(u,.64,1.17),spin=4*Math.PI*ramp(u,.16,1.65);
      const cut=1-2*ramp(u,.40,.64)+2*ramp(u,.74,.98)-2*ramp(u,1.08,1.36);
      const kick=s=>{
        const phase=(u-.52-(s<0?0:.096))/.21;
        return phase<0||phase>4.38?0:impulse(phase%1,0,.19,.97);
      };
      const salvo=kick(-1)+kick(1),wave=Math.sin(8*u);
      // Hip displacement and height, pelvic yaw, torso yaw, lateral bend,
      // forward pitch, neck pitch. Height is measured from the planted feet.
      let torso;
      if(w){
        if(heavy)torso=[-18+22*drive-7*salvo,105+17*drive-5*salvo,.85,1.12,-.09-.23*drive+.12*salvo,.04,.16];
        if(red)torso=[-14+34*drive,104+7*drive+10*cut,.83+.37*cut,1.14+.78*cut,-.19-.46*drive+.09*cut,-.12*cut,.08];
        if(violet)torso=[-9+17*drive,113+29*drive+4*wave,.61,.38+.18*wave,-.25+.34*drive,.09,-.31*drive];
        if(bastion)torso=[-13+31*drive,137-45*drive-14*beat+24*raise,.9,1.06+.36*drive,-.03-.56*drive-.13*beat+.36*raise,.15,.24*drive];
        if(falcon)torso=[-14+17*drive+17*dive,98+34*drive-17*dive,.74,.46+.82*dive,-.4+.51*lift-.73*dive,.12,-.07+.14*dive];
        if(diver)torso=[-8+14*drive-6*wave,107+14*drive+6*wave,.54,.37+.23*Math.sin(spin),-.2+.12*wave,.12,.16*Math.cos(spin)];
      }
      return {live,active,u,w,drive,lift,dive,beat,spin,raise,cut,kick,torso};
    }
    function signatureArms(pose,twist){
      const {w,drive:d,beat,lift,dive,raise,cut,spin,kick}=pose;
      for(const a of arms){
        const s=a.s,near=s<0;
        // Upper-arm direction followed by forearm yaw, elevation and roll.
        let v;
        if(heavy){
          const k=kick(s);
          v=near?[.04+.62*d,-1,.47,1.91,-.68+.42*d-.18*k,-.74]:
            [.14+.92*d,-1+.76*d,-.35,1.48,-.81+.77*d-.13*k,.19];
        }else if(red){
          const arc=-s*cut;
          v=[.16+.8*d,.59*arc-.1,-s*(.83-.56*d),1.49+.25*s,-.66*arc,-s*(.38+.49*cut)];
        }else if(violet){
          v=near?[-.7+.24*d,-.6+1.53*d,.51,.57,-.37-.89*d,-.7]:
            [.49+.32*d,-.77+.93*d,-.22,1.39,-.59+.29*d-.19*beat,.47];
        }else if(bastion){
          v=near?[.7+.22*d,.71-1.79*d+.34*raise,.57,1.22,-.93+1.96*d-.85*raise,-.27]:
            [.25-.9*d,-1+.28*raise,-.43,1.46,-.59+1.23*d-.73*raise,.59];
        }else if(falcon){
          v=near?[-.4-.61*d,-.94+.85*lift+.59*dive,.28,-1.1,.75-.59*dive,-.6]:
            [.37+.54*d,-.81+1.51*lift+.53*dive,-.21,1.37,-.28-1.06*lift+.85*dive,.38];
        }else{
          const swing=Math.sin(spin+s*half);
          v=[s*(.22+.95*d),-.81+.86*d+.51*swing,.64,near?.92-1.65*d:.58+.86*d,-.58-.46*swing,s*(.52+.56*Math.cos(spin))];
        }
        solveArm(a,V(v[0],v[1],v[2]),twist*.58,v[3],v[4],v[5],w);
        if(red){
          const sword=near?blade:secondBlade;
          sword.visible=true;
          sword.position.lerp(V(0,0,55),w);
          const angle=s*cut*.91-.08;
          const axis=V(Math.cos(angle),Math.sin(angle),-s*.08)
            .applyQuaternion(a.fore.quaternion.clone().invert()).divide(a.fore.scale).normalize();
          const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),axis);
          if(near)sword.quaternion.slerp(q,w);
          else sword.quaternion.copy(q);
          sword.scale.y=mix(near?sword.scale.y:.001,near?1.29:1.51,w);
        }
      }
    }
    function update(p={}){
      const {time:t=0,air=0,win=0,punch=0,charge=0,hit=0,step=0,windup=0,recoil=0,landing=0,variant=0}=p;
      const follow=p.follow,track=unit(follow?.weight);
      const pose=combatTrack(p,track),{live,w,drive,lift,dive,beat,spin,kick,torso}=pose;
      const special=(base,i)=>w?mix(base,torso[i],w):base;
      const superShot=pose.active?0:p.super||0;
      const tilt=Math.max(-1,Math.min(1,follow?.tilt||0)),crouch=unit(follow?.crouch);
      const tracked=(base,target)=>base+track*(target-base);
      currentHand=p.arm===1?1:0;
      const shot=Math.max(p.shoot||0,superShot);
      const guard=(p.guard||0)*(1-punch),dash=(p.dash||0)*(1-guard)*(1-punch);
      const shotArm=shot*(1-guard)*(1-punch);
      const b=Math.sin(3.7*t),stride=Math.sin(9*t);
      const mode=Math.max(p.melee||0,(p.strikeType||currentHand)?Math.max(punch,windup):0);
      const stance=mode*(1-Math.max(shotArm,superShot,charge,win))*(1-.38*hit)*(1-.6*dash);
      const direction=currentHand?-1:1;
      const move=Object.hasOwn(strikes,p.strikeType)?strikes[p.strikeType]:strikes.straight;
      const load=windup*(1-punch),rush=step*stride;
      const bob=Math.sin(t*9.8),sway=Math.sin(t*5.3);
      const blend=(old,val)=>old+stance*(val-old);
      const high=move===strikes.upper, overhead=move===strikes.down;
      const tension=high?22:overhead?-12:8;
      const quiet=1-Math.max(shot,punch,dash,guard,hit,charge,air,win,stance);
      // Feet stay planted as weight moves between the hips. The collar and
      // unloaded arm trail a lighter chassis by less than a heavy one.
      const pace=[3.05,4.58,2.75,2.74,4.12,3.25][kind]*t+kind*.89;
      const free=live*(1-Math.max(punch,windup,guard,air,hit,shotArm,dash,charge));
      const breath=free*Math.sin(pace),rock=free*Math.sin(pace*.69+.28);
      const lag=free*Math.sin(pace-.78),swing=live*step*Math.sin(t*9-.46);
      const impact=p.hitAge??99,elapsed=p.strikeAge??99;
      const stagger=live*(impulse(impact,0,.08,.23)-.46*impulse(impact,.13,.24,.49));
      const recover=live*impulse(elapsed,.15,.26,.42)*(1-windup);
      const brace=live*(.91*recoil+.72*charge+1.27*landing);
      const pivot=live*direction*(.92*punch-.84*load)-direction*.49*recover;
      const hover=violet?(1-stance)*(1-landing)*(1-air)*(1-track):0;
      rig.position.y=hover*(16+4*Math.sin(2.75*t));
      const spread=[10,12,-34,14,-13,3][kind]*quiet;
      if(heavy) {
        for(const {pod,s} of pods){
          const fold=Math.max(stance,punch,guard,.86*track);
          pod.position.set((6+17*w)*s,-4-13*fold+8*w,-6-29*fold+w*(4-12*kick(s)));
          pod.rotation.set(.12+.28*shotArm-.32*fold-.22*w,-s*.1+.29*w,-s*(.04+.25*w));
          pod.scale.set(.94,1-.26*fold,.88);
        }
        for(const {gun,s,slide,mount} of rack){
          const back=kick(s)*w;
          gun.rotation.set(mix(-.58+1.14*shotArm-.14*recoil+.03*b,1.23+.15*drive,w)-.16*back,
            0,-s*.15*(1-w),'ZXY');
          gun.position.set(s*(30+28*w),78-8*recoil+w*(74-3*s),-45-7*back);
          slide.position.y=w*14-21*back;
          mount.visible=w>0;
          if(w)align(mount,gun.position,V(s*23,75,-44),V(0,0,1),64);
        }
      }else if(red){
        katana.position.set(-18+track*24*tilt,197-22*dash-16*stance-40*track*crouch,-38);
        katana.rotation.set(.15,.12,-.71+.05*b-.25*dash-.16*punch-.23*track*tilt-.56*w,'ZXY');
        blade.position.set(-8,18,17);
        secondBlade.visible=false;
        secondBlade.position.set(0,0,55);
        blade.rotation.set(-1.81+.15*b-.32*dash,0,.74+.09*b);
        blade.scale.y=tracked(1-.77*stance-.4*guard*(1-stance),.22);
      }else if(violet){
        array.position.y=190+5*b-22*dash;
        array.position.x=-54+16*punch-9*shotArm;
        array.rotation.y=.27+.14*Math.sin(t*1.8);
        gyro.rotation.z=t*.53+.35*shotArm+.7*charge+spin;
        for(const {drone,s,k} of drones){
          const pulse=Math.sin(t*2.6+s+k*1.8);
          drone.position.set(-41+s*(123+15*k+10*pulse)-12*shotArm,
            234-89*k+13*pulse+12*charge,-80-17*k);
          drone.rotation.z=s*(k?1.87:.63)-.62*shotArm+.13*pulse;
          drone.rotation.y=.22*s+.24*pulse;
          if(w){
            const angle=spin+(s<0?Math.PI:0)+k*half;
            const radius=78+87*drive+18*beat;
            drone.position.lerp(V(-14+radius*Math.cos(angle),199+radius*.8*Math.sin(angle),-94+45*Math.sin(angle)),w);
            drone.rotation.z=mix(drone.rotation.z,-.65*Math.cos(angle),w);
          }
        }
        for(const jet of jets)jet.scale.y=tracked(.63+.23*b+.41*hover,.006)+w*(.54+.62*drive+beat);
      }
      const hipX=blend(6*b*quiet+12*punch-13*windup,7+5*sway+22*punch-18*load)-12*hit-11*dash+6*rush;
      const hipY=quiet*[-7,-11,-4,-10,3,-6][kind]+blend(145+3.1*b-15*punch-8*windup,136+3*bob+move.rise*punch-tension*load)
        -10*shotArm-13*guard-14*charge-20*dash-24*landing+8*air+6*win;
      const hipRot=blend(.72+.46*punch-.3*windup,.92+direction*(.37*punch-.25*load))+.18*rush;
      const shiftX=8*rock-12*stagger+live*(8*punch-7*load-10*recoil)+4*swing-5*recover;
      const shiftY=4*breath-4*free-7*brace-8*live*load-6*stagger+4*recover;
      hips.position.set(special(tracked(hipX+shiftX,8*tilt),0),special(tracked(hipY+shiftY,141-43*crouch),1),
        -16*track*crouch+(1-w)*(5*rock+7*pivot));
      hips.rotation.set(.02,special(tracked(hipRot+.16*pivot+.1*rock+.11*swing,.45),2),
        tracked(.07*b-.12*punch+.05*lag,-.06*tilt)*(1-w),'YXZ');
      const turn=tracked(blend(.55+.095*Math.sin(t*3+.67)*quiet+1.46*punch-.66*windup,
        1.22+direction*(move.turn*punch-.51*load)+.08*sway)
        -.28*shotArm+(.64-.47*stance)*guard+.57*dash+.27*rush-.29*win,.24);
      const bend=tracked(quiet*[.11,-.15,.17,.12,-.06,.08][kind]+blend(-.2-.08*b*quiet-.34*punch+.17*windup,
        -.24+.045*bob+move.bend*punch+(high?-.15:.21)*load)
        -.035*shotArm+.21*recoil-.41*dash+.53*hit-.14*charge+.14*win-.32*landing,-.36*tilt);
      const twist=special(turn-.14*lag+.19*pivot-.19*stagger+.13*live*recoil,3);
      const lean=special(bend+.06*breath+.08*recover+.12*stagger-.09*live*(punch+landing),4);
      const pitch=tracked(.04+guard*.07+blend(.27*windup,.08*direction*(load-punch))+.1*charge,.04+.21*crouch);
      // Choose both foot contacts before solving either knee. Lower the pelvis
      // when a long stride or a loaded rear heel reaches the leg's full length.
      let settle=0;
      const contacts=legs.map(l=>{
        const s=l.s,walk=step*Math.max(0,s*Math.cos(t*9));
        const dx=step*s*stride*25+stance*(8*sway-9*s+5*direction*punch);
        const pivot=stance*(punch*(currentHand?1:.43)+.25*load);
        const right=s===1;
        const ankle=right
          ?V(76+spread+dx+18*punch+7*dash-19*win-11*air,15+hover*18+walk*21+63*air+8*windup,-29+7*pivot)
          :V(-81-spread+dx+(21*live-18)*punch+14*win-12*dash-24*air,15+hover*8+walk*21+27*air+(12+6*live)*punch+6*pivot,30-13*pivot);
        const knee=right?V(1,.15,.03):V(.1,.05,1);
        let yaw=right?1.18+.32*punch-.23*pivot:.47+.66*punch;
        let pitch=right?.46*air+.19*walk+.37*hover:.72*air+.52*hover+(.35+.06*live)*punch+.18*walk;
        if(w){
          let x=[84,93,49,86,68,77][kind]*s,h=15,toe=0;
          if(violet){
            x-=drive*(right?29:18);
            h+=(right?49:22)*drive;
            toe=drive*(right?.81:.49);
          }else if(falcon){
            x-=lift*(right?34:8)+dive*(right?97:20);
            h+=lift*(right?64:26)+dive*(right?32:65);
            toe=.67*lift+1.04*dive;
          }
          ankle.lerp(V(x,h,-s*30),w);
          yaw=mix(yaw,right?1.29:.55+(falcon?.87*dive:0),w);
          pitch=mix(pitch,toe,w);
        }
        yaw+=(1-w)*live*(right?.12:-.16)*direction*load;
        if(track){
          const lift=walk*(1-crouch);
          ankle.lerp(V(s*68+stride*15*lift,15+18*lift,-s*18),track);
          knee.lerp(V(.2+s*.55,.08,1),track);
        }
        if(live){
          const top=local(hips,s*18,0,0);
          const vertical=Math.sqrt(Math.max(0,149**2-(ankle.x-top.x)**2-(ankle.z-top.z)**2));
          settle=Math.max(settle,top.y-ankle.y-vertical);
        }
        return {l,ankle,knee,yaw:tracked(yaw,.26+.39*s),pitch:pitch*(1-track)};
      });
      hips.position.y-=settle*live;
      for(const foot of contacts)solveLeg(foot.l,foot.ankle,foot.knee,foot.yaw,foot.pitch);
      shoulders.position.copy(hips.position);
      shoulders.rotation.set(special(pitch-.07*lag+.09*brace-.09*pivot,5),twist,lean,'ZXY');
      helm.rotation.set(special(.055-.22*win+.16*guard+.12*windup+stance*(.08-.19*punch*high)
        +.06*lag-.17*stagger+.07*brace,6),
        tracked(.94-twist+.08*Math.sin(2.14*t)-.6*win+.12*stance,.20),-lean*.56,'ZXY');
      const neck=local(shoulders,-11,103,-9);
      for(let i=0;i<tabs.length;i++){
        const f=t*5-i*.81;
        const tab=tabs[i];
        tab.position.copy(neck);
        tab.rotation.set(.44*Math.sin(f-.3),.05*Math.sin(f),-.19+.39*Math.sin(f)+.16*dash-.06*shotArm,'ZXY');
        neck.copy(local(tab,-22,0,0));
      }
      for(const {pack,flame,s} of packs){
        pack.rotation.set(.64+dash*.59+air*.37+.06*Math.sin(t*3+s),0,s*.19,'ZXY');
        const thrust=.16+air*1.3+1.58*dash+1.22*punch+.54*charge+.44*shotArm+w*(.47+drive+.86*kick(s));
        flame.scale.set(.56+.42*thrust,thrust*(.85+.15*Math.sin(t*37+s)),.56+.45*thrust);
      }
      const q=shotArm;
      solveArm(arms[1],V(.22+.20*q-1.42*punch-.17*guard+.15*lag-.46*live*recoil+.4*swing,
        -1+.2*q+.6*punch+.14*rock,.36-.2*q-.59*punch+.1*breath),
        twist*.64,1.26-.12*q-.4*guard-2.56*punch-.17*charge,
        .63+[-.37,.05,-.82,-.61,-.24,-.42][kind]*quiet+.08*b*quiet-.65*q-.14*air*(1-q)-.96*guard-.88*charge-.18*recoil+.36*hit-.34*punch+.13*lag+.1*swing,
        .12+guard*.62-.3*charge-.15*rock);
      // Independent upper-arm sweep and forearm curl create a reversal before the strike.
      const hook=variant===1?.34:variant===2?-.26:0;
      const armDir=V(-.71+.21*b*quiet+1.71*punch+1.06*guard-.46*windup-.28*dash,
        -.9+.61*punch+1.57*win+.45*dash+.26*windup,
        .48-.43*punch+.13*guard-.29*dash);
      armDir.x-=.18*lag+.4*swing+.22*brace;
      armDir.y+=.11*rock+.24*stagger;
      armDir.z+=.16*lag;
      solveArm(arms[0],armDir,twist*.53,
        .93+.42*punch-.48*win-1.78*dash-.42*guard-.4*windup+.22*step*stride,
        .43+[.16,-.36,-1.26,-.23,-.18,.19][kind]*quiet+.22*b*quiet-(.25+hook)*punch-1.55*guard-1.66*win-.94*charge-.56*windup-.38*air+.18*step*stride,
        -.56+.51*punch+1.27*guard-.73*dash);
      if(stance>0)closeCombat(stance,move,twist,punch,load,guard,bob,sway);
      if(w)signatureArms(pose,twist);
      if(track)for(const a of arms)followArm(a,follow.arms?.find(h=>h?.side===a.s),track,crouch);
      // Telescope the gun into a bracer. The new fist is fixed to the wrist
      // instead of the sliding barrel so its socket tracks the actual knuckles.
      const fold=mix(tracked(mode*(1-Math.max(shotArm,superShot,charge,win)),1),heavy||falcon?0:1,w);
      sleeve.scale.set(1-.23*fold,1-.23*fold,1-.65*fold);
      sleeve.position.z=(-(12+8*live)*recoil+3*shotArm+w*(11*drive-16*beat))*(1-fold)+8*fold;
      glove.visible=fold>.07;
      glove.position.z=-29*(1-fold);
      gunGlow.visible=fold<.48;
      if(articulate)articulate({t,track,stance,dash,guard,shotArm,air,charge,punch,hit,pose});
      barrel.rotation.z=.38*t+shotArm*.9+charge*1.44+spin;
      const energy=Math.max(shotArm,charge,superShot,w*(1+.32*beat));
      gunGlow.scale.setScalar(22+45*energy+3*Math.sin(t*7));
      reactor.scale.setScalar(38+17*energy+5*b);
      visor.scale.set(54+shotArm*18,12+energy*5,1);
    }
    update();
    return {root,update,secondBlade,viewParts:{arm,cannon,sleeve,glove,barrel},head:helm,muzzle,aux,feet:legs.map(l=>l.foot),get fist(){return sockets[currentHand]}};
  };
})();
