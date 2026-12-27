// The arena is a 2D plate. A transparent, perspective 3D pass renders the rigs
// between the contact shadows and the particles, in the same 1440 x 810 space.
const Rigs=(()=>{
  const T=window.THREE;
  let renderer,scene,backdrop,camera,flash,rim,key,warm,setup=false,failed=false,slow=false;
  const suits=[],drakes=[],screen={};
  // Preserve rig nodes and sockets. Only combine rigid pieces of the same joint.
  function fuseRigid(group){
    const batches=new Map();
    for(const node of [...group.children]){
      if(!node.isMesh){if(node.children.length)fuseRigid(node);continue}
      if(node.userData.dynamic||node.children.length||node.material.map||!node.visible||
         node.material.transparent||node.scale.x*node.scale.y*node.scale.z<0)continue;
      if(!batches.has(node.material))batches.set(node.material,[]);
      batches.get(node.material).push(node);
    }
    for(const [mat,batch] of batches){
      if(batch.length<2)continue;
      const lengths=batch.map(x=>x.geometry.index?.count||x.geometry.attributes.position.count);
      const n=lengths.reduce((a,b)=>a+b,0);
      const vertices=new Float32Array(n*3), normals=new Float32Array(n*3);
      let i=0;
      for(const node of batch){
        node.updateMatrix();
        const g=node.geometry.index?node.geometry.toNonIndexed():node.geometry.clone();
        if(!g.attributes.normal)g.computeVertexNormals();
        g.applyMatrix4(node.matrix);
        vertices.set(g.attributes.position.array,i);normals.set(g.attributes.normal.array,i);
        i+=g.attributes.position.count*3;
        group.remove(node);
        g.dispose();
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.BufferAttribute(vertices,3));
      geo.setAttribute('normal',new T.BufferAttribute(normals,3));
      group.add(new T.Mesh(geo,mat))
    }
  }
  window.fuseRigid=fuseRigid;
  // High dynamic range light panels give armour bevels highlights at different angles.
  function lightProbe(){
    const w=256,h=128,data=new Float32Array(w*h*4);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=i/w,v=j/h,y=Math.sin((v-.5)*Math.PI);
      const sky=Math.max(0,y),floor=Math.max(0,-y);
      const panel=(x1,x2,y1,y2)=>+(u>x1&&u<x2&&v>y1&&v<y2);
      const zenith=panel(.04,.44,.72,.83)*3.6+panel(.58,.91,.73,.79)*5;
      const strip=panel(.17,.25,.44,.69)*2.8+panel(.5,.532,.37,.69)*4.7+panel(.77,.85,.57,.64)*3.2;
      const cool=panel(.02,.12,.48,.625)*4+panel(.91,.944,.41,.56)*5;
      const amber=panel(.38,.43,.44,.52)*3+panel(.58,.72,.34,.37)*2.4;
      const k=4*(j*w+i),l=.045+.15*floor;
      data[k]=l+.19*sky+zenith+strip+.1*cool+amber;
      data[k+1]=l+.3*sky+zenith+strip*1.08+.58*cool+.42*amber;
      data[k+2]=l+.53*sky+zenith+strip*1.25+cool+.12*amber;
      data[k+3]=1
    }
    const hdr=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);
    hdr.mapping=T.EquirectangularReflectionMapping;hdr.needsUpdate=true;
    const generator=new T.PMREMGenerator(renderer);
    const env=generator.fromEquirectangular(hdr).texture;
    hdr.dispose();generator.dispose();return env
  }
  // Local-space brushing stays attached to each moving plate. Roughness
  // variation and grazing highlights break up large, flat painted faces.
  function finishMetal(root){
    const surfaces=new Set();
    root.traverse(part=>{
      if(!part.isMesh)return;
      part.castShadow=true;part.receiveShadow=true;
      for(const m of [].concat(part.material))if(m?.isMeshStandardMaterial)surfaces.add(m)
    });
    for(const mat of surfaces){
      mat.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 vAlloyPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nvAlloyPos = position;');
        shader.fragmentShader='varying vec3 vAlloyPos;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          vec3 pAlloy = vAlloyPos * vec3(.18,1.33,.34);
          vec3 grainSeed=fract(pAlloy*.1031);
          grainSeed+=dot(grainSeed,grainSeed.yzx+33.33);
          float grain=fract((grainSeed.x+grainSeed.y)*grainSeed.z);
          float brushed=sin(pAlloy.y*3.1 + pAlloy.x*.27) * .45 + grain;
          roughnessFactor = clamp(roughnessFactor + .099*(brushed-.6),.16,.68);
          diffuseColor.rgb *= .83+.17*brushed;
          float band=fract(vAlloyPos.y*.027+vAlloyPos.x*.007);
          diffuseColor.rgb *= .74+.26*smoothstep(.002,.044,band);
        `).replace('#include <opaque_fragment>',`
          float glint=pow(1.0-abs(dot(normal,normalize(vViewPosition))),3.0);
          outgoingLight+=vec3(.25,.47,.68)*glint*(.43+.45*grain);
          #include <opaque_fragment>
        `)
      };
    }
  }
  function init(){
    setup=true;
    if(!T){failed=true;return}
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});
    if(!context){failed=true;return}
    const dbg=context.getExtension('WEBGL_debug_renderer_info');
    slow=!!window.tutuTablet||dbg&&/software|swiftshader|llvmpipe/i.test(context.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
    renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
    renderer.setClearColor(0,0);renderer.setSize(1440,810,false);
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
    scene=new T.Scene();
    // Match one design pixel per world unit on the actors’ pivot plane.
    const distance=2800;
    camera=new T.PerspectiveCamera(2*Math.atan(405/distance)*180/Math.PI,1440/810,40,6200);
    camera.position.set(720,405,distance);camera.updateMatrixWorld();
    backdrop=new T.Group();backdrop.scale.set(1.3,1.3,1);
    backdrop.position.set(-216,-121.5,0);scene.add(backdrop);
    if(context.getExtension('EXT_color_buffer_float'))scene.environment=lightProbe();
    function lamp(color,intensity,x,y,z){
      const s=new T.DirectionalLight(color,intensity);
      s.position.set(x,y,z);scene.add(s);return s
    }
    key=lamp(0xfff7e6,2.9,3.2,6,4);
    if(!slow){
      renderer.shadowMap.enabled=true;
      renderer.shadowMap.type=T.PCFShadowMap;
      key.position.set(1200,1350,720);
      key.target.position.set(720,373,0);scene.add(key.target);
      key.castShadow=true;
      Object.assign(key.shadow.camera,{near:140,far:2700,left:-810,right:810,top:610,bottom:-610});
      key.shadow.camera.updateProjectionMatrix();
      key.shadow.mapSize.set(2048,1536);key.shadow.bias=-.00034;key.shadow.normalBias=.89;
    }
    rim=lamp(0x63bcff,4.1,-5,2.5,-3.3);
    warm=lamp(0xff8840,2.4,5,.8,-3.8);
    scene.add(new T.HemisphereLight(0xd6eaff,0x758cb6,scene.environment?.66:1.6));
    flash=new T.PointLight(0x56e6ff,0,560);scene.add(flash);
    canvas.addEventListener('webglcontextlost',()=>{failed=true;syncView(false)});
    canvas.addEventListener('webglcontextrestored',()=>{failed=false;syncView(true)})
  }
  function socket(obj){
    const pt=obj.getWorldPosition(new T.Vector3()).project(camera);
    return {x:(pt.x+1)*720,y:(1-pt.y)*405}
  }
  function getRig(pool,kind,make){
    if(!pool[kind]){
      const model=make(kind);
      const index=pool===suits?kind:6+kind;
      if(!window.BlenderActors?.attach(model,index))fuseRigid(model.root);
      finishMetal(model.root);
      pool[kind]=model;
      scene.add(model.root)
    }
    pool.forEach((obj,i)=>{obj.root.visible=i===kind});
    return pool[kind]
  }
  function project(x,y,z=0){
    if(!setup||failed)return {x,y};
    const pt=new T.Vector3(x,810-y,z).project(camera);
    return {x:(pt.x+1)*720,y:(1-pt.y)*405}
  }
  function frame(cam){
    if(!setup){
      try{init()}catch(err){failed=true;console.warn('3D rendering unavailable',err)}
      syncView(!failed)
    }
    if(failed)return false;
    const {yaw=0,elevation=0,zoom=0,slide=0}=cam||{};
    const d=2800-zoom,k=d*Math.cos(elevation);
    camera.position.set(720+slide+Math.sin(yaw)*k,405+Math.sin(elevation)*d,Math.cos(yaw)*k);
    camera.lookAt(720+slide,405,0);camera.updateMatrixWorld();
    return true
  }
  function cockpit(ctx,b,h,m,t){
    const suit=getRig(suits,h.pose.kind,window.createHero3D);
    const drake=getRig(drakes,m.pose.kind,window.createMonster3D);
    Cockpit.draw(ctx,b,h,m,t,renderer,scene.environment,suit,drake,slow)
  }
  function draw(ctx,h,m,cam){
    if(!setup&&!frame(cam)||failed)return false;
    const quality=slow?1:Math.min(1.4,Math.max(1,ctx.canvas.width/1440));
    const w=Math.round(1440*quality);
    if(renderer.domElement.width!==w||renderer.domElement.height!==Math.round(810*quality))renderer.setSize(w,Math.round(810*quality),false);
    const suit=getRig(suits,h.pose.kind,window.createHero3D);
    const drake=getRig(drakes,m.pose.kind,window.createMonster3D);
    for(const [actor,data] of [[suit,h],[drake,m]]){
      const root=actor.root;
      root.scale.set(data.sc*data.face,data.sc,data.sc);
      root.position.set(data.x,810-data.y,data.z||0);
      root.rotation.set(0,data.yaw,data.roll||0,"ZXY");
      actor.update(data.pose)
    }
    screen.feet=suit.feet?.map(socket);screen.head=socket(suit.head);screen.gun=socket(suit.muzzle);screen.fist=socket(suit.fist);screen.mouth=socket(drake.muzzle);screen.eye=socket(drake.eyePoint);
    screen.aux=suit.aux?.map(socket);
    screen.claws=drake.aux?.map(socket);
    const map=pick.map;
    const t=h.pose.time,still=typeof reduced!=='undefined'&&reduced;
    if(typeof Scenery!=='undefined')Scenery.update(backdrop,map,t,still);
    // Slow lighting changes on the metal follow each arena's weather.
    const pulse=still?0:Math.sin(t*1.22)*.5+Math.sin(t*2.71)*.5;
    rim.intensity=[4.1,4.4,4.7,3.9,5.1,4.9][map]+pulse*.52;
    warm.intensity=[2.4,2.3,3.4,2.8,1.9,3.1][map]+pulse*(map===2?.87:.25);
    key.intensity=[2.9,2.7,2.84,3.26,2.55,2.54][map];
    rim.color.setHex([0x68bcff,0x62ebff,0xff893a,0xffd499,0x00ffdc,0xc484ff][map]);
    warm.color.setHex([0xffb679,0x7fa6ff,0xff600e,0x9fccff,0x4b82ff,0xff713e][map]);
    key.color.setHex([0xfff8f1,0xe2f8ff,0xffdec6,0xfff2d6,0xcbfaff,0xffe7d8][map]);
    const discharge=h.pose.recoil*.53+h.pose.super*.65+h.pose.charge*.28;
    flash.color.set(discharge>.1?mechs[pick.mech].color:bosses[pick.foe].color);
    flash.position.set(discharge>.1?h.x+h.face*184:m.x-m.face*200,810-(discharge>.1?h.y:m.y)+180,96);
    flash.intensity=46000*(discharge>.1?discharge:m.pose.fire*.8+m.pose.wind*.33);
    if(typeof Spectacle!=='undefined')Spectacle.update(scene,cam,h,m,suit,drake);
    screen.beast=typeof BeastFX!=='undefined'&&BeastFX.update(scene,cam,h,m,suit,drake);
    if(cam?.cast>0){
      flash.color.set(mechs[pick.mech].color);flash.position.set(m.x,810-m.y+192,227);
      flash.intensity+=cam.cast*113000;rim.intensity+=cam.cast*1.9
    }
    renderer.render(scene,camera);
    if(h.y>558&&!slow&&!(cam?.cast>.01)){
      // Subtle floor reflection, clipped below the contact plane.
      ctx.save();ctx.beginPath();ctx.rect(0,594,1440,92);ctx.clip();
      ctx.translate(0,591*1.41);ctx.scale(1,-.41);ctx.globalAlpha=.13;
      ctx.drawImage(renderer.domElement,0,0,1440,810);ctx.restore()
    }
    ctx.drawImage(renderer.domElement,0,0,1440,810);
    return true
  }
  return {draw,cockpit,frame,project,screen,get active(){return setup&&!failed},get stats(){return renderer?.info.render}}
})();
