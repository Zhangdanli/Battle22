/* Loaded before the game only by the offline APK. */
(function () {
  'use strict';
  window.tutuTablet=true;
  // Compatibility with tablet WebViews predating Chromium 99/112.
  if(!Object.hasOwn)Object.hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{value:function(i){
    return this[i<0?this.length+i:i];
  }});
  function rounded(x,y,w,h,r){
    r=Math.min(w/2,h/2,r);
    this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);
    this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);
    this.arcTo(x,y,x+w,y,r);this.closePath();
  }
  for(const cls of [Path2D,CanvasRenderingContext2D]){
    if(!cls.prototype.roundRect)cls.prototype.roundRect=rounded;
  }
  window.tabletStop=()=>{
    if(typeof Arcade!=='undefined')Arcade.background();
  };
  window.tabletBack=()=>{
    if(typeof Arcade==='undefined')return false;
    if(!Arcade.external() && which==='home' && !guide && $('gameSettings').hidden)return false;
    document.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));
    return true;
  };
  window.addEventListener('load',()=>{
    if(typeof Arcade==='undefined'||!document.querySelector('#gameList button')){
      const note=document.createElement('div');
      note.className='tabletError';
      note.textContent='系统浏览器组件版本过低，请更新 Android System WebView 后重新打开游戏。';
      document.body.append(note);
    }
  });
})();
