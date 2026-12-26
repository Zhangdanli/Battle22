'use strict';
// Use one audio element so a second selection can never talk over the first.
const Radio=(()=>{
  const speaker=new Audio();
  speaker.preload='none';speaker.volume=.78;
  let enabled=true,highlight,expiry,lastAt=-100,prevUlt=0,defenses=0,phase=0,nextDuel=false;
  const spoken=new Set();
  const portrait=id=>window.inlinePortraits?.[id]||'assets/portraits/'+id+'.png';
  const getId=hero=>hero?'h'+pick.mech:'b'+pick.foe;
  const getActor=hero=>hero?mechs[pick.mech]:bosses[pick.foe];
  const button=hero=>$(hero?'speakHero':'speakFoe');
  function unlight(){
    clearTimeout(expiry);highlight?.classList.remove('speaking');highlight=null
  }
  function silence(){speaker.pause();unlight()}
  function stop(){silence()}
  function play(hero,index,el){
    silence();
    const id=getId(hero),actor=getActor(hero);
    el.dataset.actor=id;el.dataset.index=index;
    el.style.setProperty('--tint',actor.color);
    el.textContent=lines[id][index];
    highlight=el;
    const expire=ms=>{clearTimeout(expiry);expiry=setTimeout(unlight,ms)};
    expire(3000);
    if(muted||!enabled||document.hidden)return;
    const key=id+'-'+index;
    speaker.src=window.inlineVoices?.[key]||'assets/voice/'+key+'.mp3';
    speaker.onplaying=()=>{if(highlight===el)expire(Math.max(2450,speaker.duration*1000+360))};
    speaker.play().catch(()=>{}); // Captions work without autoplay permission.
  }
  function sync(){
    for(const hero of [true,false]){
      const el=button(hero),id=getId(hero);
      if(el.dataset.actor!==id){el.dataset.actor=id;el.dataset.index=-1}
    }
  }
  function select(hero){play(hero,0,button(hero))}
  function sample(hero){play(hero,1,button(hero))}
  function preview(hero){
    const id=getId(hero),el=button(hero);
    play(hero,(Number(el.dataset.index)+1)%lines[id].length,el)
  }
  function position(sel,transform,head,eye,h,bx,by,scale){
    const el=highlight;
    if(!el||sel===(el.id==='radio'))return;
    const hero=el.dataset.actor.startsWith('h');
    const x=hero?head.x:clamp(eye.x,bx-144,bx+144);
    const y=hero?head.y-h.sc*[69,77,78,66,76,74][pick.mech]:
      Math.min(eye.y-74*scale,by-scale*[248,252,345,264,293,351][pick.foe]);
    const left=clamp(transform.a*x+transform.e,150,1290);
    const middle=Math.abs(left-720)<320;
    const warning=match?.attack&&!match.attack.fired;
    const title=hero&&match?.age('super')<1.06;
    const minY=sel?75:middle&&title?(warning?202:139):
      middle&&warning?(camera?158:135):left<310&&match?.streak>=2?132:82;
    const top=clamp(transform.d*y+transform.f,minY,sel?493:652);
    el.classList.add('speaking');
    el.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px) translate(-50%,-50%)'
  }
  function say(b,hero,i){
    lastAt=b.t;spoken.add(getId(hero)+i);play(hero,i,$('radio'))
  }
  function start(b){
    spoken.clear();phase=defenses=prevUlt=0;nextDuel=false;
    say(b,false,0)
  }
  function tick(b){
    if(b.done&&highlight)stop();
    if(b.done||b.t<0)return;
    const special=b.ults>prevUlt,block=b.defenses>defenses;
    prevUlt=b.ults;defenses=b.defenses;
    const fresh=(hero,i)=>!spoken.has(getId(hero)+i);
    const gap=b.t-lastAt;
    if(b.phase!==phase){
      phase=b.phase;
      if(b.duel){say(b,true,4);nextDuel=true;return}
      if(b.rage){say(b,false,3);return}
    }
    if(special&&(fresh(true,1)||gap>=8)){say(b,true,1);return}
    if(gap<4.2)return;
    if(nextDuel){nextDuel=false;say(b,false,4);return}
    if(gap<12||b.duel)return;
    if(b.rage&&fresh(true,3))say(b,true,3);
    else if(block&&fresh(true,2))say(b,true,2);
    else if(b.phase===1&&fresh(false,2))say(b,false,2);
    else if(b.attack&&!b.attack.fired&&fresh(false,1))say(b,false,1);
    else if(b.hits>0&&fresh(true,0))say(b,true,0);
  }
  return {sync,select,sample,preview,position,portrait,silence,stop,start,tick,get enabled(){return enabled},set enabled(value){enabled=value;if(!value)silence()}};
})();
