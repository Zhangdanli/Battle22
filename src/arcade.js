'use strict';
// Only the lobby owns game selection. Each game receives input and frame time
// while active, and releases its camera and sound before returning home.
const Arcade=(()=>{
  const games=new Map(), storageKey='tutu-arcade-v1';
  const fallbackPoster=document.getElementById('poster').src;
  let selected,active;
  const external=()=>active && active.root!==$('mainView');
  function register(game){
    if(!game.id || !game.root || !game.enter || games.has(game.id))throw Error('游戏注册信息无效');
    games.set(game.id,game);
  }
  function remember(){
    try{localStorage.setItem(storageKey,JSON.stringify({game:selected.id,muted,musicOn}))}catch{}
  }
  function update(){
    if($('mainView').dataset.selected!==selected.id){
      $('mainView').dataset.selected=selected.id;
      $('poster').src=selected.poster||fallbackPoster;
      $('currentGame').textContent=selected.title;
    }
    $('manualTitle').textContent=selected.helpTitle||'玩法说明';
    $('manual').hidden=!selected.helpTitle;
    for(const b of $('gameList').children)b.setAttribute('aria-pressed',b.dataset.id===selected.id);
    for(const [id,value] of [['optMusic',musicOn],['optSound',!muted]]){
      $(id).setAttribute('aria-pressed',value);
      $(id).querySelector('span').textContent=value?'开':'关';
    }
    $('optMusic').disabled=muted;
    active?.audio?.(!muted,musicOn);
  }
  function soundChanged(){update();remember()}
  function settings(open){
    if(open && (active||which!=='home'||guide))return;
    if(open)resetInput();
    $('gameSettings').hidden=!open;
    $('mainView').inert=open;
    (open?$('gameList').querySelector('[aria-pressed=true]'):$('settings')).focus({preventScroll:true});
  }
  function start(help=false){
    if(active || !$('gameSettings').hidden || guide)return;
    active=selected;
    if(external()){
      Radio.stop();resetInput();$('mainView').hidden=true;
      active.root.hidden=false;
    }
    $('toast').hidden=true;
    active.audio?.(!muted,musicOn);
    active.enter(help);
  }
  function home(){
    const other=external();
    active?.leave?.();
    if(other)active.root.hidden=true;
    active=null;
    $('mainView').hidden=false;
    go('home');
    $('play').focus({preventScroll:true});
  }
  function init(){
    let prefs;
    try{prefs=JSON.parse(localStorage.getItem(storageKey))}catch{}
    selected=games.get(prefs?.game)||games.values().next().value;
    musicOn=prefs?.musicOn!==false;muted=prefs?.muted===true;
    SFX.bgm(musicOn);SFX.enable(!muted);display();
    for(const game of games.values()){
      const card=document.createElement('button');
      card.dataset.id=game.id;
      const art=document.createElement('div');
      art.className='gameArt';art.setAttribute('aria-hidden','true');
      game.cover?.(art);
      const label=document.createElement('strong');
      label.textContent=game.title;
      const details=document.createElement('small');
      details.textContent=game.subtitle;
      card.append(art,label,details);
      card.onclick=()=>{
        selected=game;update();remember();settings(false);start();
      };
      $('gameList').append(card);
    }
    $('settings').onclick=()=>settings(true);
    $('settingsClose').onclick=()=>settings(false);
    $('gameSettings').onclick=e=>{if(e.target===$('gameSettings'))settings(false)};
    $('optSound').onclick=toggleSound;
    $('optMusic').onclick=$('bgm').onclick;
    $('play').onclick=()=>start();
    $('manual').onclick=()=>selected.help?selected.help():start(true);
    update();
    requestAnimationFrame(tick);
  }
  function tick(now){
    const dt=clamp((now-last)/1000,0,.085);last=now;
    if(active)active.frame?.(now,dt);
    else if(which==='home'&&!guide&&selected.poster){
      if(dirty){c.clearRect(0,0,1440,810);dirty=false}
    }else frame(now,dt);
    requestAnimationFrame(tick);
  }
  // The hidden game cannot see shortcuts, page changes or pointer events.
  document.addEventListener('keydown',e=>{
    if(!$('gameSettings').hidden){
      if(e.code==='Escape'){e.preventDefault();settings(false)}
      if(e.code==='Tab'){
        const items=[...$('gameSettings').querySelectorAll('button:enabled')];
        const i=items.indexOf(document.activeElement);
        e.preventDefault();
        items[(i+(e.shiftKey?-1:1)+items.length)%items.length].focus();
      }
      return;
    }
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if(active)active.keyDown?.(e);
    else mechKeyDown(e);
  });
  document.addEventListener('keyup',e=>active?active.keyUp?.(e):mechKeyUp(e));
  window.addEventListener('blur',()=>active?active.blur?.():hide());
  function background(){
    active?.background?.();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)background()});
  window.addEventListener('pagehide',background);
  return {register,init,home,start,soundChanged,external,background};
})();
