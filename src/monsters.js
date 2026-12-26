/* Siege chassis. Each rigid part is lit once, then articulated in real time. */
(() => {
  'use strict';
  const catalog = [
    ['#c498ff','#8841e8','#471a9a','#1e1248','#ff20ed','#ffc6ff','#ff4377'],
    ['#b1fff4','#04c8ba','#02739a','#04224c','#16ffd2','#cafffa','#fcff69'],
    ['#ffb574','#fa452d','#a12322','#3d1019','#ff7400','#fff7a1','#ffcd20'],
    ['#fffaba','#f8aa22','#9c5418','#3b2131','#36eeff','#edffff','#6cfcff'],
    ['#90eaff','#1465dc','#10367d','#07153a','#1ee7ff','#d8ffff','#18dfff'],
    ['#99a6b9','#414659','#1c1830','#0b0c1b','#ff4214','#ffbc29','#ff4511']
  ];
  const cache = [];
  const TAU = 2*Math.PI;
  function forge(k) {
    const [rim,paint,base,low,lit,hot,eye] = catalog[k];
    const black='#030612', steel=['#fbffff','#9eadc4','#38485f','#141a32'],
      gold=['#fffedc','#ffcd64','#af541e','#502423'],
      coat=[rim,paint,base,low], graphite=['#92a9c7','#3e4e69','#192037','#0a0c1c'],
      crystal=['#fff',hot,lit,base], claw=k===2?gold:steel;
    let ctx;
    function sprite(x,y,w,h,fn) {
      const canvas=document.createElement('canvas');
      canvas.width=w*2;canvas.height=h*2;
      ctx=canvas.getContext('2d');ctx.scale(2,2);ctx.translate(-x,-y);
      ctx.lineJoin='round';fn();
      const draw=(c,cx=0,cy=0,a=0,dx=0,dy=0,sx=1,sy=1)=>{
        c.save();c.translate(cx+dx,cy+dy);c.rotate(a);c.scale(sx,sy);
        c.drawImage(canvas,x-cx,y-cy,w,h);c.restore();
      };
      draw.surface=canvas;return draw;
    }
    function local(x,y,a,sx,sy,fn) {
      ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(sx,sy);fn();ctx.restore();
    }
    function grad(x,y,u,v,colors) {
      const g=ctx.createLinearGradient(x,y,u,v);
      colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
      return g;
    }
    function shape(xy,close=true){
      ctx.beginPath();ctx.moveTo(xy[0],xy[1]);
      for(let i=2;i<xy.length;i+=2)ctx.lineTo(xy[i],xy[i+1]);
      if(close)ctx.closePath();
    }
    function fill(xy,col){shape(xy);ctx.fillStyle=col;ctx.fill();}
    function stroke(xy,col,w=1){shape(xy,false);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();}
    // Counterclockwise light vector, independent highlights along machined edges.
    function panel(xy,m=coat,depth=2.5) {
      const X=xy.filter((_,i)=>!(i%2)),Y=xy.filter((_,i)=>i%2);
      const x=Math.min(...X),y=Math.min(...Y),u=Math.max(...X),v=Math.max(...Y);
      const d=(u-x)*.23;
      shape(xy);
      ctx.lineWidth=depth;ctx.strokeStyle=black;ctx.stroke();
      ctx.fillStyle=grad(x,y,x+d,v,m);ctx.fill();
      ctx.save();ctx.clip();
      let area=0;
      for(let i=0;i<X.length;i++) {
        const j=(i+1)%X.length;area+=X[i]*Y[j]-X[j]*Y[i];
      }
      for(let i=0;i<X.length;i++) {
        const j=(i+1)%X.length,dx=X[j]-X[i],dy=Y[j]-Y[i];
        const n=Math.sign(area)*(dx*.85-dy*.48)/(Math.hypot(dx,dy)||1);
        stroke([X[i],Y[i],X[j],Y[j]],n>0?'rgba(235,249,255,'+n*.94+')':'rgba(2,0,25,'+(-n)*.86+')',depth*1.48);
      }
      // Chamfered seams and reflected environment across large panels.
      if (v-y>27 && u-x>33) {
        const z=(v-y)*.25;
        fill([x,y+z*2,u,y+z*.15,u,y+z*.63,x,y+2.5*z],'#d4f8ff16');
        stroke([x,y+z*2,u,y+z*.15],'#ffffff20',.8);
        for (let j=0;j<4;j++) {
          const xx=x+(u-x)*(.73-j*.046), yy=y+(v-y)*.65;
          stroke([xx,yy,xx-2,yy+3],'#0e142377',1.3);
        }
      }
      ctx.restore();
    }
    function laser(xy,w=3,color=lit,hi=hot) {
      ctx.save();ctx.shadowColor=color;ctx.shadowBlur=13;
      stroke(xy,color,w*1.55);stroke(xy,hi,w*.65);ctx.restore();
    }
    function rotor(x,y,r,on=true) {
      function disk(rr,col) {
        ctx.beginPath();ctx.arc(x,y,r*rr,0,TAU);ctx.fillStyle=col;ctx.fill();
      }
      disk(1,black);disk(.95,grad(x-r,y-r,x+r,y+r,steel));
      disk(.85,black);disk(.79,grad(x,y+r,x,y-r,graphite));disk(.64,black);
      for(let i=0;i<10;i++)local(x,y,i*TAU/10,r,r,()=>{
        stroke([0,-.66,0,-.83],black,.08);
        stroke([.055,-.68,.055,-.79],'#d2ecff77',.026);
      });
      if(on) {
        ctx.save();ctx.shadowColor=lit;ctx.shadowBlur=13;
        disk(.55,lit);disk(.48,low);disk(.31,lit);disk(.2,'#fff');ctx.restore();
        for(let j=0;j<6;j++)local(x,y,j*TAU/6,r,r,()=>{
          stroke([0,-.36,.15,-.56],black,.056);
          stroke([-.07,-.36,.05,-.49],rim,.026);
        });
        disk(.14,hot);disk(.10,'#fff');
      } else disk(.41,grad(x,y-r/2,x,y+r/2,steel));
    }
    function lance(x,y,len,w,a,mat=crystal) {
      local(x,y,a,1,1,()=>{
        panel([-w,0,-w*.62,-len*.49,0,-len,w,-len*.25,w*.7,-2],mat);
        fill([0,-len*.96,-1,-5,w,-len*.25],low+'99');
        stroke([-w*.48,-len*.43,0,-len*.94],'#fff',1.4);
        panel([-w-4,3,-w,-len*.39,0,-len*.22,w+1,-len*.37,w+4,0,0,8],graphite);
        if(mat===crystal)laser([0,-len*.25,0,-len*.71],2);
      });
    }
    // Pivot points and the firing sockets share the same local transforms.
    function at(x,y,a=0,sx=1,sy=sx){
      const C=Math.cos(a),S=Math.sin(a);
      return (u,v)=>({x:x+C*u*sx-S*v*sy,y:y+S*u*sx+C*v*sy});
    }
    function flare(c,pt,size,opacity,color=lit) {
      if (opacity<=.01)return;
      const {x,y}=pt,g=c.createRadialGradient(x,y,0,x,y,size);
      g.addColorStop(0,'#fff');g.addColorStop(.23,color);g.addColorStop(1,color+'00');
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(1,opacity);
      c.fillStyle=g;c.fillRect(x-size,y-size,2*size,2*size);c.restore();
    }
    const dark=[rim,base,low,black];
    if(k===0) {
      // The hunter's tail is an articulated bridge, never a stretched image.
      const link=sprite(-22,-34,88,77,()=>{
        panel([-13,-10,16,-20,52,-13,59,0,48,17,10,17,-14,10],graphite);
        panel([-8,-8,9,-23,27,-26,49,-14,41,18,15,24,-6,18],coat,3.5);
        panel([14,-19,33,-16,45,-8,40,15,17,13,7,4],dark);
        panel([12,8,32,10,45,36,23,25],steel);
        laser([13,-16,9,0,13,14],2.8);laser([22,13,41,32],1.8);
        rotor(0,0,12,false);
      });
      const sting=sprite(-109,-63,142,149,()=>{
        panel([-52,-9,-35,21,-60,52,-72,37,-73,1],graphite);
        panel([-76,12,-56,29,-79,73,-86,28],steel,3);
        fill([-81,26,-79,72,-70,26],base);laser([-79,27,-79,70],4);
        lance(-21,-15,42,11,.33);lance(-37,-11,45,9,-.21);
        lance(-54,-6,42,10,-.99,steel);
        panel([-76,6,-57,-17,-28,-31,4,-23,18,-4,7,22,-29,29,-51,19,-53,6],coat,4);
        panel([-65,4,-52,-9,-15,-21,8,-3,-13,18,-49,11],dark);
        laser([-57,0,-42,-5,-35,-3],4);rotor(-16,-1,18);
      });
      const shell=sprite(-132,-104,276,148,()=>{
        panel([-111,-10,-79,-51,45,-46,122,-16,100,19,18,36,-81,29,-110,9],graphite,4);
        for(let i=5;i>=0;i--)local(-68+i*29,-36+(i-1.7)**2*1.68,.16-.065*i,1-i*.034,1,()=>{
          lance(9,-5,42,12,.8,i%2?dark:crystal);
          panel([-30,-1,-13,-23,11,-25,36,-5,27,29,-6,42,-28,22],coat,3);
          panel([-14,-6,8,-12,24,1,22,19,-9,35,-18,18],dark);
          laser([-9,0,11,-5,20,3],3.3);stroke([-9,19,12,11],rim,2);
        });
        panel([-80,1,6,-16,71,-7,92,14,56,19,-42,30,-71,23],graphite);
        for(let i=0;i<5;i++)laser([-60+i*28,13,-46+i*28,5],2.7);
      });
      const mask=sprite(-99,-56,142,120,()=>{
        panel([-47,-9,-31,-29,19,-25,32,-7,19,24,-19,30,-51,15,-62,2],graphite,4);
        panel([-56,-2,-42,-25,-14,-34,19,-24,12,2,-18,14,-47,12],dark);
        panel([-59,-8,-33,-32,26,-43,0,-16,-26,-8],coat,3);
        panel([-37,14,-5,-4,31,-17,11,18,-24,29],steel);
        panel([-20,18,1,0,39,-9,24,17,-4,34],coat);
        lance(-51,12,41,8,-2.47,steel);lance(-33,18,45,10,-2.57,dark);
        laser([-54,0,-38,-2,-14,-11],5,eye,'#ffefdd');
        for(let i=0;i<3;i++)laser([-31+7*i,4-2*i,-28+7*i,3-2*i],2.4,eye);
        rotor(9,4,11);
      });
      const hip=sprite(-14,-31,96,60,()=>{
        panel([-10,7,4,-14,66,-15,70,4,50,17,4,14],graphite);
        panel([0,-12,35,-24,69,-16,55,0,6,9],coat);
        laser([15,-9,35,-15,55,-11],2.2);
        rotor(2,0,13);
      });
      const leg=sprite(-25,-47,76,170,()=>{
        lance(2,-2,40,8,.45,dark);
        panel([-13,-5,9,-9,29,53,18,77,3,67,-11,28],graphite);
        panel([10,48,27,56,39,120,18,95],steel);
        panel([-12,-6,4,-12,18,-4,29,47,16,88,-2,51],coat,3);
        panel([-6,5,8,-5,21,31,17,63,2,48],dark);
        laser([2,10,10,21,16,51],2.6);laser([18,71,33,102],1.6);
        rotor(2,0,13,false);
      });
      const palm=sprite(-139,-63,174,139,()=>{
        for(let i=0;i<3;i++)lance(-25+i*14,-12,44-i*5,8,.47);
        panel([20,-8,7,-24,-29,-33,-60,-12,-44,16,-5,28,21,14],graphite,4);
        panel([-25,-6,-42,14,-79,25,-97,23,-127,-4,-113,28,-90,45,-44,41,-15,31],steel,3);
        panel([-20,7,-43,28,-88,36,-108,26,-95,46,-46,48,-12,29],coat);
        laser([-42,25,-89,33,-116,11],2.7);
        for(let i=0;i<3;i++)panel([-47-i*14,27,-55-i*14,12,-60-i*14,29],steel);
        panel([23,-15,6,-24,-22,-22,-43,5,-31,28,5,30,25,15],coat,4);
        laser([11,-11,17,5,11,13],3);
      });
      const pin=sprite(-115,-66,145,95,()=>{
        panel([12,14,-32,-19,-60,-23,-106,-6,-91,-29,-69,-44,-28,-52,7,-31],steel,3);
        panel([13,-3,-5,-36,-31,-53,-65,-46,-89,-30,-44,-34,-14,-2],coat);
        laser([-8,-16,-32,-38,-63,-35],3);laser([-66,-27,-97,-13],2.4);
        rotor(0,0,21);
      });
      const tailPath=[[93,-106],[149,-132],[184,-178],[186,-231],[153,-279],[105,-305],[52,-306],[1,-278]];
      return function scorpion(c,{time:t=0,wind:w=0,hit:h=0,sad:s=0,fire:f=0,rage:r=0,
                                  step=0,leap=0,lunge=0,smash=0}){
        const b=Math.sin(t*3.2),x=9*h-15*lunge,y=-110+3*b+19*s+8*w+14*smash;
        const aux=[];
        function legs(far){
          c.save();if(far)c.globalAlpha*=.67;
          for(let i=0;i<4;i++){
            const side=i<2?-1:1,phase=t*11+i*2.1+3*far;
            const tx=x-49+i*43,ty=y+9;
            const kx=tx+side*(25+Math.abs(i-1.5)*14)+step*10*Math.sin(phase)+(far?-17:7);
            const ky=y-10+15*far+7*Math.cos(phase)*step+8*w;
            hip(c,0,0,Math.atan2(ky-ty,kx-tx),tx,ty,Math.hypot(kx-tx,ky-ty)/60,.91);
            const foot=-16*far-step*21*Math.max(0,Math.sin(phase))-28*leap;
            leg(c,0,0,0,kx,ky,side*(i%3?.52:1.13),(foot-ky)/120);
          }
          c.restore();
        }
        function claw(far) {
          const dir=far?-1:1, bend=Math.sin(t*3.8+dir);
          const bx=x-52,by=y+6;
          const px=x-(far?144+32*f:121)-15*lunge+7*w,py=y+dir*(far?94-14*f:43)+4*bend+9*s*dir;
          hip(c,0,0,Math.atan2(py-by,px-bx),bx,by,Math.hypot(px-bx,py-by)/60,1.27);
          const angle=dir*(.095+.067*bend)-.12*w+.15*lunge,scale=far?.72:1;
          palm(c,0,0,angle,px,py,scale,scale);
          const pivot=at(px,py,angle,scale)(-21,1);
          pin(c,0,0,angle+.11+.08*bend+.32*w-.14*lunge,pivot.x,pivot.y,scale,scale);
          aux.push(at(px,py,angle,scale)(-118,-5));
        }
        legs(1);
        let tip;
        tailPath.forEach(([u,v],i)=>{
          const a=i/7,px=x+u+a*(8*Math.sin(t*3+a)-39*f+17*w+36*s);
          const py=v+(y+110)*(1-a)+a*(6*Math.cos(t*3-a)-6*w+102*s)+a*a*(41*f+16*lunge);
          if(i){
            const dx=px-tip.x,dy=py-tip.y;
            link(c,0,0,Math.atan2(dy,dx),tip.x,tip.y,Math.hypot(dx,dy)/50,1.11-.047*i);
          }
          tip={x:px,y:py};
        });
        const angle=-.12*b-.22*w+.56*f+.25*lunge-.11*h;
        sting(c,0,0,angle,tip.x,tip.y);
        const muzzle=at(tip.x,tip.y,angle)(-79,73);
        claw(true);shell(c,0,0,0,x,y);
        legs(0);
        const head=at(x-67,y-32,.04*b-.27*s+.15*h);
        mask(c,0,0,.04*b-.27*s+.15*h,x-67,y-32);
        claw(false);
        const optic=head(-38,-2);
        flare(c,optic,28,.31+.21*r,eye);
        flare(c,muzzle,11+28*w+26*f,.34+.55*w+.63*f);
        return {muzzle,eye:optic,aux};
      };
    }
    if(k===1) {
      const plume=sprite(-25,-30,200,65,()=>{
        panel([-10,-8,13,-21,108,-19,169,0,108,23,22,26,-18,5],dark,3);
        panel([-8,-12,20,-19,108,-19,165,0,107,-6,30,5],steel);
        panel([11,5,88,-5,168,0,110,13,62,16],coat);
        laser([23,9,89,4,151,1],4.2);
        panel([-15,-2,12,-17,56,-6,21,13,-10,12],graphite);
        laser([1,-3,19,-8,37,-5],2.5);
      });
      const wing=sprite(-44,-73,179,127,()=>{
        panel([-16,20,-19,-12,3,-24,84,-29,99,-1,72,16,10,31],graphite,4);
        panel([-11,-18,37,-30,92,-18,48,-3,20,17,-14,14],coat);
        panel([7,-19,38,-31,115,-36,52,-24,20,-10],steel);
        laser([3,-15,28,-24,78,-30],2.7);
        panel([26,7,47,-13,87,-13,65,5,35,16],dark);
        laser([41,3,52,-6,71,-7],2.7);
        rotor(84,0,16);rotor(0,0,24);
        lance(78,-5,54,10,.44,steel);
      });
      const body=sprite(-122,-66,263,148,()=>{
        panel([-87,-12,-38,-38,22,-42,103,-1,123,20,55,36,-6,49,-45,32],graphite,4);
        for(let i=5;i>=0;i--)local(-51+i*26,-34+i*6,.19,1,1,()=>{
          panel([-18,9,-6,-12,26,-6,40,20,5,59,-14,44],coat);
          panel([-12,13,0,13,24,50,-6,38],dark);
          laser([-8,18,4,32,13,36],2.5);
        });
        for(let i=0;i<3;i++)local(-75+i*19,4+i*8,.12,1,1,()=>{
          panel([-14,-22,20,8,54,29,14,19,-4,6],i===0?steel:coat);
          laser([2,3,18,14,35,21],2.1);
        });
        rotor(-20,4,18);
      });
      const head=sprite(-88,-81,175,126,()=>{
        lance(-8,-17,55,9,.72,dark);lance(-19,-16,83,10,1.05,steel);
        panel([-53,9,-47,-9,-27,-26,15,-26,35,-10,12,21,-29,17],graphite,3);
        panel([-56,-7,-23,-30,44,-34,16,-13,-29,-3],coat,4);
        panel([-39,-6,-15,-16,23,-17,36,4,-2,20,-36,11],dark);
        panel([-44,-6,-18,-24,39,-27,7,-16,-22,-10],steel);
        panel([-75,6,-56,-11,-33,-8,-40,9,-62,17,-72,34,-76,22],gold);
        fill([-73,6,-55,-9,-37,-6,-62,4],rim);
        laser([-37,-5,-20,-7,-8,-12],5,'#ffb80e',hot);
        for(let i=2;i>=0;i--)local(0,-5+9*i,.1*i,1,1,()=>{
          panel([-11,-5,35,-12,68+i*5,-18,33,1,5,10],i===1?steel:coat);
          laser([8,0,32,-5,55,-11],2);
        });
        rotor(7,1,11);
      });
      const bill=sprite(-60,-12,78,49,()=>{
        panel([-50,1,-6,-4,8,2,-7,15,-34,11],gold);
        panel([-34,8,-6,4,0,12,-11,19],steel);
      });
      const foot=sprite(-61,-18,111,139,()=>{
        panel([-13,-2,1,-11,34,9,37,46,19,51,2,26],dark,3);
        panel([5,6,21,8,30,39,20,35],steel);rotor(27,39,11,false);
        panel([-29,67,-12,48,30,37,39,50,-7,76,-46,70],coat,3);
        for(let i=0;i<3;i++)local(-30+i*17,63+i*.5,.1*i,1,1,()=>{
          panel([1,-11,-23,14,-18,34,-13,18,11,7],gold);
          fill([-22,13,-11,1,-19,26],hot);
        });
        laser([-9,56,7,47],2.4);
      });
      const spine=sprite(-8,-22,53,44,()=>{
        panel([-6,-11,22,-14,38,-7,36,8,15,13,-7,8],graphite);
        panel([-1,0,3,-12,44,-19,27,2,6,7],coat);laser([6,-3,33,-14],2.4);
      });
      const vane=sprite(-14,-24,110,58,()=>{
        panel([-11,-8,18,-19,91,1,16,15],steel);panel([-6,0,19,-14,72,-2,37,5,8,11],coat);
        laser([4,0,26,-4,67,-1],2.6);
      });
      return function raptor(c,{time:t=0,wind:w=0,hit:h=0,sad:s=0,fire:f=0,rage:r=0,
                               leap=0,lunge=0,smash=0}){
        const b=Math.sin(4.35*t),cycle=Math.cos(4.35*t);
        const x=-38+5*Math.cos(2.175*t)-18*lunge+13*h,y=-188-10*b-8*w+17*lunge+33*smash+61*s;
        const tilt=-.05*cycle+.14*w-.1*lunge+.16*h-.25*smash-.21*s;
        const breast=at(x,y,tilt),aux=[];
        function fan(far){
          const base=breast(-11,-22),scale=far?.72:1;
          const rot=(far?-1.52:-.73)-.15*cycle+.20*lunge-.05*w+.25*s;
          const hub=at(base.x,base.y,rot,scale)(84,0);
          for(let i=0;i<=7;i++){
            const orient=(far?-1.53:-.51)+i*(.141+.032*w)-.22*cycle+
              .09*Math.cos(4.35*t-.19*i)+.35*lunge+.30*s-.07*leap;
            const origin=at(hub.x,hub.y,rot,scale)(-6*i,2*i);
            const len=scale*(1+.018*i-.115*Math.max(0,i-4));
            plume(c,0,0,orient,origin.x,origin.y,len,scale);
            if(i===1)aux.push(at(origin.x,origin.y,orient,len,scale)(169,0));
          }
          wing(c,0,0,rot,base.x,base.y,scale,scale);
        }
        fan(true);
        let tail=breast(79,14);
        for(let i=0;i<5;i++) {
          const rot=.62-.115*i+.26*Math.sin(t*3.43-i*.58)-.3*s;
          spine(c,0,0,rot,tail.x,tail.y,.88,1.1-.091*i);
          tail=at(tail.x,tail.y,rot)(26,0);
        }
        for(let i=-1;i<=1;i++)vane(c,0,0,i*.39+.22*Math.sin(t*3.5),tail.x,tail.y,i===0?.82:.64,.71);
        for(const d of [-1,1]){
          const base=breast(18+d*15,24);
          foot(c,0,0,-d*.39+.33*w+.31*f+.15*b-.58*s,base.x,base.y,d===-1?.84:1,d===-1?.84:1);
        }
        body(c,0,0,tilt,x,y);
        fan(false);
        const skull=breast(-96,-16),rot=tilt+.065*b-.16*w-.14*f+.15*h-.25*s;
        const anchor=at(skull.x,skull.y,rot),jaw=anchor(-19,9);
        bill(c,0,0,rot-.1-.13*w-.49*f,jaw.x,jaw.y);
        head(c,0,0,rot,skull.x,skull.y);
        const muzzle=anchor(-69,14),optic=anchor(-23,-7);
        flare(c,muzzle,12+32*w+28*f,.25+.55*w+.7*f);
        flare(c,optic,22,.31+.2*r,'#ffb911');
        return {muzzle,eye:optic,aux};
      };
    }
    if(k===3){
      const tiger=sprite(-134,-86,261,148,()=>{
        panel([-122,-14,-93,-55,-11,-42,98,-63,117,-14,87,30,-47,41,-114,22],graphite,5);
        for(let i=0;i<7;i++)local(-93+i*31,-45+14*Math.sin(i*.7),-.23,1,1,()=>{
          panel([-16,23,3,-10,34,-10,18,46,-6,52],coat,3);
          panel([3,-10,19,-12,-5,39],graphite);
        });
        panel([-119,9,87,-2,94,16,-44,29,-78,27],steel);
        panel([-84,15,65,4,56,22,-60,32],graphite);
        laser([-69,16,60,8],3);
      });
      const muzzleTop=sprite(-115,-100,177,201,()=>{
        panel([-93,1,-62,-31,-20,-50,34,-29,40,17,8,40,-36,32],graphite);
        for(let i=0;i<2;i++)local(-16+i*17,-25,.12,1,1,()=>{
          panel([-14,6,-10,-20,45,-60,23,-5],i?gold:graphite);
          laser([-4,-15,32,-48],3);
        });
        panel([-91,-2,-65,-35,-40,-42,3,-36,38,6,-10,37,-47,17],coat,4);
        panel([-50,-29,-20,-34,32,-19,-10,-7],graphite);
        panel([-96,-2,-62,-34,-20,-42,-46,-17,-71,4],steel);
        panel([-101,3,-84,-11,-66,-7,-72,11,-92,12],graphite);
        panel([-76,6,-63,5,-53,51,-41,89,-70,53],steel);
        panel([-53,3,-34,6,-27,57,-14,82,-43,52],steel);
        laser([-46,14,-39,49],2);
        panel([-65,-7,-40,-17,-1,-19,-38,1],graphite);
        laser([-58,-9,-36,-10,-17,-15],4);
        for(let j=0;j<3;j++)panel([-33+16*j,4,-22+16*j,-2,-14+16*j,33],graphite);
        panel([-8,-34,48,-63,19,-27,0,-18],gold);
        rotor(6,-7,12);
      });
      const jaw=sprite(-101,-19,132,61,()=>{
        panel([-91,-2,-40,2,7,-11,18,11,-67,29,-88,20],graphite);
        panel([-90,3,-37,14,-78,21],steel);
        for(let i=0;i<5;i++)local(-80+i*12,0,0,1,1,()=>panel([0,4,2,-10,9,4],steel,1.3));
      });
      const thigh=sprite(-36,-40,127,89,()=>{
        panel([-31,-8,-9,-33,23,-27,79,-12,84,11,19,34,-17,29],coat,4);
        panel([-23,-12,6,-23,46,-13,62,4,15,21,-19,20],gold);
        for(let i=0;i<3;i++)panel([17+14*i,17,24+13*i,-13,30+13*i,12],graphite);
        rotor(0,0,20);
      });
      const shin=sprite(-18,-29,108,62,()=>{
        panel([-8,-16,36,-19,82,-9,79,10,24,22,-7,17],coat);
        panel([4,-10,30,-18,70,-4,30,13],graphite);
        laser([18,-5,45,-2],3);rotor(0,0,13,false);
      });
      const paw=sprite(-64,-23,90,43,()=>{
        panel([-42,3,-19,-20,10,-16,21,3,17,16,-36,16],graphite);
        panel([-45,4,-19,-21,5,-15,-8,5],coat);
        for(let i=0;i<3;i++)panel([-36+13*i,-2,-58+13*i,17,-34+13*i,11],steel);
      });
      const tail=sprite(-4,-14,36,28,()=>{
        panel([-1,-10,27,-9,28,8,0,10],graphite);
        panel([3,-11,16,-10,16,11,3,11],gold);
        laser([20,-8,20,8],2);
      });
      const bolt=sprite(-11,-36,103,69,()=>{
        panel([-5,-10,36,-24,25,-8,86,0,20,22,30,7,-8,12],gold);
        panel([11,-5,28,-15,76,0,41,10],steel);
        laser([3,1,26,-7,70,-1],3);
      });
      return function cat(c,{time:t=0,wind:w=0,hit:h=0,sad:s=0,fire:f=0,rage:r=0,step=0,leap=0,lunge=0,smash=0}){
        const stride=Math.max(step,lunge),breath=Math.sin(3*t);
        const x=6+10*h-16*lunge,y=-147-4*breath+25*w+33*smash+36*s+stride*4*Math.sin(13*t);
        const a=-.12*w+.09*leap+.1*h-.12*smash-.15*s,core=at(x,y,a),aux=[];
        function legs(side){
          c.save();if(side<0)c.globalAlpha*=.75;
          for(const dir of [-1,1]){
            const joint=core(dir*78,dir<0?-7:0),cycle=9*t+dir*side*Math.PI/2;
            const px=dir*77+side*29+stride*29*Math.cos(cycle)+dir*(22*lunge+14*leap);
            const py=-17-23*stride*Math.max(0,Math.sin(cycle))-leap*(dir<0?37:22);
            const dx=px-joint.x,dy=py-joint.y,len=Math.max(1,Math.hypot(dx,dy));
            const bend=dir*Math.sqrt(Math.max(90,77*77-len*len*.25))/len;
            const kx=(px+joint.x)*.5-bend*dy,ky=(py+joint.y)*.5+bend*dx;
            const stretch=(item,from,top,to,end,n)=>item(c,0,0,Math.atan2(end-top,to-from),from,top,Math.hypot(end-top,to-from)/n,dir);
            paw(c,0,0,.17*leap,px,py);
            stretch(thigh,joint.x,joint.y,kx,ky,72);stretch(shin,kx,ky,px,py,79);
            if(dir<0)aux.push({x:px-44,y:py+9});
          }
          c.restore();
        }
        let tip=core(98,-12),angle=-.23;
        for(let i=0;i<8;i++){
          tail(c,0,0,angle,tip.x,tip.y,1,1-i*.048);
          tip=at(tip.x,tip.y,angle)(23,0);
          angle-=.35+.067*Math.sin(t*3.8-i*.48)+.04*w;
        }
        bolt(c,0,0,angle,tip.x,tip.y);
        legs(-1);tiger(c,0,0,a,x,y);
        const head=core(-98,-44),rot=a+.17*w-.21*f+.13*h-.1*s;
        const skull=at(head.x,head.y,rot),lower=skull(-3,15);
        jaw(c,0,0,rot-.10-.21*w-.32*f,lower.x,lower.y);
        muzzleTop(c,0,0,rot,head.x,head.y);legs(1);
        const muzzle=skull(-85,19),optic=skull(-41,-10);
        flare(c,muzzle,11+32*f+28*w,.25+.6*f+.6*w);flare(c,optic,20,.45+.24*r);
        return {muzzle,eye:optic,aux};
      };
    }
    if(k===4){
      const upper=sprite(-194,-154,330,219,()=>{
        for(let j=0;j<4;j++)lance(-6+j*22,-48+j*8,101-j*12,18,.75,j%2?steel:coat);
        panel([-172,-9,-163,-51,-115,-88,-49,-102,25,-85,91,-31,117,13,52,32,-39,14,-139,5],coat,4);
        panel([-173,-9,-142,-60,-67,-93,11,-78,56,-49,-18,-68,-89,-67,-140,-36],steel,3);
        panel([-148,-15,-104,-60,-55,-79,-9,-72,56,-36,73,-4,15,19,-59,10],coat);
        panel([-152,-20,-104,-40,-38,-44,-71,3,-131,1],graphite,3);
        laser([-141,-16,-93,-8,-58,-25],4);
        rotor(-88,-13,12);
        for(let i=0;i<5;i++)local(2+i*19,-32+i*3,.3,1,1-i*.08,()=>{
          panel([-17,-19,0,-20,16,5,17,36,1,46,0,8],dark);
          laser([-3,-9,8,5,7,30],3.6);
        });
        for(let i=0;i<8;i++)local(-144+i*14,2+i*.9,.06,1,1,()=>panel([-2,-3,1,13,3,0],steel,1.4));
      });
      const lower=sprite(-196,-27,280,118,()=>{
        panel([-175,-2,-101,-5,27,-7,59,31,3,61,-84,67,-145,47],steel,4);
        panel([-180,-4,-140,0,-65,-10,12,-2,-12,18,-113,22],graphite);
        panel([-172,1,-86,15,-65,28,-120,26],coat);
        laser([-156,1,-87,10,-40,6],4);
        for(let i=0;i<8;i++)local(-118+15*i,27,.12,1,1,()=>{
          panel([-5,-19,2,-30,5,-20],steel,1.3);
          stroke([0,0,7,23],low,3);stroke([3,1,10,23],rim,1.4);
        });
      });
      const fin=sprite(-36,-46,228,220,()=>{
        panel([-21,-27,55,-20,112,23,159,112,58,86,-13,26],dark,4);
        for(let i=0;i<4;i++)local(9-i*6,i*11,.104*i,1,1,()=>{
          panel([0,-5,65,-3,175,87,54,39,-12,14],i%2?steel:coat);
          panel([16,9,66,15,169,84,53,31],dark);
          laser([26,15,69,25,151,75],3.3);
        });
        panel([-28,9,-17,-24,17,-36,43,-4,17,32,-13,26],graphite);
        rotor(1,0,23);
      });
      const segment=sprite(-7,-42,51,87,()=>{
        panel([-4,-34,35,-32,34,31,0,37],graphite);
        panel([1,-38,19,-37,20,31,0,37],coat);
        laser([23,-32,26,1,23,30],3.5);
      });
      const fluke=sprite(-6,-116,114,133,()=>{
        panel([-3,6,24,-58,78,-107,69,-45,43,-8],dark,3);
        panel([5,0,29,-59,85,-104,56,-51],steel);
        laser([14,-9,35,-42,68,-84],3);
      });
      return function whale(c,{time:t=0,wind:w=0,hit:h=0,sad:s=0,fire:f=0,rage:r=0,leap=0,lunge=0,smash=0}){
        const b=Math.sin(t*2.28),x=-38-18*lunge+8*h,y=-197+12*b-8*w+23*smash+24*s;
        const a=.06*Math.sin(t*2.28+.8)+.17*w-.16*lunge-.19*smash+.1*h-.13*s;
        const body=at(x,y,a),aux=[];
        let tip=body(89,-4),angle=a;
        for(let i=0;i<5;i++){
          angle+=.103*Math.sin(3*t-i*.63)+.026*s;
          segment(c,0,0,angle,tip.x,tip.y,.9,1-.136*i);
          tip=at(tip.x,tip.y,angle)(21,0);
        }
        for(const d of [-1,1])fluke(c,0,0,angle,tip.x,tip.y,.9,d*.82);
        function paddle(d){
          const pivot=body(d===1?-18:-64,d===1?19:0);
          const angle=a+(d===1?-.06:-1.72)-.14*Math.cos(t*2.28)-.14*w+.15*lunge;
          const scale=d===1?.75+.07*b-.08*leap:.95;
          fin(c,0,0,angle,pivot.x,pivot.y,scale,scale);
          aux.push(at(pivot.x,pivot.y,angle,scale)(159,112));
        }
        paddle(-1);
        const hinge=body(0,26);
        lower(c,0,0,a-.03-.15*w-.25*f-.04*b,hinge.x,hinge.y);
        upper(c,0,0,a,x,y);paddle(1);
        const muzzle=body(-163,16+14*w+22*f),optic=body(-88,-13);
        flare(c,muzzle,21+28*w+32*f,.27+.5*w+.75*f);
        flare(c,optic,22,.24+.28*r);
        return {muzzle,eye:optic,aux};
      };
    }
    if(k===5){
      const torso=sprite(-145,-193,281,247,()=>{
        for(let i=0;i<3;i++)lance(-18+i*26,-73,101-i*13,16,.25,gold);
        panel([-108,-70,-72,-102,29,-120,112,-86,87,-15,28,35,-36,28,-101,-17],graphite,5);
        panel([-41,-88,12,-101,69,-70,62,-10,3,24,-45,-6],dark);
        for(let i=0;i<4;i++)local(17,-83+i*25,.04,1-.06*i,1,()=>{
          panel([-52,-12,19,5,76,-24,61,6,15,23,-44,8],coat,4);
          laser([-35,5,12,17,53,-1],3.2);
        });
        panel([-60,3,4,32,54,14,47,47,-40,47],graphite);
        panel([-107,-38,-83,-31,-59,27,-78,15],gold);
      });
      const helm=sprite(-87,-69,167,141,()=>{
        panel([-72,-15,-49,-39,19,-51,64,-26,53,24,17,41,-49,35],coat,4);
        for(let i=0;i<12;i++)local(-29,0,i*TAU/12,1,1,()=>{
          panel([-11,-30,-12,-46,0,-53,11,-36,8,-26],i%3?graphite:gold);
        });
        local(-29,0,0,.9,1,()=>{
          for(const [r,color] of [[32,black],[27,lit],[21,hot],[15,lit]]){
            ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();
          }
          fill([0,-19,-6,0,0,19,6,0],black);
        });
      });
      const pauldron=sprite(-79,-112,178,228,()=>{
        panel([-58,-47,18,-69,60,-14,51,60,11,99,-24,93,-55,25],graphite,4);
        for(let i=0;i<3;i++)local(-38+i*36,-36-i*6,.18,1,1,()=>{
          lance(9,-6,51,10,.21,gold);
          panel([-22,-4,-6,-29,20,-13,27,31,14,77,-16,65],coat,4);
          laser([19,-4,10,19,17,30,6,61],3.7);
        });
        panel([-36,47,4,73,9,102,-17,87],gold);
        laser([8,46,-2,64,13,87],4);
      });
      const arm=sprite(-82,-66,158,170,()=>{
        panel([-42,-19,-3,-38,42,-17,63,25,37,80,-28,73,-56,47],coat,4);
        panel([34,6,60,14,54,34,29,53],gold);
        laser([-26,-13,-8,7,-21,16,-1,43],5);
        panel([-71,30,-33,4,19,22,36,69,-22,91,-66,71],graphite,4);
        panel([-58,41,-35,13,-5,26,11,66,-28,74],gold);
        panel([-49,40,-31,22,-15,39,-4,61,-29,62],dark);
        laser([-34,32,-21,53],5);
        for(let i=0;i<4;i++)stroke([-65+i*6,30-i*4,-52+i*5,71+i*4],rim,2);
      });
      const foot=sprite(-86,-146,158,155,()=>{
        panel([-40,-124,13,-134,46,-88,28,-30,40,-4,-67,-6,-45,-44,-28,-47],graphite,4);
        for(let i=0;i<3;i++)local(0,-119+i*25,.1,1,1,()=>{
          panel([-51,9,-33,-10,32,-12,48,8,17,20],coat);
          laser([-33,4,-8,10,19,6],3);
        });
        panel([-41,-68,4,-55,32,-68,30,-48,3,-36,-26,-41],gold);
        panel([-76,-20,-26,-39,21,-33,47,-3,-75,-2],coat,4);
        fill([-73,-16,-28,-30,6,-7,-73,-7],black);
      });
      const rock=sprite(-24,-23,47,60,()=>{
        panel([-16,-2,-8,-15,6,-20,19,-2,12,14,-3,16],coat);
        fill([-11,-5,-1,-15,15,-3,2,1],rim);laser([-4,9,8,16,1,28],2);
      });
      return function titan(c,{time:t=0,wind:w=0,hit:h=0,sad:s=0,fire:f=0,rage:r=0,step=0,leap=0,lunge=0,smash=0}){
        const b=Math.sin(t*3),x=4+9*h-14*lunge,y=-175+5*b+32*s+17*smash+9*w;
        const tilt=-.09*lunge-.12*s+.08*w,body=at(x,y,tilt),aux=[];
        for(let i=0;i<10;i++){
          const a=i*TAU/10+t*.55,scale=.67+.21*Math.sin(i*2);
          rock(c,0,0,a,x+176*Math.cos(a),y-57+80*Math.sin(a)+10*Math.sin(3*t+i),scale,scale);
        }
        for(const side of [-1,1])foot(c,0,0,0,x+side*60,-21*step*Math.max(0,side*Math.sin(6*t))-15*leap,1,1-(y+175)/140);
        function fist(d){
          const sh=body(88*d,-57);
          const angle=.34-.1*d+.09*b*d-.17*w+.54*lunge+.39*f+.26*leap;
          pauldron(c,0,0,angle,sh.x,sh.y,.89,.92);
          const elbow=at(sh.x,sh.y,angle)(7,81);
          const bend=angle+.23+.40*w+.51*f+.20*smash;
          arm(c,0,0,bend,elbow.x,elbow.y);
          aux.push(at(elbow.x,elbow.y,bend)(-24,44));
        }
        fist(-1);
        torso(c,0,0,tilt,x,y);
        const mask=body(-55,-84),spin=tilt+.06*b+.17*w-.11*f-.28*s;
        helm(c,0,0,spin,mask.x,mask.y);
        fist(1);
        const optic=at(mask.x,mask.y,spin)(-29,0);
        flare(c,optic,43+19*w,.11+.19*w+.42*f+.085*r);
        return {muzzle:optic,eye:optic,aux};
      };
    }
    // The king carries an exposed spinning furnace below its shoulder.
    const furnace=sprite(-58,-57,116,114,()=>{
      for(let i=0;i<10;i++)local(0,0,i*TAU/10,1,1,()=>{
        panel([-13,-25,-19,-39,-1,-51,11,-42,7,-25],i%2?coat:gold);
        laser([-9,-32,-9,-38,0,-43],2.3);
      });
      rotor(0,0,35);
      for(let i=0;i<8;i++)local(0,0,i*TAU/8,1,1,()=>{
        panel([-3,-23,-7,-16,-4,-9,6,-13,10,-20],gold,1.2);
        laser([-1,-13,4,-19],2.4);
      });
    });
    const tail=sprite(46,-189,197,155,()=>{
      panel([56,-114,117,-83,149,-90,181,-130,206,-140,188,-89,152,-59,89,-43,53,-65],graphite);
      for(let i=0;i<6;i++) {
        const t=i/5;
        local(98+93*t,-70+20*t-66*t*t,-t*t*1.27,1-.61*t,1-.61*t,()=>{
          panel([-21,-32,11,-27,25,-8,13,19,-14,31,-28,14]);
          fill([-19,-28,11,-25,23,-8,-13,-13],rim+'60');
          laser([9,-23,18,-8,13,5],2.4);
          if(i%2===0)lance(-6,-24,42,11,.72);
        });
      }
      lance(184,-107,76,14,.55);
    });
    const dorsal=sprite(-33,-385,273,261,()=>{
      if(k===1) {
        panel([7,-211,56,-286,124,-331,216,-351,172,-298,190,-274,169,-206,130,-161],graphite);
        for(let i=4;i>=0;i--)local(70+i*7,-260+i*14,-.6+i*.225,1-i*.027,1,()=>{
          panel([0,5,52,-18,146,-8,81,11,41,28,0,21],i%2?steel:coat);
          fill([7,6,48,-11,126,-7,48,12],low);
          laser([12,6,48,-7,116,-7],4);
          stroke([49,15,110,1],rim,1.2);
        });
        panel([6,-226,58,-303,133,-340,220,-354,131,-323,75,-283,35,-218],steel);
        laser([49,-274,78,-303,143,-331],3);
      } else {
        for(let i=5;i>=0;i--) {
          const a=.18+i*.23;
          lance(7+96*Math.sin(a),-166-84*Math.cos(a),(k===0?107:89)-i*6+(i%2?-13:0),19-i*.9,a+.12,
            k===2&&i%2===0?gold:crystal);
        }
      }
    });
    const trunk=sprite(-110,-300,265,238,()=>{
      panel([-65,-245,7,-276,67,-252,101,-203,128,-140,99,-89,23,-84,-53,-116,-80,-178],graphite,5);
      for(let i=0;i<4;i++)local(94+i*7,-203+i*23,.17,1,1,()=>{
        panel([-51,-32,0,-25,32,19,-10,5,-46,4]);
        laser([0,-16,17,7],2.6);
      });
      for(let i=0;i<5;i++)local(-66+i*9,-197+i*19,-.3,1,1,()=>{
        panel([-9,-18,52,-20,86,2,48,12,-4,5],i%2?graphite:steel);
        fill([-5,-9,42,-15,48,-6,0,0],black);
        laser([1,-6,31,-10],2.5);
      });
      panel([-77,-221,-33,-271,29,-264,62,-232,61,-189,29,-144,-57,-167,-85,-195]);
      fill([-69,-215,17,-233,41,-202,-42,-182],low);
      panel([-84,-195,-47,-206,-17,-171,-51,-146,-72,-157],steel);
      laser([-76,-190,-56,-195,-43,-179,-54,-162],5);
      panel([-12,-171,59,-241,109,-183,93,-131,64,-99,3,-114],graphite);
      for(let i=0;i<3;i++) {
        const h=-202+i*16;
        panel([44,h+22,79,h,94,h+8,58,h+28],coat,1.8);
        laser([62,h+17,81,h+5],2);
      }
    });
    function leg(near) {
      return sprite(-151,-196,309,200,()=>{
        local(near?60:-38,near?0:-8,0,near?1:.91,near?1:.86,()=>{
          const shell=near?coat:graphite;
          panel([-34,-109,5,-115,53,-79,28,-33,21,-12,-33,-17,-22,-58,-48,-85],graphite);
          panel([-33,-94,-4,-113,53,-82,31,-60,13,-60],steel);
          laser([-13,-94,20,-78],2.7);
          rotor(28,-63,19,false);
          panel([-7,-72,21,-57,48,-74,34,-27,4,-17,-26,-30],shell);
          panel([-14,-63,9,-51,0,-25,-27,-26],steel);
          laser([34,-54,24,-33,12,-29]);
          panel([-70,-8,-49,-31,-7,-40,31,-26,41,-7,27,-2,-61,-2],graphite);
          for(let i=0;i<3;i++) local(-47+i*22,-6,.02,1,1,()=>{
            panel([-14,-14,5,-22,16,-13,13,2,-12,3],shell);
            panel([-8,-14,-20,-11,-30,5,-6,2,0,-2],claw,1.6);
          });
          rotor(14,-137,32,true);
          panel([-70,-105,-49,-146,-6,-173,39,-157,57,-128,41,-99,15,-88,-43,-80],shell,4);
          fill([-25,-150,17,-158,47,-130,-2,-136,-44,-93],rim+'4f');
          panel([-28,-131,3,-151,37,-147,43,-118,4,-98,-23,-100],graphite);
          rotor(10,-126,23);
          panel([-74,-100,-49,-128,-25,-123,-15,-98,-32,-73,-60,-75],shell);
          panel([-68,-101,-53,-118,-43,-94,-54,-78],steel,1.5);
          laser([-40,-118,-27,-99,-35,-84],2.8);
          if(k===2)lance(40,-133,55,12,1.1,gold);
        });
      });
    }
    const rear=leg(false), front=leg(true);
    const arm=sprite(-202,-277,299,226,()=>{
      panel([-30,-202,24,-205,21,-158,-23,-115,-99,-119,-112,-141,-64,-163],graphite);
      panel([-21,-197,34,-187,5,-149,-25,-139,-46,-160],steel);
      rotor(-29,-153,23);
      for(let i=0;i<3;i++)local(-96+i*12,-136+i*11,-i*.19,1,1,()=>{
        const l=k===0?79:k===1?57:68;
        panel([12,-6,-19,-10,-39,5,-33,21,-9,24,13,13],graphite);
        panel([-26,3,-l*.78,5,-l,16,-l-6,46,-l*.78,27,-22,18],claw);
        fill([-l-5,43,-l*.77,15,-23,11,-22,17,-l*.78,27],base);
        laser([-l+2,21,-l*.76,12,-35,10],k===0?4:2);
      });
      panel([-124,-134,-103,-155,-44,-168,-34,-133,-57,-105,-101,-101],coat,4);
      panel([-113,-136,-98,-149,-54,-160,-76,-141],steel);
      fill([-104,-128,-56,-146,-65,-118,-86,-112],low);
      for(let i=0;i<3;i++)laser([-93+11*i,-123-4*i,-88+10*i,-113-4*i],2.4);
      if(k!==1)lance(-61,-152,k===0?44:61,12,.51,k===0?crystal:gold);
      panel([-30,-237,24,-256,61,-240,78,-208,50,-180,12,-161,-35,-183,-46,-209],coat,4);
      panel([-31,-229,16,-244,54,-232,55,-200,16,-173,-24,-188,-39,-211],graphite);
      panel([11,-244,53,-236,68,-217,47,-202,35,-225],k===2?gold:steel);
      rotor(6,-208,33,true);
      for(let i=0;i<3;i++) {
        stroke([43+i*4,-224,46+i*4,-216],black,1.9);
        stroke([44+i*4,-224,47+i*4,-216],rim,.8);
      }
      stroke([17,-179,28,-181,47,-200],rim,1.4);
      laser([46,-188,61,-199],3);
      if(k===2)lance(49,-229,58,16,.81,gold);
    });
    const farArm=sprite(-202,-277,299,226,()=>{
      ctx.drawImage(arm.surface,-202,-277,299,226);
      ctx.globalCompositeOperation='source-atop';
      ctx.fillStyle='#02072485';ctx.fillRect(-202,-277,299,226);
    });
    const jaw=sprite(-194,-263,185,97,()=>{
      panel([-166,-209,-126,-212,-77,-238,-39,-217,-97,-190,-153,-191],graphite);
      panel([-158,-205,-120,-205,-66,-227,-99,-196,-146,-194],coat);
      laser([-146,-199,-110,-200,-85,-211],2);
      for(let i=0;i<5;i++)local(-154+i*13,-207-i*i*.65,.03,1,1,()=>{
        panel([0,0,-3,-13,9,-1],claw,1.2);
      });
    });
    const skull=sprite(-206,-387,313,209,()=>{
      panel([-167,-232,-126,-259,-77,-272,-30,-234,-72,-206,-152,-204],graphite);
      fill([-164,-230,-85,-246,-58,-226,-121,-207,-163,-209],black);
      rotor(-127,-222,18,true);
      panel([-163,-230,-118,-232,-79,-221,-123,-215,-163,-213],graphite);
      laser([-166,-222,-114,-224],4);
      local(-161,-221,0,.41,1,()=>rotor(0,0,17));
      if(k===2) {
        lance(-105,-262,77,13,-.63,gold);
        lance(-67,-277,82,15,-.14,gold);
        lance(-31,-259,97,17,.64,gold);
      } else if(k===0) {
        lance(-78,-270,68,14,.4,crystal);
        lance(-36,-264,86,15,.97,steel);
      } else {
        lance(-71,-273,99,13,1.13,steel);
        lance(-47,-262,113,16,1.41,crystal);
      }
      panel([-176,-231,-164,-255,-125,-262,-90,-291,-41,-290,9,-268,-12,-226,-62,-204,-111,-232],coat,4);
      panel([-130,-238,-117,-263,-82,-275,-37,-266,-47,-247,-98,-232],graphite);
      fill([-124,-253,-52,-266,-68,-243,-114,-237],black);
      panel([-132,-261,-90,-295,-30,-290,-3,-307,-35,-272,-93,-253],coat);
      fill([-118,-266,-86,-291,-46,-285,-83,-278],rim+'bb');
      panel([-119,-260,-90,-275,-54,-273,-102,-251],k===2?gold:steel);
      laser([-110,-248,-97,-245,-60,-259],5,eye,'#fff');
      fill([-110,-248,-96,-241,-70,-253,-96,-246],'#fff');
      panel([-80,-238,-48,-265,-4,-280,39,-286,9,-256,-26,-238,16,-239,-26,-209,-54,-198,-91,-208],coat);
      panel([-77,-235,-40,-256,2,-265,-23,-242,-46,-236,-43,-221,-78,-209],graphite);
      rotor(-54,-232,16,true);
      laser([-32,-246,-7,-257],2.5);
      stroke([-117,-264,-105,-268,-78,-285,-55,-284],low,2);
      stroke([-105,-266,-78,-283,-66,-283],rim,.8);
      stroke([-37,-224,-12,-233,-3,-234],low,1.6);
      for(let i=0;i<3;i++)stroke([-30+i*9,-219-i*4,-23+i*9,-229-i*4],black,3.5);
      for(let i=0;i<6;i++)local(-165+12*i,-231+(i>3?3:0),0,1,1,()=>{
        panel([-4,-3,2,i===0||i===4?22:11,9,-5],claw,1.5);
      });
      panel([-181,-235,-170,-255,-129,-263,-106,-239,-81,-231,-106,-220,-130,-229,-169,-226],coat);
      panel([-181,-235,-171,-255,-146,-260,-153,-243,-133,-232,-171,-229],steel);
      fill([-167,-248,-153,-252,-160,-240,-172,-238],black);
      laser([-143,-243,-128,-244,-113,-232],2);
      if(k===2)lance(-148,-251,45,9,-.6,gold);
    });
    return {tail,dorsal,furnace,trunk,front,rear,arm,farArm,jaw,skull,lit,hot};
  }
  window.drawMonster = function(c,pose={}) {
    const {time:t=0,kind:k=0,wind:w=0,hit:h=0,sad:s=0,fire:f=0,rage:r=0}=pose;
    const m=cache[k]||(cache[k]=forge(k));
    if(k!==2)return m(c,pose);
    const beat=Math.sin(t*3.2+k), jerk=r*Math.sin(t*29)*.8,dy=beat*2.6+jerk+12*s,dx=5*h+4*w;
    m.tail(c,82,-78,Math.sin(t*2.8)*.14+.14*s-.08*w);
    m.dorsal(c,48,-214,.03*beat-.13*w+.13*s,dx,dy);
    m.rear(c);
    m.farArm(c,12,-202,.25+.04*beat-.19*f-.15*w,-47,19+dy,.78,.78);
    m.trunk(c,22,-122,.017*beat+.04*w,dx,dy*.6);
    m.front(c);
    m.arm(c,9,-204,.08*Math.sin(t*3.2+.6)-.30*s-.19*w+.11*f,dx,dy);
    m.furnace(c,0,0,t*(.76+r*.84),6+dx,-208+dy);
    c.save();c.translate(dx+f*4,dy-2*w);c.translate(-85,-245);
    c.rotate(.02*beat+.027*w+.05*h-.22*s);c.translate(85,245);
    m.jaw(c,-65,-218,-.065-.035*beat-.16*w-.24*f-.09*h);
    m.skull(c);
    const power=Math.min(1,w+.85*f);
    function glow(x,y,radius,color,strength) {
      if(strength<.01)return;
      const g=c.createRadialGradient(x,y,0,x,y,radius);
      g.addColorStop(0,'#fff');g.addColorStop(.18,color);g.addColorStop(1,color+'00');
      const opacity=c.globalAlpha;c.globalAlpha*=strength;c.fillStyle=g;
      c.fillRect(x-radius,y-radius,radius*2,radius*2);c.globalAlpha=opacity;
    }
    c.globalCompositeOperation='lighter';
    glow(-97,-246,24,'#ff3010',.14+.24*r);
    glow(-163,-219,12+30*power,m.lit,.22+power*.72);
    glow(-163,-219,4+10*power,m.hot,power);
    c.restore();
    c.save();c.globalCompositeOperation='lighter';
    glow(6+dx,-208+dy,31,m.lit,.23+.07*beat+.25*w+.16*r);
    glow(70,-126,22,m.lit,.12+.06*beat+.14*r);
    c.restore();
    const angle=.02*beat+.027*w+.05*h-.22*s;
    const socket=(u,v)=>({x:dx+4*f-85+Math.cos(angle)*u-Math.sin(angle)*v,
                          y:dy-2*w-245+Math.sin(angle)*u+Math.cos(angle)*v});
    return {muzzle:socket(-78,26),eye:socket(-12,-1),aux:[]};
  };
})();
