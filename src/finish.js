// Original twin-engine medal. Solid metal, glazes and typography are cached separately.
(() => {
  'use strict';
  const tau=Math.PI*2, clamp=n=>Math.min(1,Math.max(0,n)), ease=n=>1-(1-clamp(n))**4;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,surface;
  const cache=[];
  function gradient(c,x,y,u,v,stops) {
    const g=c.createLinearGradient(x,y,u,v);
    stops.forEach((col,i)=>Array.isArray(col)?g.addColorStop(...col):g.addColorStop(i/(stops.length-1),col));
    return g;
  }
  function trace(c,points) {
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  }
  function beam(c,x,y,w,h,color,a=1) {
    c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=a;
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(.31,color+'72');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function layer(w,h,x,y,fn) {
    const el=document.createElement('canvas'),c=el.getContext('2d');
    el.width=w*1.5;el.height=h*1.5;c.scale(1.5,1.5);c.translate(x,y);
    c.lineJoin='round';fn(c);return target=>target.drawImage(el,-x,-y,w,h);
  }
  function make(win) {
    const sun=win?'#ffac27':'#ff2348',halo=win?'#ffd591':'#ff7694',
      shine=win?'#fff5bb':'#cdefff',edge=win?'#b5681b':'#7893b6',
      base=win?'#58240b':'#15162b',pale=win?'#ffde7b':'#adc6e4',dark='#050a18';
    const metal=win?['#fffde9','#ffeba4','#eb9b36','#7e3314','#ffb52a','#fff6c2','#965013']:
      ['#fdffff','#a0c4e1','#4a617e','#1b2236','#628db4','#dceffd','#374969'];
    const armour=['#6484a9','#1a3454','#0a162d','#040915','#203253','#091021'];
    const gem=win?['#fdd265','#dc6b10','#843411','#431008']:['#ff8892','#e71947','#700a32','#2d031c'];
    const ink=(c,P,color,n=1)=>{trace(c,P);c.strokeStyle=color;c.lineWidth=n;c.stroke()};
    function poly(c,P,fill,stroke,width=1) {
      trace(c,P);c.closePath();c.fillStyle=fill;c.fill();
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
    }
    // Half a wing, mirrored at runtime. The losing insignia has a snapped trailing edge.
    const wing=layer(600,440,0,239,c=>{
      const grad=(y,v,stops,d=0)=>gradient(c,260,y,260+d,v,stops);
      const blades=(i,L)=>{
        c.save();c.translate(115+i*2,60-i*31);c.rotate(-.02-i*.045);
        const end=win?-88:-51;
        const plate=[0,30,90,-39,L-115,-64,L,end,L-82,-5,L-154,18,30,80];
        poly(c,plate,grad(-58,67,metal,8),dark,4);
        poly(c,[11,33,92,-35,L-112,-60,L-5,end+3,L-139,-24,64,28],
          gradient(c,119,10,L-52,-56,win?['#cf7e17','#fffad2','#f0b244','#fffce4']:['#48648e','#bccfe3','#516380','#d0e8f9']));
        poly(c,[48,66,74,28,L-135,-25,L-5,end+3,L-84,-7,L-154,14],grad(-48,42,metal));
        poly(c,[48,65,105,21,L-146,-15,L-65,-43,L-105,-10,L-162,9],grad(-34,42,armour));
        ink(c,[78,39,L-159,-4,L-100,-28],edge,3);
        ink(c,[78,36,L-159,-7,L-100,-31],i%2?shine:sun,1.8);
        ink(c,[103,-34,L-115,-61,L-5,end+2],'#fffdeb',1.6);
        if(!win) {
          const a=L-(i%2?131:92);
          poly(c,[a,-64,a-21,-38,a-6,-31,a-46,14,a-18,-31,a-29,-38,a-11,-64],dark);
          ink(c,[a,-64,a-21,-38,a-6,-31,a-46,14],sun,2.5);
        }
        c.restore();
      };
      for(let i=0;i<4;i++)blades(i,256+i*61);
      poly(c,[102,-46,257,-78,362,-120,326,-73,263,-30,157,40],grad(-103,18,metal),base,2);
      poly(c,[121,-35,271,-80,347,-107,261,-49,154,24],grad(-84,-10,armour));
      ink(c,[193,-20,264,-60,315,-87],sun,4);
      for(let i=0;i<3;i++){
        c.save();c.translate(235+i*16,55-i*8);c.rotate(-.45);
        poly(c,[0,-8,11,-8,1,5,-10,5],shine);c.restore();
      }
    });
    const crest=layer(710,480,355,248,c=>{
      const mat=gradient(c,10,-115,-15,122,metal);
      for(const s of [-1,1]) {
        c.save();c.scale(s,1);
        poly(c,[-1,-107,76,-114,165,-146,129,-86,278,-69,244,26,282,29,198,90,122,113,-1,183],
          gradient(c,0,-158,22,178,metal),base,4);
        poly(c,[0,-100,76,-105,149,-133,115,-82,266,-64,226,24,258,35,183,84,113,106,0,172],
          gradient(c,40,-156,0,175,armour),shine,1.8);
        poly(c,[0,-86,87,-95,261,-61,209,-23,229,36,152,97,0,164],
          gradient(c,0,-90,0,170,['#102044','#03071b','#132748','#061024']));
        poly(c,[0,174,93,114,186,83,149,119,86,135],mat,base,2);
        poly(c,[0,171,82,132,137,119,72,142],shine);
        poly(c,[161,-65,282,-100,239,-52,185,-20],mat,base,2);
        poly(c,[222,-45,273,-95,249,-48,216,-20],shine);
        poly(c,[158,69,307,12,261,68,134,97],mat,base,2);
        poly(c,[142,78,293,24,246,57,169,83],dark);
        ink(c,[189,70,241,55,283,32],sun,3);
        ink(c,[1,153,74,119,159,94],sun,2);
        poly(c,[-1,-76,58,-107,109,-179,75,-165,48,-194,-1,-232],mat,base,3);
        poly(c,[0,-88,51,-112,91,-159,50,-142,0,-167],dark);
        poly(c,[-1,-213,63,-172,46,-123,0,-91],gradient(c,38,-207,6,-98,metal),shine,2);
        c.restore();
      }
      poly(c,[0,-205,54,-169,38,-129,0,-103,-38,-129,-54,-169],gradient(c,0,-208,0,-95,gem),dark,4);
      poly(c,[0,-204,51,-169,0,-181,-49,-168],shine+'85');
      poly(c,[0,-106,37,-130,52,-168,29,-151],sun);
      poly(c,[-51,-168,-37,-130,0,-106,-29,-151],sun+'ae');
      if(!win) {
        poly(c,[10,-209,-16,-156,2,-161,-14,-101,21,-170,1,-168],dark);
        ink(c,[10,-209,-16,-156,2,-161,-14,-101],'#fff2ec',2);
        ink(c,[0,-159,15,-142,35,-140],sun,2);
      }
      for(const s of [-1,1]) {
        c.save();c.scale(s,1);
        poly(c,[0,175,28,152,21,143,0,133],gradient(c,0,130,20,170,metal),shine,1);
        poly(c,[0,169,17,151,0,140],sun);
        c.restore();
      }
    });
    const title=layer(670,286,335,142,c=>{
      const label=win?'胜利':'战败';
      const enamel=gradient(c,0,-82,0,84,win?
        [[0,'#fff7bd'],[.22,'#fffef5'],[.45,'#ffe381'],[.49,'#ffca40'],[.5,'#e9810c'],[.68,'#ffb31e'],[.9,'#fff18a'],[1,'#ec9629']]:
        [[0,'#def8ff'],[.21,'#fff'],[.46,'#bdd9f7'],[.49,'#809ab9'],[.5,'#516789'],[.8,'#bbd7fb'],[1,'#fff']]);
      c.textAlign='center';c.textBaseline='middle';
      c.save();c.transform(1.08,0,-.17,1,0,-4);
      c.font='1000 159px "PingFang SC","Microsoft YaHei",sans-serif';
      const stroke=(n,col,y=0)=>{c.strokeStyle=col;c.lineWidth=n;c.strokeText(label,0,y)};
      stroke(22,'#050717',10);stroke(18,base,8);stroke(16,edge,8);
      stroke(16,base,6);stroke(14,shine);stroke(11,base);
      stroke(5,enamel);c.fillStyle=enamel;c.fillText(label,0,0);
      if(!win){
        for(const [x,y] of [[-128,-45],[103,-76],[-15,49]]) {
          c.save();c.translate(x,y);
          poly(c,[14,-8,-8,20,1,20,-18,56,9,16,-1,16],dark);
          ink(c,[14,-8,-8,20,1,20,-18,56],sun,1.7);
          c.restore();
        }
      }
      c.restore();
      const en=win?'VICTORY':'DEFEAT';
      c.font='italic 1000 30px Arial,sans-serif';
      const spacing=win?30:33;
      c.fillStyle=win?'#ffeca5':'#ff6476';
      [...en].forEach((ch,i)=>c.fillText(ch,(i-(en.length-1)*.5)*spacing,103));
    });
    return {wing,crest,title,sun,halo,shine};
  }

  function draw(c,win,t,still) {
    const {wing,crest,title,sun,halo,shine}=cache[+win]||(cache[+win]=make(win));
    const open=ease((t-.07)/.69),rise=ease((t-.01)/.49);
    const strike=clamp((t-.28)/.27),flash=Math.exp(-((t-.475)**2)*76);
    const breathe=still?0:Math.sin(t*2);
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,1440,810);
    c.save();c.translate(720,253);
    c.globalCompositeOperation='lighter';
    beam(c,0,0,730,343,win?'#2176e0':'#461126',.38);
    beam(c,0,-14,542,283,sun,.26+.04*breathe);
    c.save();
    c.globalAlpha=rise*.66;
    c.rotate(t*.024);
    for(let i=0;i<64;i++){
      c.rotate(tau/64);const L=272+Math.sin(22*i)*98;
      c.fillStyle=gradient(c,0,60,0,L,[sun+'0a',halo+(i%5?'12':'33'),sun+'00']);
      c.beginPath();c.moveTo(0,14);c.lineTo(-7,L);c.lineTo(i%5?11:36,L);c.fill();
    }
    for(let i=0;i<3;i++) {
      c.beginPath();c.arc(0,0,202+i*12,0,tau);
      c.lineWidth=i===1?5:1;c.strokeStyle=shine+(i?'3f':'76');c.setLineDash(i===1?[1,9]:[172,26,5,9]);c.stroke();
    }
    c.restore();
    for(let i=0;i<2;i++) {
      const a=clamp((t-.39-i*.085)/.64);
      if(a>0&&a<1) {
        c.beginPath();c.ellipse(0,0,80+754*ease(a),40+298*ease(a),0,0,tau);
        c.strokeStyle=halo;c.globalAlpha=(1-a)**2;c.lineWidth=5*(1-a);c.stroke();
      }
    }
    c.globalAlpha=1;
    for(let i=0;i<112;i++) {
      const a=i*2.39996, r=100+((i*71+t*(i%4+2)*9)%675);
      const x=r*Math.cos(a),y=r*.65*Math.sin(a),d=1+i%3;
      c.globalAlpha=clamp((675-r)/128)*(.46+.4*Math.sin(t*2+i))*rise;
      c.fillStyle=i%4?halo:shine;
      c.save();c.translate(x,y);c.rotate(a);
      c.fillRect(0,0,d*(i%7?1.6:4)+92*flash,d*.7);c.restore();
    }
    c.globalAlpha=1;
    beam(c,0,-15,722,4,sun,.65);
    c.globalCompositeOperation='source-over';
    for(const s of [-1,1]) {
      c.save();
      c.scale(s*(.14+.86*open),.55+.45*open);
      c.rotate(-.83*(1-open)+(win?.018:.29)+breathe*.007);
      c.globalAlpha=open;wing(c);c.restore();
    }
    c.save();c.globalAlpha=rise;
    const z=.25+.75*rise+.036*flash;c.scale(z,z);crest(c);c.restore();
    c.save();
    const sz=1+(1-strike)**3*1.4-.06*flash;
    c.globalAlpha=ease(strike);c.scale(sz,sz);title(c);c.restore();
    c.globalCompositeOperation='lighter';
    for(const s of [-1,1]) {
      const a=.62+.19*Math.sin(t*2+s);
      beam(c,s*222,55,176,3,sun,a*open);
      beam(c,s*222,55,28,16,sun,a*open);
      beam(c,s*222,55,7,7,shine,a*open);
      beam(c,s*43,-167,66,3,halo,.6*open);
      beam(c,s*43,-167,18,18,sun,.43*open);
    }
    for(const s of [-1,1]) {
      const x=win?389:418, y=win?-121:2;
      const pulse=.5+.5*Math.cos(t*3.1+s*1.5);
      const a=open*(.34+.55*pulse);
      c.save();c.scale(s,1);
      beam(c,x,y,78,2.6,shine,a);
      beam(c,x,y,1.7,35,shine,a);
      beam(c,x,y,34,34,halo,a*.67);
      beam(c,x,y,7,7,shine,a);
      beam(c,272,-9,212,9,sun,.18*open);
      beam(c,279,-14,127,84,sun,.12*a);
      c.restore();
    }
    const q=(t+1.35)%3.4;
    if(q<1.1&&!still) {
      const x=(q-.55)*432;
      beam(c,x,-65,107,2,shine,.87*Math.sin(q*piRatio));
      beam(c,x,-65,22,22,shine,.58*Math.sin(q*piRatio));
    }
    if(flash>.002&&!still){
      beam(c,0,0,690,173,halo,flash*.65);beam(c,0,0,870,24,shine,flash*.88);
    }
    c.restore();
  }
  const piRatio=Math.PI/1.1;
  window.showFinish=function showFinish(win) {
    const result=document.getElementById('result');
    cancelAnimationFrame(frame);
    if (!surface) {
      surface=document.createElement('canvas');surface.width=1440;surface.height=810;
      surface.className='finish-art';surface.setAttribute('aria-hidden','true');result.prepend(surface);
    }
    result.dataset.outcome=win?'win':'loss';
    result.querySelector('h1').textContent=win?'胜利':'战败';
    const c=surface.getContext('2d'),start=performance.now();
    let last=-Infinity;
    function tick(now) {
      if(result.hidden||!result.isConnected)return;
      const t=(now-start)/1000,still=reduced.matches;
      if(still||now-last>(t<1.1?12:32)) {
        draw(c,!!win,still?1.37:t,still);last=now;
      }
      if(!still)frame=requestAnimationFrame(tick);
    }
    tick(start);
  };
})();
