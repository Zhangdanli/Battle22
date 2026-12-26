'use strict';
// Rotations are local to the hangar. Inspect both rigs independently, even
// with two fingers. A drag never changes the stance or aim in a fight.
const Orbit=(()=>{
  const heroView={},foeView={};
  const view=hero=>hero?heroView:foeView;
  let supported;
  function spinning(v,on){
    v.auto=on;v.spin.setAttribute('aria-pressed',on);
    v.spin.lastChild.textContent=on?'暂停':'360°'
  }
  function reset(hero){
    if(hero==null){reset(true);reset(false);return}
    const v=view(hero);
    Object.assign(v,{yaw:0,speed:0,handle:null,free:false,drag:false});
    spinning(v,false);
  }
  function available(active){
    if(active===supported)return;
    supported=active;$('select').classList.toggle('flat',!active);
    for(const v of [heroView,foeView]){
      v.area.setAttribute('aria-label',v.actor+(active?'，左右拖动旋转，点按试听语音':'，点按试听语音'));
    }
  }
  function angle(hero,t){
    const v=view(hero);
    if(v.free)return v.yaw;
    const idle=reduced?0:Math.sin((hero?.72:.77)*t);
    return hero?-.17+.18*idle:.12-.15*idle;
  }
  function step(dt){
    for(const v of [heroView,foeView]){
      if(v.handle!=null)continue;
      if(v.auto)v.yaw+=dt*.78;
      else if(Math.abs(v.speed)>.01){
        v.yaw+=v.speed*dt;v.speed*=Math.exp(-6.7*dt)
      }
    }
  }
  function bind(){
    for(const hero of [true,false]){
      const v=view(hero),name=hero?'Hero':'Foe';
      const el=v.area=$('turn'+name);
      v.actor=hero?'机甲':'巨兽';
      v.spin=$('spin'+name);
      reset(hero);
      function manual(){
        v.yaw=angle(hero,time);v.free=true;v.speed=0;
      }
      v.spin.onclick=()=>{manual();spinning(v,!v.auto)};
      el.onpointerdown=e=>{
        if(e.button!==0||v.handle!=null)return;
        el.setPointerCapture(e.pointerId);
        Object.assign(v,{handle:e.pointerId,from:e.clientX,x:e.clientX,at:e.timeStamp,speed:0,drag:false})
      };
      el.onpointermove=e=>{
        if(v.handle!==e.pointerId||!supported)return;
        if(!v.drag){
          if(Math.abs(e.clientX-v.from)<5)return;
          manual();spinning(v,false);v.drag=true
        }
        const delta=(e.clientX-v.x)*TAU/(el.getBoundingClientRect().width*.84);
        v.yaw+=delta;v.speed=reduced?0:clamp(delta*1000/Math.max(12,e.timeStamp-v.at),-3.8,3.8);
        v.x=e.clientX;v.at=e.timeStamp
      };
      el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
        if(v.handle!==e.pointerId)return;
        if(e.type!=='pointerup'||e.timeStamp-v.at>85)v.speed=0;
        v.handle=null;
      };
      el.onclick=e=>{if(e.detail===0||!v.drag)Radio.preview(hero)};
      el.onkeydown=e=>{
        if(!supported||!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
        e.stopPropagation();e.preventDefault();
        if(e.key==='Home')return reset(hero);
        manual();spinning(v,false);v.yaw+=(e.key==='ArrowRight'?1:-1)*PI/8
      }
    }
  }
  return {bind,reset,angle,step,available};
})();
