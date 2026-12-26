(() => {
  'use strict';
  const COLS=10, ROWS=16, LOCK=.65, MAX_RESETS=6;
  const empty=()=>Array(COLS).fill(0);
  // Each supply pack includes a mix of simple shapes and one larger star cluster.
  const shapes=[
    '##','###','#/##','##/##','####',
    '###/#','##/.##','###/.#',
    '#.#/###','###/##','#/#/###'
  ].map(pattern=>pattern.split('/').flatMap((row,y)=>
    [...row].flatMap((c,x)=>c==='#'?[[x,y]]:[])));
  const packs=[[0,1,2,3,4,5,6,8],[0,1,2,3,4,5,7,9],[0,1,2,3,4,6,7,10]];
  const size=(cells,axis)=>1+Math.max(...cells.map(cell=>cell[axis]));
  const kicks=[[0,0],[-1,0],[1,0],[0,-1],[-1,-1],[1,-1],[-2,0],[2,0],[0,-2]];

  window.BlockEngine=class BlockEngine {
    constructor({random=Math.random}={}){
      this.random=random;
      this.board=Array.from({length:ROWS},empty);
      this.score=this.lines=this.charge=this.combo=0;
      this.over=false;
      this.events=[];
      this.bag=[];
      this.shuffle([0,1,2,3]);
      // Let the very first turn of a hand always have a visible effect.
      if(this.bag.at(-1)===3)[this.bag[0],this.bag[3]]=[3,this.bag[0]];
      this.next=[this.draw(),this.draw()];
      this.spawn();
    }
    shuffle(pack){
      this.bag=pack.slice();
      for(let i=this.bag.length-1;i>0;i--){
        const j=Math.floor(this.random()*(i+1));
        [this.bag[i],this.bag[j]]=[this.bag[j],this.bag[i]];
      }
    }
    draw(){
      if(!this.bag.length)this.shuffle(packs[Math.floor(this.random()*packs.length)]);
      const id=this.bag.pop(),cells=shapes[id].map(cell=>cell.slice());
      return {cells,color:1+id%7,x:Math.floor((COLS-size(cells,0))/2),y:0};
    }
    spawn(){
      this.piece=this.next.shift();
      this.next.push(this.draw());
      this.fall=this.rest=this.resets=0;
      if(!this.fits(this.piece)){
        this.over=true;
        this.events.push({type:'over'});
      }
    }
    fits({x,y,cells}){
      return cells.every(([dx,dy])=>this.board[y+dy]?.[x+dx]===0);
    }
    get level(){return 1+Math.floor(this.lines/6)}
    get ghostY(){
      const p={...this.piece};
      while(!this.over && this.fits({...p,y:p.y+1}))p.y++;
      return p.y;
    }
    get grounded(){
      return !this.fits({...this.piece,y:this.piece.y+1});
    }
    get lockProgress(){return !this.over&&this.grounded?this.rest/LOCK:0}
    adjust(p){
      if(!this.fits(p))return false;
      // After six adjustments the timer is only suspended in mid-air.
      if(this.grounded && this.resets<MAX_RESETS){
        this.rest=0;
        this.resets++;
      }
      this.piece=p;
      return true;
    }
    move(dx){
      if(this.over || (dx!==1 && dx!==-1))return false;
      return this.adjust({...this.piece,x:this.piece.x+dx});
    }
    rotate(){
      if(this.over)return false;
      const p=this.piece,w=size(p.cells,0),h=size(p.cells,1);
      if(w*h===p.cells.length && w===h)return false;
      const cells=p.cells.map(([x,y])=>[h-1-y,x]);
      const offset=Math.floor(w/2)-Math.floor(h/2);
      const cx=p.x+offset,cy=Math.max(0,p.y-offset);
      return kicks.some(([dx,dy])=>this.adjust({x:cx+dx,y:cy+dy,cells,color:p.color}));
    }
    drop(){
      if(this.over)return false;
      const y=this.ghostY;
      this.score+=2*(y-this.piece.y);
      this.piece.y=y;
      this.lock();
      return true;
    }
    // dt in seconds. Carry fractional progress across speed changes and
    // count only the part of each frame actually spent touching the stack.
    tick(dt,softDrop=false){
      if(this.over || !(dt>0) || !Number.isFinite(dt))return false;
      while(dt>0 && !this.over){
        if(this.grounded){
          const left=LOCK-this.rest;
          if(dt<left){this.rest+=dt;break}
          dt-=left;
          this.lock();
        }else{
          const period=softDrop?.065:Math.max(.33,.96*.9**(this.level-1));
          const left=(1-this.fall)*period;
          if(dt<left){this.fall+=dt/period;break}
          dt-=left;
          this.fall=0;
          this.piece.y++;
          if(softDrop)this.score++;
        }
      }
      return true;
    }
    lock(){
      const {x,y,cells,color}=this.piece;
      const placed=cells.map(([dx,dy])=>[x+dx,y+dy]);
      for(const [col,row] of placed)this.board[row][col]=color;
      this.events.push({type:'lock',cells:placed,color});
      this.score+=5;
      const rows=[];
      this.board.forEach((row,i)=>{if(row.every(Boolean))rows.push(i)});
      if(rows.length){
        const n=rows.length;
        this.combo++;
        this.charge+=n;
        const bonus=this.charge>=4;
        this.charge%=4;
        // Natural clears are simultaneous. The blast consumes the new
        // bottom row, without charging itself or advancing the level.
        this.board=this.board.filter((_,i)=>!rows.includes(i));
        if(bonus)this.board.pop();
        while(this.board.length<ROWS)this.board.unshift(empty());
        const points=(60*n*(n+1)+40*(this.combo-1)+(bonus?150:0))*this.level;
        this.score+=points;
        this.lines+=n;
        this.events.push({type:'clear',rows,bonus,points,combo:this.combo});
      }else this.combo=0;
      this.spawn();
    }
  };
})();
