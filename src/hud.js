'use strict';
// Draw in screen space after the combat camera has been restored.
function hud(b,offsetY=0,pilot=false){
  const t=b.t,a=b.attack;
  const phaseColor=b.duel?'#ffe17c':'#b8ecff';
  const alarm=a&&!a.fired;
  const progress=alarm?clamp((t-a.start)/a.span):0;
  c.save();
  rect(0,0,1440,65,makeGradient(0,0,0,65,['#010919ef','#030e22d9','#06143500']));
  function side(left){
    const i=left?0:1,actor=left?b.hero:b.enemy;
    const hp=left?b.hp:b.boss,max=left?b.maxHP:b.maxBoss;
    const ratio=left?b.energy:progress;
    const color=left?'#49e5ff':'#ff8157',sub=left?'#ffd568':actor.color;
    const x=v=>left?v:1440-v;
    c.save();
    if(!left){c.translate(1440,0);c.scale(-1,1)}
    // Both gauges run from the portrait towards the clock.
    poly([16,5,610,5,610,30,582,61,17,61,10,54,10,12],
      makeGradient(10,0,610,0,['#06152cf5','#051128cc','#061326ed']),'#769bba73',1);
    poly([76,32,600,32,588,48,76,48],'#020718','#89aeca91',1);
    if(hp>0){
      const end=78+509*clamp(hp/max);
      poly([78,34,end+9,34,end,46,78,46],makeGradient(0,34,0,46,
        [left?'#c5faff':'#ffe2ba',color,left?'#0080d6':'#cf3414']));
    }
    for(let j=1;j<10;j++)line(86+51*j,33,77+51*j,47,'#03172c99',2);
    poly([76,51,586,51,581,57,76,57],'#223349');
    if(ratio>0)poly([76,51,81+500*ratio,51,76+500*ratio,57,76,57],sub);
    for(let j=0;j<3;j++)line((left?145:182)+6*j,10,(left?139:176)+6*j,24,color+'85',2);
    c.restore();

    // Reuse the decoded roster portrait and keep both characters facing inward.
    const icon=globalThis.document?.querySelector(left?'#mechPick [aria-pressed=true] img':'#foePick [aria-pressed=true] img');
    const px=x(42);
    c.save();
    poly([px-27,15,px-18,6,px+27,6,px+27,52,px+18,61,px-27,61],
      makeGradient(0,5,0,62,['#020d20',color+'55']),color,1.5);
    c.clip();
    if(icon?.complete&&icon.naturalWidth)c.drawImage(icon,px-28,5,56,56);
    c.restore();

    const score=b.duel?(b.surge[i]?'装甲 +'+b.surge[i]+'%':'决胜装甲'):'击破 '+b.breaks[i];
    label(actor.name,x(78),19,22,'#fff',left?'left':'right',true);
    label(score,x(left?215:234),19,18,left?'#8eeaff':'#ffbb96','center',true);
    label(left?'能量 '+Math.floor(100*ratio)+'%':b.rage?'狂暴':'蓄力',x(355),19,17,sub);
    label(hp+' / '+max,x(591),19,20,'#f5fbff',left?'right':'left',true);
  }
  side(true);side(false);
  // A single instrument bay shared by the pause button and timer.
  poly([614,5,826,5,826,30,849,57,839,63,601,63,591,57,614,30],
    makeGradient(0,5,0,64,['#0d2a4ad9','#031124ec','#061932d9']),'#75b5e198',1.4);
  line(685,12,685,55,'#74cfff61',1);
  const clock=matchClock(t);
  label(clock,750,23,clock.length>6?22:29,'#fff','center',true);
  label(phaseNames[b.phase]+(b.duel?'  ∞':'  '+(b.phase+1)+'/3'),750,49,17,phaseColor);
  line(683,62,816,62,phaseColor,2);

  if(alarm&&b.age('super')>1.2){
    const hot=a.end-t<.69,color=hot?'#ffe471':'#ffa16b',move=actions[a.answer];
    const y=b.camera?139:116,x=b.camera?491:527,w=1440-2*x;
    poly([x+11,69,x+w,69,x+w, y-11,x+w-11,y,x,y,x,80],
      makeGradient(x,0,x+w,0,[hot?'#422009e8':'#331622e8','#051124ee','#08152deb']),color,1.4);
    const call=hot?'现在':a.title;
    if(b.camera){
      // Keep the movement example visible alongside the response, including
      // the final reaction window. Use the same timing as the full lesson.
      Coach.draw(c,a.answer,.15+.83*clamp(progress*1.8),x+7,69,103,68);
      line(x+121,77,x+121,128,'#b9d6fd59',1);
      label(call+'  ›  '+move[0],776,87,21,color,'center',true);
      label(move[2],776,116,24,'#fff','center',true);
    }else{
      label(call,620,91,22,color,'center',true);
      label('›',699,89,31,color);
      label(move[0],766,91,25,'#fff','center',true);
      poly([820,76,860,76,855,105,815,105],color);
      label(move[1],837,91,23,'#192236','center',true);
    }
    const bx=x+12,bw=w-24;
    rect(bx,y-5,bw,4,'#63313d');
    rect(bx,y-5,bw*progress,4,color);
    if(hot)glow(bx+bw*progress,y-3,23,8,'#fffaa0');
  }else if(t>.66&&t-b.phaseAt<3&&b.age('super')>1.35){
    label(phaseRules[b.phase],720,93,24,phaseColor,'center',true,5)
  }
  if(b.streak>=2){
    const n=b.streak,power=n>=5;
    label(n+' 连击',104,94,Math.min(36,27+n),power?'#ffe54f':'#bfffff','center',true,5);
    rect(34,115,140*clamp((b.chain-t)/3),3,power?'#ffce20':'#68deff');
  }
  c.translate(0,offsetY);
  if(b.phase>0&&t-b.phaseAt<1.44){
    const rem=1-(t-b.phaseAt)/1.44;
    c.save();c.globalAlpha=clamp(rem*4);rect(444,284,552,105,makeGradient(444,0,996,0,['#00000000','#020a1ddd','#020a1ddd','#00000000']));
    label(b.duel?'不限时决胜':phaseNames[b.phase]+'阶段',720,334,54,phaseColor,'center',true,6);c.restore()
  }
  if(b.close&&b.age('punch')<.59){
    const x=pilot?720:clamp(720+(b.pos.x-720)*1.12,68,1372);
    label(punches[b.tech],x,594,25,'#ffd580','center',true,5)
  }
  if(t<.66){
    label(t<0?Math.ceil(-t):'开战',720,360,t<0?135:92,'#fff8db','center',true,10);
    label('先战 1 分钟，随后不限时决胜',720,463,24,'#c5f6ff','center',false,5)
  }
  c.restore();
}
