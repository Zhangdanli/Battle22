'use strict';
// Front-view movement demonstrations shared by the guide, warm-up and attack cues.
const Coach=(()=>{
  const info={
    shield:['双手在胸前合拢','也可以交叉双臂或双拳护脸','保持合拢可延长护盾'],
    jump:['双臂向左右展开','手腕张开超过肩宽即可','也可轻轻提身，不用跳起'],
    dash:['向一侧倾身','左右都可以，完成后回正','也能向侧边移一步，近战可绕后'],
    shoot:['单手朝镜头出拳','远程时，斜向挥手也能连射','近战时同样的动作会打拳'],
    punch:['单手横扫过胸前','上勾、下劈也能贴身','可左右交替或同手连打，无冷却'],
    charge:['双手举过肩，稍停','双手放松，缓缓放下','近战时举手可退回远程'],
    super:['双手举起，快速下压','能量满时，也可双手前推','能量不足时，自动改为连射']
  };
  function draw(ctx,k,t,x,y,w,h){
    const tone=actions[k][4];
    const phase=(t%2.3)/2.3;
    const u=reduced?1:ease(clamp((phase-.09)/.30))*(1-ease(clamp((phase-.74)/.23)));
    const s=Math.min(w/300,h/210);
    ctx.save();ctx.translate(x+w/2,y+h/2);ctx.scale(s,s);ctx.translate(0,-106);
    ctx.lineJoin='round';ctx.lineCap='round';
    function path(points,stroke,width,fill){
      ctx.beginPath();
      for(const [a,b] of points)ctx.lineTo(a,b);
      if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
    }
    function dot(x,y,r,color){
      ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=color;ctx.fill()
    }
    function arrow(x,y,dx,dy){
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
      const L=Math.hypot(dx,dy);
      ctx.shadowBlur=7;ctx.shadowColor='#f99739';
      path([[0,0],[L,0]],'#ffcb40',4.5);
      path([[L-13,-9],[L+4,0],[L-13,9]],null,0,'#fff1a0');
      ctx.restore()
    }
    function arm(side,amount){
      let ex=46,ey=125,wx=43,wy=151,r=10;
      if(k==='shield'){ex=50;ey=124;wx=62-57*amount;wy=110-10*amount}
      if(k==='jump'){ex=44+36*amount;ey=130-48*amount;wx=48+82*amount;wy=167-86*amount}
      if(k==='dash'){ex=48;ey=122;wx=36;wy=115}
      if(k==='shoot'&&side===1){ex=51;ey=126-25*amount;wx=38;wy=112-26*amount;r+=17*amount}
      if(k==='punch'&&side===1){ex=65-44*amount;ey=119;wx=75-117*amount;wy=96}
      if(k==='charge'||k==='super'){
        const v=k==='super'?1-amount:amount;
        ex=53+9*v;ey=126-58*v;wx=52+14*v;wy=143-127*v
      }
      return [side*ex,ey,side*wx,wy,r]
    }
    const tilt=k==='dash'?.40*u:0;
    function torso(n){
      ctx.translate(0,178);ctx.rotate(n);ctx.translate(0,-178)
    }
    if(k==='dash'){
      path([[0,17],[0,175]],'#97dfff64',2);
      path([[-35,85],[0,77],[35,85],[22,172],[-22,172],[-35,85]],'#9ac9ff55',2);
      arrow(-26,35,-51,0);arrow(28,35,51,0)
    }
    path([[-22,153],[-33,201],[-11,201],[0,178],[11,201],[33,201],[22,153]],'#63c4ee',2,'#0a3763');
    ctx.save();torso(tilt);
    const body=ctx.createLinearGradient(-40,70,43,138);
    body.addColorStop(0,'#64c3ea');body.addColorStop(.5,'#134677');body.addColorStop(1,'#0e2f55');
    path([[-12,62],[12,62],[12,75],[35,83],[24,137],[23,168],[0,175],[-23,168],[-24,137],[-35,83],[-12,75]],'#8de7ff',2,body);
    path([[-27,86],[0,101],[27,86],[22,115],[0,128],[-22,115]],'#5fe9ff',1.6,'#134471');
    for(const yy of [134,144,154])path([[-18,yy],[0,yy+6],[18,yy]],'#73cfff',2);
    dot(0,108,8,tone);dot(0,108,4,'#fff');
    path([[-19,36],[-10,27],[10,27],[19,36],[17,56],[8,67],[-8,67],[-17,56]],'#c1efff',2,body);
    path([[-16,43],[16,43],[11,51],[-11,51]],'#aef9ff',1.8,'#032241');
    path([[-10,47],[10,47]],'#abffff',2.6);
    for(const i of [-1,1]){
      const [ex,ey,wx,wy,r]=arm(i,u);
      const a=[i*33,84],b=[ex,ey],d=[wx,wy];
      const [,,sx,sy]=arm(i,0);
      if(k!=='dash'&&Math.abs(sx-wx)+Math.abs(sy-wy)>21){
        ctx.setLineDash([4,7]);path([[sx,sy],d],'#ffd678a8',3);ctx.setLineDash([]);
        dot(sx,sy,8,'#ffdb7044')
      }
      path([a,b,d],'#05162b',24);path([a,b,d],'#9eeaff',20);path([a,b,d],'#126299',16);
      path([b,d],'#5eb3e1',12);
      dot(...a,12,'#b2ecff');dot(...a,8,'#2780aa');dot(...b,8,'#0b3955');dot(...b,4,'#cbfbff');
      ctx.shadowBlur=12;ctx.shadowColor='#ff9d00';dot(wx,wy,r,'#ffb01b');ctx.shadowBlur=0;
      dot(wx,wy,r*.65,'#fff5bc');
      if(k==='shoot'&&i===1){
        ctx.beginPath();ctx.arc(wx,wy,r+4+u*6,0,TAU);ctx.lineWidth=2.8;ctx.strokeStyle='#ffe387';ctx.stroke();
        arrow(81,87,35,-22)
      }
      if(k==='charge')arrow(i*97,113,0,-74);
      if(k==='super')arrow(i*97,39,0,92);
      if(k==='jump')arrow(i*74,55,i*54,0);
      if(k==='shield')arrow(i*100,78,-i*51,0);
      if(k==='punch'&&i===1)arrow(62,132,-126,0)
    }
    ctx.restore();ctx.restore()
  }
  return {info,draw}
})();
