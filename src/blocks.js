(()=>{
  'use strict';
  const root=$('blocks'),audio=BlockAudio,art=BlockArt,motion=new BlockMotion();
  const sheet=$('blockSheet'),notice=$('blockNotice'),preview=$('blockPreview');
  const controls=[...root.querySelectorAll('[data-op]')];
  const hints=[...root.querySelectorAll('[data-gesture]')];
  const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'rotate',ArrowDown:'soft',Space:'drop',
    KeyA:'left',KeyD:'right',KeyW:'rotate',KeyS:'soft'};
  const sensitivity=$('blockSensitivity'),levels=[...sensitivity.querySelectorAll('button')];
  const gainKey='tutu-block-sensitivity';
  function sensitivityLevel(level){
    motion.sensitivity=level;
    for(const b of levels)b.setAttribute('aria-pressed',+b.dataset.gain===level);
  }
  let gain=1;
  try{gain=Number(localStorage.getItem(gainKey))}catch{}
  sensitivityLevel(levels.some(b=>+b.dataset.gain===gain)?gain:1);
  for(const b of levels)b.onclick=()=>{
    sensitivityLevel(+b.dataset.gain);
    try{localStorage.setItem(gainKey,b.dataset.gain)}catch{}
    b.blur();
  };
  const bestKey='tutu-star-best-v1';
  const held=new Map(),flashes=new Map();
  let state='ready',game,example,best=0,oldBest=0,seconds=0,count=0,noticeTime=0;
  let connected=false,opening=false,epoch=0,lastPose=0,lastHands=0,repeat=0;
  let action='',markAction='',actionTime=0,prior='ready',musicEnabled=true;
  try{best=Math.max(0,parseInt(localStorage.getItem(bestKey),10)||0)}catch{}
  root.style.backgroundImage='url("'+arenaURL('meadow')+'")';
  art.logo();
  const text=(el,s)=>{if(el.textContent!==String(s))el.textContent=s};
  const showHint=s=>text($('blockHint'),s);
  const buttons=$('sheetButtons');
  const playMusic=()=>audio.music(state==='playing'&&musicEnabled);
  const active=()=>state==='playing';
  const inRound=()=>game&&!game.over;
  function scores(){
    const score=game?.score||0;
    text($('blockScore'),score);text($('blockBest'),Math.max(best,score));
    text($('blockLevel'),game?.level||1);text($('blockLines'),game?.lines||0);
    const charge=game?.charge||0;
    const meter=$('blockCharge');
    if(meter.dataset.value!==String(charge)){
      meter.dataset.value=charge;
      meter.setAttribute('aria-label',charge+' / 4');
      meter.innerHTML='<b class="on"></b>'.repeat(charge)+'<b></b>'.repeat(4-charge);
    }
  }
  function saveBest(){
    if(game?.score>best){
      best=game.score;
      try{localStorage.setItem(bestKey,String(best))}catch{}
    }
  }
  function clearInput(){
    held.clear();flashes.clear();motion.release();repeat=actionTime=0;
    for(const btn of controls)btn.classList.remove('pressing');
  }
  function cameraUI(){
    sensitivity.hidden=!connected;
    root.classList.toggle('withCamera',connected);
    preview.hidden=!connected;$('blockTrainer').hidden=connected;
    text($('blockCamera'),opening?'取消连接':connected?'关闭体感':'开启体感');
    text($('coachTitle'),connected?'体感镜像':'体感示范');
    $('blockCenter').hidden=!(connected&&active());
    $('blockGauge').hidden=!(connected&&active());
    $('blockMeter').hidden=true;
    $('blockCamera').disabled=['help','exit'].includes(state);
  }
  function page(next,title,description,options=[]){
    state=next;
    clearInput();playMusic();cameraUI();
    notice.hidden=true;noticeTime=0;
    $('blockPause').hidden=!active();
    $('blockHelp').hidden=!['ready','playing','paused'].includes(next);
    for(const b of controls)b.disabled=!active();
    sheet.hidden=active();sheet.dataset.state=next;
    if(active()){
      document.activeElement?.blur();
      return;
    }
    text($('sheetTitle'),title);text($('sheetDetail'),description);
    buttons.replaceChildren();
    for(const [label,handler,symbol] of options){
      const b=document.createElement('button');
      b.textContent=label;b.onclick=handler;
      if(symbol){const i=document.createElement('i');i.innerHTML=icon(symbol);b.prepend(i)}
      buttons.append(b);
    }
  }
  function ready(){
    saveBest();game=null;art.reset();example=new BlockEngine();
    scores();art.previews(example.next);
    page('ready','星能挑战','拼满一行就能消除，试试连消！',[
      ['体感开始',connect,'camera'],['键盘 / 触屏开始',()=>begin(false),'start']
    ]);
  }
  function help(){
    prior=active()?'paused':state;
    page('help','玩法说明','拼满横行得分，堆到顶部就结束。每消 4 行，星能会再清空底行。\n\n左手向左伸，右手向右伸。收手就停，也能轻轻侧倾移动。举一只手到肩高旋转，放下再举可再转。双手在胸前合拢，方块直接落下。\n\n← → 移动　↑ 旋转　↓ 加速\n空格直落　P 暂停　C 校准',[
      ['知道了',()=>prior==='ready'?ready():pause()]
    ]);
  }
  function begin(withCamera){
    if(!withCamera)disconnect();
    $('toast').hidden=true;
    saveBest();oldBest=best;game=example||new BlockEngine();example=null;art.reset();scores();art.previews(game.next);
    if(withCamera)calibrate();else play();
  }
  function play(){
    page('playing');audio.play('start');
  }
  function pause(msg='准备好了就继续'){
    if(!inRound())return;
    if(opening)disconnect();
    saveBest();
    page('paused','已暂停',msg,[
      ['继续游戏',resume,'start'],['重新开始',()=>begin(connected),'turn'],['返回首页',leavePrompt,'back']
    ]);
  }
  function resume(){
    if(connected)calibrate();else play();
  }
  function leavePrompt(){
    if(!inRound()){Arcade.home();return}
    if(opening)disconnect();
    page('exit','返回首页？','将结束本局，保留最高分。',[
      ['继续游戏',resume,'start'],['结束并返回首页',Arcade.home,'back']
    ]);
  }
  function finish(){
    saveBest();disconnect();audio.play('over');
    page('over',game.score>oldBest?'新纪录！':'本局结束',
      '得分 '+game.score+'　消行 '+game.lines+'　等级 '+game.level,[
        ['再来一局',()=>begin(false),'turn'],['体感再玩',connect,'camera'],['返回首页',Arcade.home,'back']
      ]);
  }
  function disconnect(){
    ++epoch;
    if(connected||opening)Motion.stop();
    connected=opening=false;motion.reset();cameraUI();
  }
  function useKeys(){
    disconnect();
    if(inRound())play();else begin(false);
  }
  function calibrate(){
    if(!connected)return;
    motion.reset();lastPose=lastHands=-Infinity;
    page('align','面向镜头','双肩入镜，站稳半秒',[['改用键盘 / 触屏',useKeys]]);
  }
  function countdown(){
    count=2;
    page('count','2','双手分开，放松双肩');
    audio.play('ready');
  }
  async function connect(){
    if(opening||connected)return;
    if(game?.over){game=null;example=new BlockEngine();art.previews(example.next);scores()}
    $('toast').hidden=true;opening=true;
    const token=++epoch;
    page('opening','连接摄像头','画面仅在本机识别，不录制、不上传。',[['改用键盘 / 触屏',useKeys]]);
    const fail=message=>{
      if(token!==epoch)return;
      disconnect();
      if(inRound())pause('体感已关闭，可使用键盘或触屏。');
      else ready();
      toast(message,4300);
    };
    try{
      await Motion.play({canvas:preview,onPose(f){
        if(token!==epoch||!connected)return;
        lastPose=performance.now();
        if(f.arms.length)lastHands=lastPose;
        if(!['align','count','playing'].includes(state))return;
        const actions=motion.read(f);
        if(state==='align'&&motion.ready){countdown();return}
        if(active())for(const op of actions)perform(op);
      },onError:fail});
      if(token!==epoch)return;
      opening=false;connected=true;
      if(!game)begin(true);else calibrate();
    }catch(e){fail(e.message)}
  }
  function cameraButton(){
    if(opening){
      disconnect();
      if(inRound())pause();else ready();
    }else if(connected){
      disconnect();
      if(['align','count'].includes(state))pause('体感已关闭，可使用键盘或触屏。');
    }else connect();
  }
  function meter(value){
    $('blockMeter').hidden=!value;
    if(value)$('blockMeter').style.setProperty('--p',(value*100)+'%');
  }
  function coach(now){
    let mark;
    if(!connected){
      mark=drawBlockCoach($('blockTrainer'),seconds,reduced);
      showHint({move:'往哪边伸手，就往哪边移',rotate:'举到肩高，放下再举',drop:'双手一合，直接落下'}[mark]);
    }else{
      const missing=now-lastPose>440,wrists=now-lastHands>440;
      if((state==='count'||active())&&now-lastPose>950){
        pause('双肩离开画面，请站好后继续。');
      }
      if(state==='align'){
        const hint=missing?'请让双肩入镜':'保持居中，正在校准';
        showHint(hint);meter(missing?0:motion.progress);
        if(missing&&motion.ready)motion.reset();
      }else if(active()){
        $('blockGauge').firstElementChild.style.left=(50+motion.shift*49)+'%';
        const msg=missing?'请让双肩入镜':actionTime>0?action:motion.closed?'分开双手':motion.turnLocked?'放下再举可再转':
          motion.direction?'收手或回正即停':wrists?'抬手入镜或侧倾':'伸手试试';
        showHint(msg);
        mark=actionTime>0?markAction:motion.closed?'drop':motion.turnLocked?'rotate':motion.direction?'move':null;
      }else showHint(state==='count'?'准备开始':'体感已暂停');
    }
    for(const row of hints)row.classList.toggle('highlight',row.dataset.gesture===mark);
  }
  function handleEvents(hard=false){
    for(const event of game.events.splice(0)){
      if(event.type==='over'){finish();return}
      art.effect(event);
      if(event.type==='lock'){
        if(!hard)audio.play('lock');
        motion.nextPiece();
        art.previews(game.next);
      }else if(event.type==='clear'){
        const {bonus,combo,rows,points}=event;
        audio.play(bonus?'bonus':'clear');
        notice.textContent=(bonus?'星能清底':combo>1?combo+' 连消':'消除 '+rows.length+' 行')+'　+'+points;
        notice.hidden=false;noticeTime=.95;
        for(const a of notice.getAnimations())a.currentTime=0;
      }
    }
    saveBest();scores();
  }
  function perform(op){
    if(!active())return;
    let ok;
    if(op==='left'||op==='right'){
      ok=game.move(op==='left'?-1:1);
      if(ok)audio.play('move');
    }else if(op==='rotate'){
      ok=game.rotate();
      if(ok)audio.play('rotate');
    }else if(op==='drop'){
      const p=game.piece;
      art.effect({type:'drop',x:p.x,cells:p.cells,color:p.color,start:p.y,end:game.ghostY});
      ok=game.drop();audio.play('drop');handleEvents(true);
    }else if(op==='soft'){
      game.tick(.065,true);handleEvents();ok=true;
    }
    if(!active())return;
    action=ok?({left:'左移',right:'右移',rotate:'已旋转',drop:'直落',soft:'加速'})[op]:op==='rotate'?'保持原形':'到边啦';
    markAction=['left','right'].includes(op)?'move':op;
    actionTime=.55;flashes.set(op,seconds+.2);
  }
  function press(id,op){
    if(!active()||held.has(id))return;
    audio.unlock();
    if(op==='left'||op==='right'||op==='soft')held.set(id,op);
    if(op==='left'||op==='right')repeat=.27;
    perform(op);
  }
  function keyDown(e){
    const key=e.code;
    if(e.repeat){if(keys[key])e.preventDefault();return}
    if(key==='KeyP'||key==='Escape'){
      e.preventDefault();
      if(active()||state==='count')pause();
      else if(state==='paused'||state==='exit')resume();
      else if(state==='help')buttons.firstElementChild.click();
      else if(state==='opening')cameraButton();
      else if(state==='align')pause();
      else if(key==='Escape')Arcade.home();
      return;
    }
    if(key==='KeyC'&&connected&&active()){calibrate();return}
    if(!active()){
      if(key==='Enter'&&document.activeElement?.tagName!=='BUTTON'){
        e.preventDefault();audio.unlock();
        if(state==='ready'||state==='over')begin(false);else buttons.firstElementChild?.click();
      }
      return;
    }
    if(keys[key]){
      if(key==='Space'&&e.target.matches?.('button:focus-visible'))return;
      e.preventDefault();press(key,keys[key]);
    }
  }
  function frame(now,dt){
    seconds+=dt;actionTime-=dt;
    coach(now);
    if(state==='count'){
      const before=Math.ceil(count);
      count-=dt;
      if(count<=0)play();
      else if(Math.ceil(count)!==before){text($('sheetTitle'),Math.ceil(count));audio.play('ready')}
    }else if(active()){
      const inputs=[...held.values()];
      const dir=inputs.filter(v=>v==='left'||v==='right').at(-1);
      if(dir&&(repeat-=dt)<=0){perform(dir);repeat=.087}
      game.tick(dt,inputs.includes('soft'));
      if(game.events.length)handleEvents();else if(inputs.includes('soft'))scores();
      for(const b of controls){
        const op=b.dataset.op;
        b.classList.toggle('pressing',inputs.includes(op)||flashes.get(op)>seconds);
      }
    }
    if(noticeTime>0&&(noticeTime-=dt)<=0)notice.hidden=true;
    art.board(game,seconds,dt,example?.piece);
  }
  root.addEventListener('click',()=>audio.unlock(),true);
  for(const b of controls){
    b.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,b.dataset.op);
    };
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>held.delete(e.pointerId);
    b.onclick=e=>{if(!e.detail)perform(b.dataset.op)};
  }
  $('blockCamera').onclick=cameraButton;
  $('blockCenter').onclick=calibrate;
  $('blockPause').onclick=()=>pause();
  $('blockBack').onclick=leavePrompt;
  $('blockHelp').onclick=help;
  $('blockSound').onclick=toggleSound;
  $('blockFull').onclick=$('full').onclick;
  function blur(){
    if(active()||state==='count')pause();
    clearInput();
  }
  Arcade.register({
    id:'blocks',title:'俄罗斯方块',subtitle:'星能挑战 · 拼块消行',root,cover:art.cover,poster:arenaURL('sprout'),helpTitle:'玩法说明',
    enter(withHelp){seconds=0;ready();if(withHelp)help()},
    leave(){saveBest();clearInput();disconnect();audio.music(false);audio.enable(false);game=null},
    frame,keyDown,keyUp:e=>held.delete(e.code),blur,
    background(){
      blur();disconnect();
      if(state==='align'||state==='opening')inRound()?pause():ready();
    },
    audio(on,music){
      audio.enable(on);musicEnabled=music;playMusic();
      $('blockSound').innerHTML=icon(on?'sound':'mute');
      $('blockSound').setAttribute('aria-label',on?'静音':'打开声音');
    }
  });
})();
