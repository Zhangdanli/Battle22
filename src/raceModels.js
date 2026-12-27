// Keep the track and hit tests in RaceArt's 200-unit space. Both lanes share
// a transparent WebGL pass; each pose is composited before the next lane draws.
window.RaceModels=(()=>{
  const T=window.THREE;
  let renderer,scene,camera,unavailable=false;
  const runners=[];
  function init(){
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
    if(!context){unavailable=true;return}
    renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
    renderer.setSize(window.tutuTablet?320:448,window.tutuTablet?320:448,false);
    renderer.setClearColor(0,0);
    scene=new T.Scene();
    camera=new T.OrthographicCamera(-128,128,128,-128,1,1000);
    camera.position.set(0,100,500);
    scene.add(new T.HemisphereLight(0xfffbff,0x9cb8ee,1.55));
    function lamp(color,power,x,y,z){
      const light=new T.DirectionalLight(color,power);
      light.position.set(x,y,z);scene.add(light)
    }
    lamp(0xfff6eb,1.98,-3,5,5);
    lamp(0xc2e7ff,.82,4,1,2);
    lamp(0xfff7e4,2.65,2,3,-3);
    canvas.addEventListener('webglcontextlost',()=>{unavailable=true});
    canvas.addEventListener('webglcontextrestored',()=>{unavailable=false});
  }
  function create(i){
    const root=BlenderActors.racer(i),parts={};
    root.traverse(o=>{
      if(o.isMesh)parts[o.name]={mesh:o,rest:o.rotation.clone()};
    });
    scene.add(root);
    return {root,parts}
  }
  function pose({root,parts},i,t,jump,duck,hit,front){
    const wave=Math.sin(t),step=Math.sin(t*2),swing=Math.cos(t);
    const run=front?0:(1-jump)*(1-duck)*(1-hit);
    const turn=front?.095*Math.sin(.6*t):Math.PI+.055*wave*run;
    root.rotation.y=turn;
    const lean=front?0:.17*run+1.02*duck+.14*jump-.27*hit;
    // Rotate the torso around the hips while the feet continue to follow the lane.
    const hips=33;
    const shirt=parts['运动衫'].mesh;
    shirt.rotation.x=lean;
    const bounce=4*run*wave*wave-8*duck;
    shirt.position.set(0,hips*(1-Math.cos(lean))+bounce,-hips*Math.sin(lean));
    const head=parts['头部'];
    head.mesh.rotation.z=head.rest.z+(front?.036:.07)*wave+.23*hit;
    head.mesh.rotation.x=-lean*.25+.05*step;
    const tail=parts['尾巴'].mesh;
    tail.rotation.y=.17*wave;
    tail.rotation.x=-.72*lean+.11*step;
    for(const [side,s] of [['右',-1],['左',1]]){
      const cheer=s===(i?1:-1);
      const sleeve=parts[side+'袖'].mesh,fore=parts[side+'小臂'].mesh;
      const ear=parts[side+(i?'尖耳':'长耳')];
      ear.mesh.rotation.z=ear.rest.z+s*(.06*step-.94*duck-.31*jump);
      ear.mesh.rotation.x=-.14*wave-.33*jump;
      const stride=s*wave*run;
      sleeve.rotation.order='XZY';
      sleeve.rotation.z=s*(front?(cheer?.14*wave:.05*wave):
        (cheer?-1.36:-.16)+jump*1.14+hit*1.31+duck*.56);
      sleeve.rotation.x=front?0:stride*.95-.2-.5*duck;
      fore.rotation.x=front?0:-.58-.18*stride;
      fore.rotation.z=front&&cheer?s*.17*swing:0;
      const leg=parts[side+'腿'].mesh,shoe=parts[side+'跑鞋'];
      const angle=-.7*stride+(s===1?.85:-.68)*jump+.38*hit;
      leg.rotation.x=angle-lean;
      // During recovery the heel lifts; on contact the sole stays level.
      const kick=Math.max(0,s*swing)*run;
      const pitch=.43*kick+.21*jump;
      shoe.mesh.rotation.x=pitch-angle;
      // Shoe origins are on the sole. Account for the toe arc when lifting the heel.
      const clearance=24*Math.sin(pitch)+1.8*kick+3*jump;
      const flight=4*run*Math.max(0,1-2*Math.abs(swing));
      // Rotate around the ankle rather than the origin on the sole. Compensate
      // the vertical component of that offset in the tilted leg frame.
      const heel=-7*kick-4*jump;
      shoe.mesh.position.z=heel;
      shoe.mesh.position.y=(clearance+flight-hips-bounce+heel*Math.sin(angle))/Math.cos(angle);
    }
  }
  function draw(g,i,x,y,height,t,{jump,duck,hit,front}){
    if(unavailable||!T||!window.characterMeshes?.[12+i])return false;
    try{
      if(!renderer)init();
      if(!renderer)return false;
      const actor=runners[i]||(runners[i]=create(i));
      runners.forEach((r,j)=>r.root.visible=i===j);
      pose(actor,i,t,jump,duck,hit,front);
      renderer.render(scene,camera);
      const size=height*256/200;
      g.drawImage(renderer.domElement,x-size/2,y-height/2-size/2,size,size);
      return true
    }catch(error){
      unavailable=true;
      console.warn('跑酷模型不可用，切换平面角色',error);
      return false
    }
  }
  return {draw}
})();
