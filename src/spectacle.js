'use strict';
// Solid, depth-tested hardware and energy volumes. Keep the pools between
// casts. The ribbons pass both behind and in front of the animated rigs.
const Spectacle=(()=>{
  const T=window.THREE,pools=[];
  const {sin,cos,PI}=Math,tau=2*PI;
  const ramp=(x,a,b)=>{const n=clamp((x-a)/(b-a));return n*n*(3-2*n)};
  const gate=(x,a,b,c,d)=>ramp(x,a,b)*(1-ramp(x,c,d));
  const array=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  function group(parent){const g=new T.Group();parent.add(g);return g}
  function mesh(g,geo,mat,x=0,y=0,z=0){
    const o=new T.Mesh(geo,mat);g.add(o);o.position.set(x,y,z);return o
  }
  function metal(tint){
    return new T.MeshStandardMaterial({color:tint,metalness:.63,roughness:.25})
  }
  function light(tint,opacity=1){
    return new T.MeshBasicMaterial({color:tint,toneMapped:false,transparent:opacity<1,
      blending:opacity<1?T.AdditiveBlending:T.NormalBlending,depthWrite:opacity===1,
      opacity,side:T.DoubleSide})
  }
  function shard(parent,length,radius,alloy,glow){
    const g=group(parent);
    mesh(g,new T.CylinderGeometry(.4,radius,length,5,1),alloy,0,length*.5);
    mesh(g,new T.CylinderGeometry(.5,radius*.21,length*.84,5),glow,0,length*.47,radius*.75);
    mesh(g,new T.CylinderGeometry(radius*1.07,radius*1.07,6,5),glow,0,4);
    return g
  }
  function hoop(g,r,w,mat,arc=tau){
    return mesh(g,new T.TorusGeometry(r,w,6,64,arc),mat)
  }
  // Variable-width ribbon wound around the vertical axis.
  function ribbon(g,r,h,turns,w,base,tip,mat){
    const n=76,verts=[],ix=[];
    for(let i=0;i<=n;i++){
      const u=i/n,a=u*tau*turns,radius=r*(base+u*(tip-base)),width=w*Math.pow(sin(u*PI),.68);
      for(const sign of [-1,1])verts.push(radius*cos(a),h*(u-.5)+width*sign,radius*sin(a));
      if(i<n){const j=2*i;ix.push(j,j+1,j+2,j+1,j+2,j+3)}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(ix);
    return mesh(g,geo,mat)
  }
  function launchers(g){
    const edge=light(0xaaffff),plasma=light(0x1c9dff,.65),brass=metal(0xb6c9d7);
    const lens=array(4,i=>{
      const hub=group(g);
      hoop(hub,57+i*9,5,brass);hoop(hub,48+i*9,3,edge);
      for(let j=0;j<4;j++)hoop(hub,67+i*10,9,plasma,1.16).rotation.z=j*PI/2;
      return hub
    });
    const missiles=array(8,()=>{
      const rocket=group(g);
      mesh(rocket,new T.CylinderGeometry(8,7,35,8),brass);
      mesh(rocket,new T.ConeGeometry(8,18,8),light(0xff7824),0,26);
      mesh(rocket,new T.ConeGeometry(7,86,8),light(0xffad28,.75),0,-59).rotation.z=PI;
      mesh(rocket,new T.ConeGeometry(4,51,8),edge,0,-42).rotation.z=PI;
      return rocket
    });
    const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(0,1,0);
    return (t,h,m,suit,end)=>{
      const p=suit.muzzle.getWorldPosition(new T.Vector3());
      lens.forEach((o,i)=>{
        const f=(i+1)/5,k=gate(t,.04+i*.052,.34+i*.06,1.15+i*.05,1.56+i*.06);
        o.position.lerpVectors(p,end,f);o.lookAt(end);o.rotateZ((i%2?-1:1)*t*5);
        o.scale.setScalar(k*(.95+.13*sin(i-t*14)))
      });
      missiles.forEach((o,i)=>{
        const j=i%2,progress=(t-.17-.093*i)/.49;
        o.visible=progress>=0&&progress<1;if(!o.visible)return;
        const src=suit.aux?.[j]?.getWorldPosition(new T.Vector3())||p;
        function pos(v,n){
          v.lerpVectors(src,end,n);
          v.y+=sin(PI*n)*(113+18*(i%3));
          v.z+=(j?1:-1)*sin(PI*n)*(121+19*i)
        }
        pos(a,progress);pos(b,progress+.01);
        o.position.copy(a);o.quaternion.setFromUnitVectors(axis,b.sub(a).normalize());
      })
    }
  }
  function crossing(g){
    const edge=light(0xfff8bd),outer=light(0xff340f,.57);
    const arcs=array(4,i=>{
      const pivot=group(g);
      ribbon(pivot,236+14*i,104,.47,31,.78,1.22,outer);
      ribbon(pivot,241+14*i,108,.47,7,.79,1.24,edge);
      return pivot
    });
    const swords=array(2,()=>{
      const blade=group(g);
      const alloy=metal(0xcc2824);
      for(const s of [-1,1]){
        const part=shard(blade,277,27,alloy,edge);
        part.rotation.z=s===1?0:PI;
      }
      return blade
    });
    return (t,h,m,suit,end)=>{
      arcs.forEach((o,i)=>{
        const q=clamp((t-.27-i*.16)/.69);
        o.position.copy(end);o.rotation.set(.26+i*.24,(q*5.8+i)*h.face,(i%2?-.76:.72)*h.face,'ZXY');
        o.scale.setScalar(Math.pow(Math.max(0,sin(q*PI)),.45))
      });
      swords.forEach((o,i)=>{
        const k=gate(t,.31+i*.33,.57+i*.33,1.2,1.47);
        o.position.copy(end);o.position.z+=143+i*15;
        o.rotation.set(.08*cos(t*9),.45*sin(t*4),h.face*(i?-.86:.86));
        o.scale.set(k,k,k)
      })
    }
  }
  function thunder(g){
    const crystal=metal(0x8549ff),hot=light(0xfcefff),ice=light(0x60eaff,.67);
    const seal=group(g);
    hoop(seal,187,7,crystal);hoop(seal,157,3,hot);
    for(let i=0;i<3;i++)hoop(seal,201,5,ice,1.7).rotation.z=i*tau/3;
    const arrayNodes=array(9,i=>{
      const spear=group(g);
      shard(spear,90,15,crystal,hot).rotation.x=PI;
      mesh(spear,new T.OctahedronGeometry(14),i%2?hot:ice,0,12);
      return spear
    });
    return (t,h,m,suit,end)=>{
      const k=gate(t,.05,.44,1.31,1.87);
      seal.position.set(end.x,650,end.z);seal.rotation.set(1.35,0,t*2.2);
      seal.scale.setScalar(k);
      arrayNodes.forEach((o,i)=>{
        const a=i*tau/9+t*1.84,q=clamp((t-.42-i*.085)/.36);
        const r=(188+35*sin(t*7+i))*(1-.79*q);
        o.position.set(end.x+r*cos(a),650+32*sin(5*t+i)-318*q,end.z+r*sin(a));
        o.rotation.set(.42*sin(a),-a*2,-.48*cos(a));o.scale.setScalar(k*(1-q*q))
      })
    }
  }
  function ramparts(g){
    const basalt=metal(0x084c43),trim=metal(0xdb9e41),vein=light(0x52ffd2);
    const cliffs=array(13,i=>{
      const o=group(g),height=155+13*i;
      mesh(o,new T.CylinderGeometry(43,48,height,6),basalt,0,height/2);
      for(const [y,r,surface] of [[.94,48,trim],[.88,46,vein],[.48,49,trim],[.12,49,vein]])
        mesh(o,new T.CylinderGeometry(r,r,8,6),surface,0,height*y);
      for(let j=0;j<3;j++){
        const strut=group(o);strut.rotation.y=j*tau/3;
        mesh(strut,new T.BoxGeometry(6,height*.71,5),vein,0,height*.51,39)
      }
      shard(o,58,39,basalt,vein).position.y=height;
      return o
    });
    return (t,h,m,suit,end)=>{
      cliffs.forEach((o,i)=>{
        const k=gate(t,.37+.047*i,.56+.047*i,1.17+.029*i,1.57+.033*i);
        const f=i/12,spread=i%2===0?1:-1;
        o.position.set(h.x+(end.x-h.x)*(.25+.88*f),206,m.z+spread*(91+f*31));
        o.rotation.set(spread*.3,.19*i,-h.face*(.3-.21*f));
        o.scale.set(.8*k,k*(spread===1?.66:1),k)
      })
    }
  }
  function flight(g){
    const gold=metal(0xffb425),white=light(0xfffadd),sun=light(0xffb313,.42);
    const wings=array(20,i=>{
      const o=shard(g,194,14,gold,white);
      mesh(o,new T.ConeGeometry(11,234,5),sun,0,-117).rotation.z=PI;
      return o
    });
    const axis=new T.Vector3(0,1,0);
    return (t,h,m,suit,end)=>{
      wings.forEach((o,i)=>{
        const j=Math.floor(i/2),s=i%2?1:-1,start=.26+.052*j;
        const n=clamp((t-start)/.49),k=gate(t,.04,.34,start+.32,start+.53);
        const a=new T.Vector3(h.x-h.face*(26+19*j),810-h.y+224+111*cos(j*.22),h.z+s*(33+j*21));
        const p=end.clone();p.z+=s*(34+14*j);p.x+=h.face*(18*j-70);p.y-=99;
        o.position.lerpVectors(a,p,n);
        o.position.y+=sin(PI*n)*(179+17*(j%4));
        const dir=p.sub(a);dir.y+=PI*cos(n*PI)*(179+17*(j%4));
        o.quaternion.setFromUnitVectors(axis,dir.normalize());o.rotateY(t*5+j);
        o.scale.set(k,k*(.61+.39*n),k)
      })
    }
  }
  function undertow(g){
    const blue=light(0x0469ff,.44),foam=light(0x45fff7,.64),rim=light(0xabfffc,.87);
    const column=group(g);
    for(let j=0;j<4;j++){
      const coil=group(column);coil.rotation.y=tau*j/4;
      ribbon(coil,228,399,1.16,38,.28,1.13,blue);
      ribbon(coil,229,400,1.16,14,.31,1.14,foam);
      ribbon(coil,238,410,1.16,3,.3,1.14,rim)
    }
    const drops=array(52,i=>mesh(g,new T.IcosahedronGeometry(3+noise(i)*7,0),i%4?foam:rim));
    return (t,h,m,suit,end)=>{
      const k=gate(t,.12,.62,1.24,1.8),spin=t*5+t*t*1.3;
      column.position.set(end.x,409,end.z);column.rotation.y=spin;
      column.scale.set(k,k,k);
      drops.forEach((o,i)=>{
        const q=(t*.72+noise(i))%1,a=spin+7*q+i*2.4;
        const r=(118+q*171)*k;
        o.position.set(end.x+r*cos(a),221+418*q,end.z+r*sin(a));
        o.rotation.set(a,spin,0);o.scale.setScalar(k)
      })
    }
  }
  let last;
  function update(scene,cam,h,m,suit){
    if(last)last.visible=false;
    if(!cam||reduced||cam.u<=0||cam.u>=2.1)return;
    const id=h.pose.kind;
    if(!pools[id]){
      const root=group(scene);
      const fn=[launchers,crossing,thunder,ramparts,flight,undertow][id](root);
      pools[id]={root,fn}
    }
    const {root,fn}=pools[id];last=root;root.visible=true;
    const end=new T.Vector3(m.x-52*h.face,810-m.y+[147,217,204,171,195,202][m.pose.kind],m.z);
    fn(cam.u,h,m,suit,end)
  }
  return {update}
})();
