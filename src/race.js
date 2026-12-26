(() => {
  'use strict';
  const root=$('race'),audio=RaceAudio,art=RaceArt;
  const allLanes=[...root.querySelectorAll('.raceLane')].map((el,i)=>({
    tracker:new RaceMotion(),held:new Set(),up:false,lastSeen:0,
    align:$('raceAlign').querySelectorAll('span')[i],
    score:el.querySelector('strong'),distance:el.querySelector('small'),
    bar:el.querySelector('.raceBar b'),cue:el.querySelector('.raceCue'),
    pad:root.querySelectorAll('.racePad')[i]
  }));
  const buttons=$('raceButtons'),sheet=$('raceSheet'),results=$('raceResults');
  const keys={KeyW:[0,'jump'],KeyS:[0,'slide'],ArrowUp:[1,'jump'],ArrowDown:[1,'slide']};
  const names=['蓝兔','橘狐'];
  const obstacles={jump:['低栏','路障','箱堆'],slide:['高杆','滚筒','彩旗门']};
  const choices=[...$('raceSetup').querySelectorAll('button')];
  const prefKey='tutu-run-options-v1';
  let prefs;
  try{prefs=JSON.parse(localStorage.getItem(prefKey))}catch{}
  let players=prefs?.players===1?1:2;
  let distance=[400,800,1200].includes(prefs?.distance)?prefs.distance:800;
  const records={};
  for(const length of [400,800,1200]){
    const value=prefs?.records?.[length];
    if(Number.isFinite(value)&&value>0)records[length]=value;
  }
  let lanes=allLanes;
  const solo=()=>players===1;
  const modeName=()=>solo()?'单人':'双人';
  function save(){
    try{localStorage.setItem(prefKey,JSON.stringify({players,distance,records}))}catch{}
  }
  let state,game,elapsed,count,epoch=0,connected=false,musicOn=true;
  const live=()=>state==='playing'||state==='count';
  const midRace=()=>game&&!game.over;
  const setText=(el,s)=>{if(el.textContent!==String(s))el.textContent=s};
  const music=()=>audio.music(state==='playing'&&musicOn);
  const clock=t=>(Math.round(t*100)/100).toFixed(2);
  function clearInput(){
    lanes.forEach((lane,i)=>{
      lane.held.clear();lane.up=false;
      game?.crouch(i,false);
    });
  }
  function page(next,title='',message='',options=[]){
    clearInput();
    state=root.dataset.state=next;
    music();
    sheet.hidden=live();
    $('raceHUD').hidden=!live();
    $('racePause').hidden=!live();
    $('raceHelp').hidden=!['ready','playing','paused'].includes(next);
    $('raceFull').hidden=live();
    $('raceSound').hidden=live();
    $('raceCount').hidden=next!=='count';
    $('raceSetup').hidden=next!=='ready';
    $('raceLoot').hidden=$('raceGuide').hidden=next!=='ready'&&next!=='help';
    if(next==='align')$('raceAlign').before($('raceMirror'));
    else if($('raceMirror').parentElement===sheet)sheet.after($('raceMirror'));
    $('raceMirror').hidden=!connected||(!live()&&next!=='align');
    $('raceCenter').hidden=next!=='playing';
    $('raceAlign').hidden=next!=='align';
    results.hidden=next!=='over';
    setText($('raceTitle'),title);
    setText($('raceText'),message);
    buttons.replaceChildren();
    for(const [label,action,symbol] of options){
      const button=document.createElement('button');
      if(symbol)button.innerHTML=icon(symbol);
      button.append(label);button.onclick=action;buttons.append(button);
    }
    document.activeElement?.blur();
    if(live())hud();
  }
  function ready(){
    game=null;art.reset();
    root.dataset.players=players;
    lanes=allLanes.slice(0,players);
    for(const b of choices){
      const active=b.dataset.players?+b.dataset.players===players:+b.dataset.length===distance;
      b.setAttribute('aria-pressed',active);
    }
    const label=modeName()+'跑酷';
    $('raceTrack').setAttribute('aria-label',distance+' 米'+label+(solo()?'，蓝兔':'，左道蓝兔，右道橘狐'));
    $('raceClock').firstElementChild.textContent=distance+' 米';
    lanes[0].pad.setAttribute('aria-label',solo()?'蓝兔':'左道蓝兔');
    const keyLabels=lanes[0].pad.querySelectorAll('kbd');
    keyLabels[0].textContent=solo()?'W / ↑':'W';
    keyLabels[1].textContent=solo()?'S / ↓':'S';
    const goal=solo()?'挑战个人最快纪录':'先冲线获胜，同时冲线比积分';
    page('ready',label,distance/400*15+' 道障碍 · '+goal,[
      [modeName()+'体感开始',connect,'camera'],['键盘 / 触屏开始',startKeys,'start']
    ]);
  }
  for(const button of choices)button.onclick=()=>{
    if(state!=='ready')return;
    if(button.dataset.players)players=+button.dataset.players;
    else distance=+button.dataset.length;
    save();ready();button.focus({preventScroll:true});
  };
  function switchMode(){
    disconnect();ready();
  }
  function help(){
    const position=solo()?'一个人站在镜头中央，放下双手。':'两人左右并排站好，双臂放松。';
    const controls=solo()?'按 W 或 ↑ 跳，S 或 ↓ 蹲。':'蓝兔用 W 跳、S 蹲，橘狐用 ↑ 跳、↓ 蹲。';
    const rule=solo()?'单人按赛程保存最快用时。':'先冲线获胜，同时冲线比积分。';
    page('help',modeName()+'跑酷玩法',
      position+'角色自动向前跑。\n看到 ↑，举一只手过肩就能跳，放下后再举可再跳。\n看到 ↓，蹲下保持到穿过障碍，再站直。\n\n跑过道具就能拾取，跳得太高会错过。\n过障碍得 30 分，时机准得 50 分并加速，撞上会减速。\n'+rule+'\n'+controls+'按 P 暂停。',[
        ['知道了',()=>midRace()?pause():ready()]
      ]);
  }
  function countdown(){
    if(!midRace()){game=new RaceEngine(Math.random,players,distance);art.reset()}
    count=3;page('count');setText($('raceCount'),3);audio.play('ready');
  }
  function startKeys(){
    disconnect();$('toast').hidden=true;countdown();
  }
  function align(){
    for(const lane of lanes){
      lane.tracker.reset();lane.lastSeen=-Infinity;setText(lane.align,'等待入镜');
    }
    page('align',solo()?'站在镜头中央':'两人左右站好','面向镜头，双肩入镜，手放下站直',[
      ['改用键盘 / 触屏',startKeys],['切换模式',switchMode]
    ]);
  }
  function track(frames,t){
    if(!connected||(!live()&&state!=='align'))return;
    let allReady=true;
    const now=performance.now();
    lanes.forEach((lane,i)=>{
      if(game?.players[i].finish!=null){
        if(state==='align')setText(lane.align,'已冲线');
        return;
      }
      const status=lane.tracker.read(frames[i],t);
      if(frames[i])lane.lastSeen=now;
      if(state==='align'){
        const text=!status.present?'等待入镜':status.ready?'准备好啦':'站稳 '+Math.round(status.progress*100)+'%';
        setText(lane.align,text);
        allReady&&=status.ready&&status.present;
      }else if(state==='playing'){
        pressDown(i,'camera',status.down);
        if(!status.down&&status.up&&!lane.up)game.jump(i);
        lane.up=status.up;
      }
    });
    if(state==='align'&&allReady)countdown();
  }
  function disconnect(){
    epoch++;
    if(connected||state==='opening')Motion.stop();
    connected=false;$('raceMirror').hidden=true;
  }
  async function connect(){
    $('toast').hidden=true;
    if(game?.over)game=null;
    const token=++epoch;
    page('opening','正在连接摄像头','画面仅在本机识别，不录制、不上传。',[
      ['改用键盘 / 触屏',startKeys],['取消连接',cancel]
    ]);
    const fail=error=>{
      if(token!==epoch)return;
      disconnect();
      if(midRace())pause('体感已关闭，可重新连接或用按键继续。');
      else ready();
      toast(error,4200);
    };
    try{
      const read=(frames,t)=>{if(token===epoch)track(frames,t)};
      // Solo uses the entire image. Only paired play splits the mirror into halves.
      const input=solo()?{
        onPose:f=>read([f],f.time),
        onLevel:visible=>{if(!visible)read([null],performance.now())}
      }:{onPair:read};
      await Motion.play({canvas:$('racePreview'),...input,onError:fail});
      if(token!==epoch)return;
      connected=true;align();
    }catch(e){fail(e.message)}
  }
  function cancel(){
    disconnect();
    if(midRace())pause();else ready();
  }
  function resume(){if(connected)align();else countdown()}
  function pause(message='准备好后继续比赛'){
    page('paused','比赛暂停',message,[
      [connected?'校准后继续':'按键 / 触屏继续',resume,'start'],
      connected?['改用键盘 / 触屏',startKeys]:['开启'+modeName()+'体感',connect,'camera'],
      ['重新开始',()=>{game=null;resume()},'turn'],['切换模式',switchMode],['返回首页',Arcade.home,'back']
    ]);
  }
  function back(){
    if(!midRace()||['paused','exit'].includes(state)){Arcade.home();return}
    if(state==='opening')disconnect();
    page('exit','返回首页？','本局比赛将结束。',[
      ['继续比赛',resume,'start'],['结束并返回首页',Arcade.home,'back']
    ]);
  }
  function finish(){
    const camera=connected;
    disconnect();
    let title,detail;
    if(solo()){
      const runner=game.players[0],last=records[distance];
      const faster=!last||+clock(runner.finish)<+clock(last);
      if(faster){records[distance]=runner.finish;save()}
      title=faster&&last?'刷新个人纪录！':'挑战完成！';
      detail='个人最佳 '+clock(records[distance])+' 秒';
    }else{
      const who=game.winner;
      title=who<0?'平局！':names[who]+'获胜！';
      detail='用时相同比积分';
    }
    results.replaceChildren();
    game.players.forEach((p,i)=>{
      const row=document.createElement('div');row.className=i?'orange':'blue';
      row.innerHTML='<b>'+names[i]+'</b><span>'+clock(p.finish)+' 秒</span><small>通过 '+p.cleared+'/'+distance/400*15+'</small><small>元宝 '+p.ingots+'</small><b>'+p.score+' 分</b>';
      results.append(row);
    });
    const retry=[camera?'键盘 / 触屏再跑':'再跑一局',startKeys,'turn'],motion=[modeName()+'体感再跑',connect,'camera'];
    page('over',title,distance+' 米完赛　·　'+detail,[
      ...(camera?[motion,retry]:[retry,motion]),['切换模式',switchMode],['返回首页',Arcade.home,'back']
    ]);
    audio.play('win');
  }
  function pressDown(i,id,held){
    const lane=lanes[i];
    if(!lane)return;
    if(held)lane.held.add(id);else lane.held.delete(id);
    if(state==='playing')game.crouch(i,lane.held.size>0);
  }
  function press(i,move,id){
    if(state!=='playing'||!lanes[i])return;
    audio.unlock();
    if(move==='jump')game.jump(i);else pressDown(i,id,true);
  }
  // Some Android keyboards only provide key, with an empty physical code.
  function keyCode(e){
    if(e.code&&e.code!=='Unidentified')return e.code;
    return /^[wspc]$/i.test(e.key)?'Key'+e.key.toUpperCase():e.key;
  }
  function keyDown(e){
    const code=keyCode(e);
    if(e.repeat){if(keys[code])e.preventDefault();return}
    if(code==='Escape'||code==='KeyP'){
      e.preventDefault();
      if(live())pause();
      else if(state==='paused'||state==='exit')resume();
      else if(state==='help')buttons.firstElementChild.click();
      else if(state==='align'||state==='opening')cancel();
      else if(code==='Escape')Arcade.home();
    }else if(code==='KeyC'&&connected&&live())align();
    else if(keys[code]&&live()){
      e.preventDefault();press(solo()?0:keys[code][0],keys[code][1],code);
    }else if(code==='Enter'&&document.activeElement.tagName!=='BUTTON'){
      e.preventDefault();audio.unlock();
      if(state==='ready'||state==='over')startKeys();
      else if(state==='help'||state==='paused'||state==='exit')buttons.firstElementChild.click();
    }
  }
  function keyUp(e){
    const code=keyCode(e),action=keys[code];
    if(action)pressDown(solo()?0:action[0],code,false);
  }
  function cue(p,lane){
    if(p.finish!==null)return ['finish',clock(p.finish)+' 秒'];
    if(p.slow>.3)return ['hit','碰撞减速'];
    const next=game.upcoming(p);
    if(next&&next.eta<2.05){
      const jump=next.kind==='jump';
      if(jump&&!p.jump&&lane.up)return ['soon','放下手，再举手'];
      if(jump&&p.held)return ['soon',connected?'站直举手':'松开下蹲键'];
      if(next.eta>game.actionWindow)return ['soon','前方'+obstacles[next.kind][next.variant]];
      if(jump&&p.jump)return ['jump','跨栏！'];
      if(!jump&&p.duck&&!p.jump)return ['slide','保持下蹲'];
      return jump?['jump','↑ 举手跳！']:['slide','↓ 下蹲！'];
    }
    if(p.boost)return ['boost','精准加速！'];
    if(!next)return ['end','冲刺！'];
    return ['',''];
  }
  function hud(){
    setText($('raceClock').lastElementChild,clock(game.time));
    lanes.forEach((lane,i)=>{
      const p=game.players[i];
      setText(lane.score,p.score);
      setText(lane.distance,Math.floor(p.distance)+' 米');
      lane.bar.style.width=(100*p.distance/game.length)+'%';
      const [kind,text]=cue(p,lane);
      if(lane.cue.dataset.kind!==kind)lane.cue.dataset.kind=kind;
      setText(lane.cue,text);
      for(const button of lane.pad.children){
        button.disabled=state!=='playing'||p.finish!==null;
        button.classList.toggle('pressed',button.dataset.move==='jump'?p.jump>0:p.duck>0);
      }
    });
  }
  function frame(now,dt){
    elapsed+=dt;
    if(connected&&live()){
      const lost=lanes.findIndex((l,i)=>game.players[i].finish===null&&now-l.lastSeen>1100);
      if(lost!==-1)pause(solo()?'请回到镜头中央，站好后继续。':(lost?'右侧橘狐':'左侧蓝兔')+'离开画面，请站好后继续。');
    }
    if(state==='count'){
      const previous=Math.ceil(count);
      count-=dt;
      if(count<=0){page('playing');audio.play('start')}
      else if(Math.ceil(count)!==previous){
        setText($('raceCount'),Math.ceil(count));audio.play('ready');
      }
    }else if(state==='playing'){
      game.tick(dt);
      for(const event of game.events.splice(0)){
        art.effect(event,game.time);audio.play(event.kind);
      }
      if(game.over)finish();else hud();
    }
    art.render(game,state,elapsed,solo(),records[distance]);
  }
  function blur(){if(live())pause()}
  allLanes.forEach(({pad},i)=>{
    for(const button of pad.children){
      const move=button.dataset.move;
      button.onpointerdown=e=>{
        if(e.button!==0)return;
        e.preventDefault();button.setPointerCapture(e.pointerId);press(i,move,e.pointerId);
      };
      button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>pressDown(i,e.pointerId,false);
      button.onclick=e=>{
        if(!e.detail){press(i,move,'tap');pressDown(i,'tap',false)}
      };
    }
  });
  root.addEventListener('click',()=>audio.unlock(),true);
  $('raceBack').onclick=back;
  $('racePause').onclick=()=>pause();
  $('raceHelp').onclick=help;
  $('raceCenter').onclick=align;
  $('raceSound').onclick=toggleSound;
  $('raceFull').onclick=$('full').onclick;
  const poster=arenaURL('sprint');
  root.style.backgroundImage='url("'+arenaURL('stadium')+'")';
  art.guide();
  for(const [kind,name] of [['star','星星'],['gem','宝石'],['ingot','金元宝']]){
    const entry=document.createElement('span'),canvas=document.createElement('canvas');
    canvas.width=canvas.height=88;
    art.pickup(canvas.getContext('2d'),kind,44,44,35);
    entry.append(canvas,name+' +'+RaceEngine.points[kind]);
    $('raceLoot').append(entry);
  }
  Arcade.register({
    id:'race',title:'体感跑酷',subtitle:'单人挑战 · 双人竞速',
    root,poster,cover(el){el.style.backgroundImage='url("'+poster+'")'},helpTitle:'玩法说明',
    enter(withHelp){elapsed=0;ready();if(withHelp)help()},
    frame,keyDown,keyUp,blur,
    background(){
      blur();
      if(connected||state==='opening'){
        disconnect();
        if(midRace())pause('相机已关闭，点「开启'+modeName()+'体感」重新连接。');
        else ready();
      }
    },
    leave(){clearInput();disconnect();audio.music(false);audio.enable(false);game=null},
    audio(on,musicEnabled){
      audio.enable(on);musicOn=musicEnabled;music();
      $('raceSound').innerHTML=icon(on?'sound':'mute');
      $('raceSound').setAttribute('aria-label',on?'静音':'打开声音');
    }
  });
})();
