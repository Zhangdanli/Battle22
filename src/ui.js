'use strict';
const $=id=>document.getElementById(id);
const paths={
  focus:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 10v4m-2-2h4',
  settings:'M9.6 2h4.8l.6 2.6 2.1 1.2 2.5-.7 2.3 4.1-1.9 1.9v2l1.9 1.9-2.3 4-2.6-.7-2 1.1-.6 2.6H9.6L9 19.4l-2-1.1-2.6.7-2.3-4L4 13.1v-2L2.1 9.2l2.3-4.1 2.5.7 2.1-1.2z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
  music:'M9 17V5l12-2v12M9 9l12-2M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
  cup:'M6 3h12v5q0 7-6 7T6 8zM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 15v5m-5 1h10',
  star:'M12 2l3 6 7 1-5 5 1.2 7-6.2-3.2L5.8 21 7 14 2 9l7-1Z',
  sides:'M2 12h20M7 7l-5 5 5 5m10-10 5 5-5 5',
  turn:'M21 10a9 9 0 1 0-.7 6M21 4v6h-6',
  drop:'M5 4l7 6 7-6M5 11l7 6 7-6M4 21h16',
  down:'M12 3v17M5 14l7 7 7-7',
  arrowLeft:'M21 12H4M11 5l-7 7 7 7',arrowRight:'M3 12h17M13 5l7 7-7 7',
  spin:'M6 7C-1 9 0 16 10 17h4m-4-4 4 4-4 4M18 17C25 15 24 8 14 7h-4m4 4-4-4 4-4',
  sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
  full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  close:'M5 5l14 14M5 19 19 5',
  back:'M21 12H3m8-8-8 8 8 8',
  left:'M15 5 8 12l7 7',right:'M9 5l7 7-7 7',
  camera:'M3 6h13v12H3z M16 10l6-4v12l-6-4',
  map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  signal:'M4 19v-3h2v3zm7 0v-8h2v8zm7 0V5h2v14z',
  book:'M3 4l9 2 9-2v15l-9 2-9-2zM12 6v15m-6-12 3 .7m-3 4 3 .7',
  start:'M5 3l15 9L5 21z',pause:'M6 5h3v14H6zM15 5h3v14h-3z'
};
function icon(name){
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(['pause','start'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"><path d="'+paths[name]+'"/></svg>'
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
let which='home', match,paused=false,guide=false,camera=false,opening=false,camEpoch=0,muted=false;
let musicOn=true,toastTask,gestureTask,time=0,last=performance.now(),dirty=true;
const hold=new Set(),fistHold=new Set(),arrows=new Set();
function resetInput(){hold.clear();fistHold.clear();arrows.clear()}
function aim(){
  const up=arrows.has('ArrowUp'),down=arrows.has('ArrowDown');
  const side=arrows.has('ArrowRight')?1:arrows.has('ArrowLeft')?-1:0;
  return {side,direction:side&&(up||down)?'diagonal':up?'upper':down?'down':side?'hook':undefined}
}
function resize(){
  const r=Math.min(innerWidth/1440,innerHeight/810);
  $('stage').style.setProperty('--scale',r);
  // Let the controls use the extra space on landscape tablets up to 4:3.
  viewHeight=which==='fight'&&innerWidth>innerHeight?clamp(innerHeight/r,810,1080):810;
  $('stage').style.setProperty('--fight-height',viewHeight+'px');
  const dpi=clamp(r*devicePixelRatio,1,window.tutuTablet?1:1.5);
  screenCanvas.width=Math.round(1440*dpi);screenCanvas.height=Math.round(viewHeight*dpi);
  c.setTransform(screenCanvas.width/1440,0,0,screenCanvas.height/viewHeight,0,0);
  dirty=true;
}
window.addEventListener('resize',resize);resize();
function toast(msg,delay=2600){
  clearTimeout(toastTask);$('toast').textContent=msg;$('toast').hidden=false;
  toastTask=setTimeout(()=>$('toast').hidden=true,delay)
}
let freeMirror=false,centerAt=0,trackingInfo='正对镜头，双肩入镜',actor=-1;
function setMirrorOnly(on){
  freeMirror=on;
  $('mirrorOnly').hidden=!Follow.enabled;
  $('mirrorOnly').textContent=on?'恢复试招':'只跟随';
  $('mirrorOnly').setAttribute('aria-pressed',on);
  $('movesDemo').hidden=on;
  $('mirrorTip').hidden=!on;
  if(on){rehearsal=null;$('gesture').textContent=''}
}
$('mirrorOnly').onclick=()=>setMirrorOnly(!freeMirror);
function refreshFollow(){
  for(const id of ['Select','Pause']){
    const btn=$('sync'+id);
    btn.textContent=Follow.enabled?'跟随已开 · F':'跟随已关 · F';
    btn.setAttribute('aria-pressed',Follow.enabled);
    $('center'+id).disabled=!Follow.enabled;
  }
}
function toggleFollow(){
  Follow.enabled=!Follow.enabled;centerAt=0;setMirrorOnly(false);
  if(match){match.follow=null;if(match.attack)match.attack.lockShift=null}
  refreshFollow();toast(Follow.enabled?'机甲跟随已开启':'已关闭跟随，仍可体感出招',1600)
}
function resetCenter(){
  centerAt=performance.now()+3000;
}
function updateTracking(now,dt,running){
  if(!camera)return;
  let msg=trackingInfo;
  if(centerAt){
    const left=Math.ceil((centerAt-now)/1000);
    if(left>0)msg='站直，保持居中 '+left;
    else{
      centerAt=0;
      const ok=Follow.calibrate(now);if(ok)Motion.center?.();
      if(match?.attack)match.attack.lockShift=null;
      toast(ok?'站位已校准':'未看到双肩，请退后一点再试',1600)
    }
  }
  $('track').classList.toggle('syncing',!!centerAt);
  if($('track').textContent!==msg)$('track').textContent=msg;
  for(const id of ['centerSelect','centerPause']){
    const caption=centerAt?'请站好 '+Math.ceil((centerAt-now)/1000):'校准站位';
    if($(id).textContent!==caption)$(id).textContent=caption
  }
  const data=Follow.tick(now,dt);
  if(match&&running){match.follow=data;match.guardHeld=Follow.guarding(now)}
}
$('syncSelect').onclick=$('syncPause').onclick=toggleFollow;
$('centerSelect').onclick=$('centerPause').onclick=resetCenter;
refreshFollow();
const lessons=Object.keys(actions);
let training='shield',lessonAt=0;
const trainer=$('trainer').getContext('2d'),example=$('example').getContext('2d');
function teach(k){
  training=k;lessonAt=performance.now();
  const [step,tip]=Coach.info[k],name=actions[k][0];
  for(const row of $('moves').children)row.setAttribute('aria-pressed',row.dataset.move===k);
  $('lesson').style.setProperty('--tone',actions[k][4]);
  $('lessonTitle').textContent=name+'  /  '+actions[k][1];
  $('lessonStep').textContent=step;$('lessonTip').textContent=tip;
  $('task').textContent=name+' · '+step;$('taskTip').textContent=tip;
  $('practice').textContent=camera?'跟着做，等待识别…':Coach.info[k][2];
}
function cycleLesson(offset){
  teach(lessons[(lessons.indexOf(training)+offset+lessons.length)%lessons.length])
}
$('prevMove').onclick=()=>cycleLesson(-1);$('nextMove').onclick=()=>cycleLesson(1);
function display(){
  for(const k of ['home','select','fight','result'])$(k).hidden=which!==k;
  $('poster').hidden=which!=='home';$('arena').hidden=which==='home';
  $('tools').hidden=which==='fight'||which==='result';
  $('settings').hidden=which!=='home'||guide;
  $('tools').classList.toggle('inLobby',which==='home');
  $('camera').hidden=which!=='select';$('help').hidden=which==='home';
  $('stage').classList.toggle('playing',which==='fight');
  $('stage').classList.toggle('tracking',camera);
  $('stopCam').hidden=guide||(!paused&&!(which==='result'&&camera));
  $('stopCam').lastChild.textContent=camera?'关闭体感':opening?'取消连接':'开启体感';
  $('break').hidden=!paused||guide;$('book').hidden=!guide;
  $('sensor').hidden=!camera||which==='result';$('sensor').inert=guide||paused;
  document.querySelector('.versus').hidden=camera;
  for(const el of document.querySelectorAll('#tools, #home, #select, #fight'))el.inert=guide||paused;
  $('camera').classList.toggle('active',camera);
  $('camera').querySelector('span').textContent=camera?'关闭体感':opening?'取消连接':'开启体感';
  $('audio').textContent=muted?'开启全部声音':'全部静音';
  $('bgm').textContent='音乐 · '+(musicOn?'开':'关');
  $('voices').textContent='语音 · '+(Radio.enabled?'开':'关');
  $('voices').setAttribute('aria-pressed',Radio.enabled);
  $('bgm').setAttribute('aria-pressed',musicOn);
  $('gesture').textContent='';
  $('sound').innerHTML=icon(muted?'mute':'sound');$('sound').setAttribute('aria-label',muted?'打开声音':'静音');
  dirty=true;
}
// Rehearse the actual move in an isolated match. No formation, input queue,
// HP, cooldowns or score from here can leak into the next real fight.
const signatureMoves=['spike','storm','burst','fang','tide','eclipse'];
let trial=null;
function endTrial(){
  if(!trial)return;
  trial=null;Radio.stop();$('stage').classList.remove('trial');
  $('trialBar').hidden=true;dirty=true
}
function startTrial(hero){
  if(which!=='select'||camera||opening||trial||guide)return;
  const b=trial=new Match(false);
  b.t=10;b.next=99;b.demo=true;b.en=b.hero.cost;
  rehearsal=null;arrival=-100;
  if(hero)b.use('super');
  else{b.seq=b.enemy.moves.indexOf(signatureMoves[pick.foe]);b.warn()}
  $('stage').classList.add('trial');$('trialBar').hidden=false;
  $('trialName').textContent=hero?b.hero.name+'  /  '+b.hero.ult:b.enemy.name+'  /  '+b.attack.title;
  $('trialName').style.color=hero?b.hero.color:b.enemy.color;
  Radio.sample(hero)
}
$('previewHero').onclick=()=>startTrial(true);
$('previewFoe').onclick=()=>startTrial(false);
$('trialExit').onclick=endTrial;
function go(name){
  endTrial();
  const wasPlaying=which==='fight';
  Radio.stop();which=name;paused=guide=false;resetInput();$('toast').hidden=true;
  if(wasPlaying!==(name==='fight'))resize();
  if(name!=='fight')SFX.music('off');
  if(name==='select'||name==='home'){match=null;rehearsal=null}
  if(name==='home')stopCamera();
  if(name==='select'){Orbit.reset();actor=-1;syncPick();Radio.select(true)}
  display()
}
function selectButton(id,name,fn){
  const el=document.createElement('button');el.textContent=name;
  el.onclick=fn;$(id).appendChild(el);return el
}
const arenaURL=file=>window.inlineArenas?.[file]||'assets/'+file+'.png';
const maps=arenas.map(([name,file],i)=>{
  const b=selectButton('maps',name,()=>{pick.map=i;syncPick()});
  b.style.backgroundImage='url("'+arenaURL(file)+'")';return b
});
const levels=modes.map(({name},i)=>selectButton('modes',name,()=>{pick.diff=i;syncPick()}));
function carousel(id,prop,items){
  const el=$(id),dots=el.querySelector('.dots');
  const hero=prop==='mech';
  function choose(i){Orbit.reset(hero);pick[prop]=i;syncPick();Radio.select(hero)}
  function cycle(n){choose((pick[prop]+n+items.length)%items.length)}
  el.querySelector('[data-prev]').onclick=()=>cycle(-1);
  el.querySelector('[data-next]').onclick=el.querySelector('[data-cycle]').onclick=()=>cycle(1);
  items.forEach(({name},i)=>{
    const btn=document.createElement('button');btn.setAttribute('aria-label',name);
    const img=document.createElement('img');img.alt='';img.src=Radio.portrait((hero?'h':'b')+i);
    btn.append(img);btn.title=name;btn.style.setProperty('--tint',items[i].color);
    btn.onclick=()=>choose(i);dots.appendChild(btn)
  });
  return ()=>{
    const selected=items[pick[prop]];
    el.style.setProperty('--accent',selected.color);
    const title=el.querySelector('.title');
    title.textContent=selected.name;
    title.dataset.special=hero?'必杀 · '+selected.ult:'绝技 · '+attacks[signatureMoves[pick.foe]][0];
    if(hero){
      const button=$('super');
      button.title=selected.ult+' · '+['三段炮击','双刃穿袭','四重落雷','击飞并修复装甲','羽刃俯冲','牵引虹吸'][pick.mech];
      button.setAttribute('aria-label','必杀 '+button.title+' I');
      button.style.setProperty('--signature',selected.color);
      button.querySelector('i').innerHTML=finishMarks[pick.mech]
    }
    el.querySelector('small').textContent=selected.spec;
    Array.from(dots.children).forEach((b,i)=>b.setAttribute('aria-pressed',pick[prop]===i))
  }
}
const showMech=carousel('mechPick','mech',mechs),showFoe=carousel('foePick','foe',bosses);
function syncPick(){
  showMech();showFoe();Radio.sync();
  if(actor!==pick.mech){
    actor=pick.mech;arrival=time;rehearsal=null;
  }
  maps.forEach((b,i)=>b.setAttribute('aria-pressed',i===pick.map));
  levels.forEach((b,i)=>b.setAttribute('aria-pressed',i===pick.diff));
  $('modeInfo').textContent=modes[pick.diff].tip;
  const id=arenas[pick.map][1];
  if($('arena').dataset.zone!==id){
    $('arena').dataset.zone=id;
    $('arena').src=arenaURL(id);
  }
  try{localStorage.setItem('tutu-setup-v1',JSON.stringify(pick))}catch{}
}
try{
  const saved=JSON.parse(localStorage.getItem('tutu-setup-v1'));
  for(const [prop,set] of Object.entries({mech:mechs,foe:bosses,map:arenas,diff:modes})){
    const i=saved?.[prop];if(Number.isInteger(i)&&i>=0&&i<set.length)pick[prop]=i;
  }
}catch{}
let firstPerson=false;
try{firstPerson=localStorage.getItem('tutu-cockpit')==='1'}catch{}
function syncView(available=true){
  for(const button of [$('viewSelect'),$('viewFight')]){
    button.hidden=!available;
    button.setAttribute('aria-pressed',String(firstPerson));
  }
}
function changeView(){
  if(!Rigs.active){toast('第一人称需要 WebGL 2 支持');return}
  firstPerson=!firstPerson;
  try{localStorage.setItem('tutu-cockpit',firstPerson?'1':'0')}catch{}
  dirty=true;syncView();
  if(which==='select')toast(firstPerson?'出击后进入第一人称 · 自动锁定巨兽':'出击后使用侧视视角');
}
$('viewSelect').onclick=$('viewFight').onclick=changeView;
syncView();
const buttons={},bindings={};
for(const [k,[name,key,pose,detail,tone]] of Object.entries(actions)){
  const b=selectButton('actions','',()=>{});
  b.className='skill';b.id=k;b.style.setProperty('--tone',tone);
  b.setAttribute('aria-label',name+' '+key);
  b.innerHTML='<div class="dial"><div class="cool"></div><div class="core"><i>'+icons[k]+'</i></div><em></em><s></s><kbd>'+key+'</kbd><code></code></div><span>'+name+'</span>';
  b.onpointerdown=e=>{
    if(e.button!==0)return;
    e.preventDefault();b.setPointerCapture(e.pointerId);
    act(k,e.pointerId)
  };
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{hold.delete(e.pointerId);fistHold.delete(e.pointerId)};
  b.onclick=e=>{if(!e.detail)act(k)};
  buttons[k]={b,cd:b.querySelector('code'),cool:b.querySelector('.cool')};
  bindings['Key'+key]=k;
  const row=document.createElement('button');
  row.dataset.move=k;row.style.setProperty('--tone',tone);row.onclick=()=>teach(k);
  row.innerHTML='<i style="color:'+tone+'">'+icons[k]+'</i><strong>'+name+'</strong><kbd>'+key+'</kbd><b>'+pose+'</b><span>'+detail+'</span>';
  $('moves').append(row)
}
teach(training);
function act(k,pointer){
  if(which!=='fight'||paused||guide||match.done)return;
  if(k==='dash')match.dir=-1;
  if(k==='shoot'&&pointer!==undefined){hold.add(pointer);fistHold.clear()}
  if(k==='punch'&&pointer!==undefined){fistHold.add(pointer);hold.clear()}
  match.use(k,aim())
}
function switchDistance(){
  if(which!=='fight'||paused||guide||match.done||match.t<0)return;
  resetInput();SFX.play('dash');match.setRange(!match.close);
}
$('range').onclick=switchDistance;
function refreshActions(){
  if($('fight').classList.contains('close')!==match.close){
    $('fight').classList.toggle('close',match.close);
    $('stance').textContent=match.close?'近战':'远程';
    $('change').textContent=match.close?'远程':'近战'
  }
  for(const [k,{b,cd,cool}] of Object.entries(buttons)){
    const remain=(match.cd[k]||0)-Math.max(match.t,0);
    const ready=k==='super'&&match.energy>=1;
    const amount=k==='super'?(1-match.energy):remain>0?remain/(match.cd[k]-match.start[k]):0;
    const text=k==='super'?(ready?'就绪':Math.floor(match.energy*100)+'%'):k==='punch'?'∞':k!=='shoot'&&remain>.05?remain.toFixed(1):'';
    if(cd.textContent!==text)cd.textContent=text;
    const arc=(360*(1-clamp(amount))).toFixed(1)+'deg';
    if(cool.style.getPropertyValue('--fill')!==arc)cool.style.setProperty('--fill',arc);
    b.classList.toggle('cold',amount>0&&!['super','shoot'].includes(k));
    b.classList.toggle('lit',ready||(match.attack?.answer===k&&!match.attack.fired&&match.attack.end-match.t<.7));
    b.classList.toggle('fired',match.age(k)<.14);
  }
}
function music(){SFX.music(match.rage?'boss':'battle')}
function launch(){
  if(opening){toast('体感正在连接，可点击「取消连接」改用按键');return}
  setMirrorOnly(false);centerAt=0;match=new Match(camera);arrival=time;go('fight');refreshActions();
  SFX.play('start');music();Radio.start(match)
}
function pause(on){
  if(which!=='fight'||match.done)return;
  if(!on&&opening){toast('体感正在连接，请稍候或取消连接');return}
  paused=on;resetInput();display();
  if(on){Radio.stop();SFX.music('off')}else music()
}
function results(){
  go('result');
  const r=$('result'),b=match;
  const rank=b.hp===b.maxHP?'S+':b.hp>b.maxHP*.65?'S':b.hp>b.maxHP*.3?'A':'B';
  r.querySelector('.rank').textContent=b.win?rank:'';
  r.querySelector('h1').textContent=b.win?'决胜战胜利':'机甲离线';
  const hint=b.attack?actions[b.attack.answer]:null;
  const summary=b.win?b.hero.name+' 击败了 '+b.enemy.name+'　/　'+b.mode.name:
    hint?'应对「'+b.attack.title+'」可用 '+hint[0]+' · '+(b.camera?hint[2]:hint[1]):'保持连击，能量满后使用必杀';
  r.querySelector('p').textContent=summary;
  $('stats').innerHTML=[['作战时间',matchClock(b.end)],['破甲比分',b.breaks.join(' ∶ ')],['最高连击',b.best],['成功防御',b.defenses],['必杀次数',b.ults]].map(([caption,val])=>'<div><strong>'+val+'</strong>'+caption+'</div>').join('');
  showFinish(b.win);SFX.play(b.win?'victory':'defeat');
}
function stopCamera(){
  ++camEpoch;camera=opening=false;Motion.stop();Follow.reset();centerAt=0;setMirrorOnly(false);
  if(match){match.camera=false;match.follow=null;match.guardHeld=false;match.speed=match.mode.speed;match.burstUntil=-1}
  display()
}
async function toggleCamera(){
  if(camera||opening){stopCamera();return}
  const token=++camEpoch;opening=true;display();
  $('track').textContent=trackingInfo='正对镜头，双肩入镜';
  toast('摄像头画面仅在本机识别，不录制、不上传。');
  const fail=msg=>{
    if(camEpoch!==token)return;
    if(which==='fight')pause(true);
    stopCamera();toast(msg+' 也可继续使用按键和触屏。',4200)
  };
  try{
    await Motion.play({canvas:$('preview'),onLevel(ok,info){trackingInfo=info},
      onPose(f,guard){if(camEpoch===token)Follow.read(f,guard,performance.now())},
      onAction(k,meta={}){
        if(!camera||which==='result')return;
        if(guide){
          $('practice').textContent=k===training?'命中！已识别'+actions[k][0]:'识别为'+actions[k][0]+' · 再试一次';
          return;
        }
        if(paused||centerAt||freeMirror&&which==='select')return;
        const label=meta.side<0?'左':meta.side>0?'右':'';
        const backing=which==='fight'&&match?.close&&k==='charge';
        let move=k,extra='';
        if(which==='select'){
          tryMove(time,k,meta.side,meta.direction);SFX.play(k);
          if(training===k)extra='成功'
        }else if(which==='fight'){
          if(match.t<0||match.done)return;
          move=match.gesture(k,meta);
          if(k==='super'&&move==='shoot')extra='能量不足';
          if(k==='charge'&&match.energy>=1)extra='能量已满';
          if(!move){
            move=k;
            extra=extra||(match.buffer===k?'待发':match.cd[k]>match.t?'冷却中':'稍后再试');
          }
        }
        const prefix=label?(k==='dash'?label+'移 ':label+'手 '):'';
        $('gesture').textContent=backing?(move==='charge'?'退回远程 · 蓄能':'切回远程'):prefix+(move==='punch'?punches[meta.direction]||'拳击':actions[move][0])+(extra?' · '+extra:'');
        clearTimeout(gestureTask);
        gestureTask=setTimeout(()=>$('gesture').textContent='',1350)

      },onError:fail});
    if(camEpoch!==token)return;
    camera=true;opening=false;
    if(which==='fight'&&match){
      match.camera=true;match.speed=match.mode.speed*.84;
      if(match.attack)match.attack.lockShift=null;
    }
    display();teach(training);$('toast').hidden=true
  }catch(e){fail(e.message)}
}
function toggleGuide(on){
  if(on)Radio.stop();guide=on;display();
  if(on){setMirrorOnly(false);teach(training);$('close').focus({preventScroll:true})}
}
function toggleSound(){
  muted=!muted;if(muted)Radio.silence();
  SFX.enable(!muted);display();Arcade.soundChanged();
  if(!muted&&!Arcade.external())SFX.play('ready')
}
$('back').onclick=Arcade.home;
$('launch').onclick=launch;$('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);
$('help').onclick=$('learn').onclick=()=>toggleGuide(true);
$('close').onclick=()=>toggleGuide(false);
$('voices').onclick=()=>{Radio.enabled=!Radio.enabled;display()};
Orbit.bind();
$('bgm').onclick=()=>{musicOn=!musicOn;SFX.bgm(musicOn);display();Arcade.soundChanged()};
$('audio').onclick=$('sound').onclick=toggleSound;$('camera').onclick=toggleCamera;$('stopCam').onclick=toggleCamera;
$('retreat').onclick=$('reselect').onclick=()=>go('select');
$('again').onclick=$('retry').onclick=launch;
$('next').onclick=()=>{pick.foe=(pick.foe+1)%bosses.length;syncPick();launch()};
$('full').onclick=async()=>{
  try{
    if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else {const el=document.documentElement;await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)}
  }catch{toast('当前浏览器不支持全屏，可横屏游玩。')}
};
document.addEventListener('click',e=>{
  if(!Arcade.external()&&e.target.closest('button:not(.skill)')){SFX.unlock();SFX.play('tap')}
},true);
// Some Android WebViews supply the character but leave KeyboardEvent.code empty.
function mechCode({code,key}){
  if(code&&code!=='Unidentified')return code;
  if(/^[a-z]$/i.test(key))return 'Key'+key.toUpperCase();
  return key===' '?'Space':key||'';
}
function mechKeyDown(e){
  if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
  const code=mechCode(e);
  if(trial){
    if(['Escape','KeyP','Enter','Space'].includes(code)){e.preventDefault();endTrial()}
    return
  }
  if(code==='Escape'||code==='KeyP'){
    if(guide)toggleGuide(false);
    else if(which==='fight')pause(!paused);
    else if(which==='select')Arcade.home();
    else if(which==='result')go('select');
    return
  }
  if(guide){
    const k=bindings[code];
    if(k)teach(k);
    if(code==='ArrowLeft'||code==='ArrowUp')cycleLesson(-1);
    if(code==='ArrowRight'||code==='ArrowDown')cycleLesson(1);
    return
  }
  if(camera&&which!=='result'&&code==='KeyF'){toggleFollow();return}
  if(camera&&which!=='result'&&code==='KeyC'&&Follow.enabled){resetCenter();return}
  if(code==='KeyV'&&!paused&&(which==='fight'||which==='select')){
    e.preventDefault();changeView();return
  }
  if(code==='KeyX'){switchDistance();return}
  if(code.startsWith('Arrow')){arrows.add(code);return}
  const k=bindings[code];
  if(which==='select'&&!guide&&!camera&&k==='super'){e.preventDefault();startTrial(true);return}
  if(which==='select'&&!guide&&k){
    setMirrorOnly(false);
    e.preventDefault();tryMove(time,k,-1);SFX.play(k);return;
  }
  if(which==='fight'&&!paused&&k){e.preventDefault();act(k,'keyboard');return}
  if(code==='Enter'&&document.activeElement.tagName!=='BUTTON'&&!guide){
    SFX.unlock();
    if(which==='home')Arcade.start();else if(which==='select')launch();else if(which==='result')launch();else if(paused)pause(false)
  }
}
function mechKeyUp(e){
  const code=mechCode(e);
  if(code==='KeyJ')hold.delete('keyboard');
  if(code==='KeyK')fistHold.delete('keyboard');
  arrows.delete(code)
}
function hide(){endTrial();Radio.stop();resetInput();if(which==='fight')pause(true)}
function frame(now,dt){
  const running=!paused&&!guide&&which!=='result';
  updateTracking(now,dt,running);
  if(running){
    time+=dt;
    if(trial){
      trial.next=99;
      for(let d=dt;d>0;d-=1/60)trial.step(Math.min(1/60,d),false);
      if(trial.t>=13.35)endTrial()
    }else if(which==='select')Orbit.step(dt);
    if(which==='fight'){
      if(fistHold.size&&match.t>=match.holdStrike)match.use('punch',aim());
      const wasEnraged=match.rage;
      for(let d=dt;d>0;d-=1/60)match.step(Math.min(1/60,d),hold.size>0);
      if(match.rage!==wasEnraged&&!match.done)music();
      Radio.tick(match);refreshActions();
      if(match.done&&match.wrap>.81)results()
    }
  }
  if(running||dirty){render(trial?'trial':which,trial||match,time);dirty=false}
  if(guide||camera&&!freeMirror&&which==='select'){
    const ctx=guide?example:trainer,{width:w,height:h}=ctx.canvas;
    ctx.clearRect(0,0,w,h);Coach.draw(ctx,training,Math.max(0,now-lessonAt)/1000,0,0,w,h)
  }
}
Arcade.register({
  id:'mecha',title:'机甲大作战',subtitle:'体感格斗 · 挑战巨兽',
  root:$('mainView'),helpTitle:'招式图鉴',help:()=>toggleGuide(true),
  cover(el){el.style.backgroundImage='url("'+$('poster').src+'")'},
  enter(){go('select')},frame,keyDown:mechKeyDown,keyUp:mechKeyUp,blur:hide,
  background(){hide();if(camera||opening)stopCamera()}
});
