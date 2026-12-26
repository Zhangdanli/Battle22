// node tests/blocks.mjs — no camera or DOM required
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};
runInNewContext(readFileSync(new URL('../src/blockEngine.js',import.meta.url),'utf8'),{window});
const randomFor=seed=>()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32;
const start=(seed=41)=>new window.BlockEngine({random:randomFor(seed)});
const vertical=(x,y,n)=>({x,y,color:3,cells:Array.from({length:n},(_,i)=>[0,i])});
const take=g=>structuredClone(g.events.splice(0));

// A preview is an exact promise, and every pack has one large cluster.
{
  const g=start(),h=start();
  let large=0;
  for(let i=0;i<84;i++){
    assert.deepEqual(g.piece,h.piece);
    assert.equal(g.next.length,2);
    if(i<4)assert.ok(g.piece.cells.length<=4);
    if(g.piece.cells.length===5)large++;
    if((i+1-4)%8===0 && i>3){
      assert.equal(large,1);
      large=0;
    }
    const preview=g.next[0];
    for(const game of [g,h]){
      game.drop();
      game.board.forEach(row=>row.fill(0));
    }
    assert.equal(g.piece,preview);
  }
}

// Wall and floor corrections, occupied cells and score for both drop speeds.
for(const side of [0,9]){
  const g=start();
  g.piece=vertical(side,5,4);
  assert.equal(g.move(side===0?-1:1),false);
  assert.equal(g.rotate(),true);
  assert.equal(g.piece.x,side===0?0:6);
  assert.equal(g.ghostY,15);
  g.piece.y=15;
  assert.equal(g.rotate(),true);
  assert.equal(g.piece.y,12);
  const p=g.piece;
  g.board[13][p.x+1]=2;
  assert.equal(g.move(1),false);
  assert.equal(g.piece,p);
}
{
  const g=start();
  g.piece=vertical(4,0,2);
  g.board[14][4]=1;
  assert.equal(g.ghostY,12);
  g.tick(.48);
  assert.equal(g.piece.y,0);
  g.tick(.04,true);
  assert.equal(g.piece.y,1);
  assert.equal(g.score,1);
  g.drop();
  assert.equal(g.score,1+2*11+5);
  assert.deepEqual(take(g),[{type:'lock',cells:[[4,12],[4,13]],color:3}]);
}

// The first six grounded moves buy time. Repeated poses cannot stall forever.
{
  const g=start();
  g.piece=vertical(5,13,2);
  g.tick(.96+.32);
  assert.ok(g.lockProgress>.49 && g.lockProgress<.5);
  for(let i=0;i<6;i++){
    assert.ok(g.move(i%2?1:-1));
    assert.equal(g.lockProgress,0);
    g.tick(.6);
  }
  g.move(1);
  assert.ok(g.lockProgress>.9);
  g.tick(.06);
  assert.equal(take(g)[0].type,'lock');
  assert.equal(g.lockProgress,0);
}

// Simultaneous clear, chain, energy carry and level threshold. Put a
// different marker on each partial row to check exactly which one blasts.
{
  const g=start();
  function clear(n){
    for(let y=16-n;y<16;y++){
      g.board[y].fill(2);
      g.board[y][0]=0;
    }
    g.piece=vertical(0,0,Math.max(2,n));
    assert.ok(g.drop());
    const [lock,event]=take(g);
    assert.equal(lock.type,'lock');
    assert.equal(event.type,'clear');
    return event;
  }
  const a=clear(3);
  assert.deepEqual(a.rows,[13,14,15]);
  assert.deepEqual([a.combo,a.bonus,g.charge],[1,false,3]);
  g.board[13][9]=7;
  g.board[12][8]=6;
  const b=clear(2);
  assert.deepEqual([b.combo,b.bonus,g.charge,g.lines,g.level],[2,true,1,5,1]);
  assert.equal(g.board[15][8],6);
  assert.equal(g.board.flat().includes(7),false);
  const c=clear(1);
  assert.deepEqual([c.combo,c.bonus,g.lines,g.level],[3,false,6,2]);
  assert.equal(g.score,a.points+b.points+c.points+3*5+2*(13+14+14));
  g.drop();
  assert.equal(g.combo,0);
}

// Randomized runs, checking piece collisions, ghost placement, event
// order, terminal state, and the invariant that full rows never persist.
let locks=0;
for(let seed=0;seed<100;seed++){
  const g=start(seed),random=randomFor(seed+500);
  for(let i=0;i<500 && !g.over;i++){
    for(let j=0;j<7;j++){
      if(random()<.3)g.rotate();
      else g.move(random()>.5?1:-1);
      g.tick(.12,random()<.2);
      if(g.over)break;
      assert.ok(g.fits(g.piece));
    }
    if(!g.over){
      const p=g.piece,y=g.ghostY;
      assert.ok(y>=p.y && g.fits({...p,y}) && !g.fits({...p,y:y+1}));
      const predicted=structuredClone(p.cells.map(([dx,dy])=>[p.x+dx,y+dy]));
      assert.ok(g.drop());
      assert.deepEqual(structuredClone(g.events.findLast(e=>e.type==='lock').cells),predicted);
    }
    assert.equal(g.board.length,16);
    assert.ok(g.board.every(row=>row.length===10 && row.includes(0) &&
      row.every(v=>Number.isInteger(v) && v>=0 && v<=7)));
    locks+=g.events.filter(e=>e.type==='lock').length;
    if(g.over)assert.equal(g.events.at(-1).type,'over');
    g.events.length=0;
  }
  assert.equal(g.over,true);
  const end=JSON.stringify(g);
  assert.ok(!g.move(-1) && !g.rotate() && !g.drop() && !g.tick(10));
  assert.equal(JSON.stringify(g),end);
}
console.log('Blocks passed: rotation, timing, supply, scoring, energy and',locks,'random placements.');
