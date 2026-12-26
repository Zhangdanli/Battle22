'use strict';
const BlockArt=(()=>{
  const palette=[
    null,['#6aeeeb','#17c8d3','#1195b3'],['#ffde70','#ffb334','#ea8520'],
    ['#ffa38c','#ff757a','#e84867'],['#b6a8ff','#9474ee','#7350ce'],
    ['#89c7ff','#528ffc','#4267db'],['#a4eb83','#5ad689','#2bae7b'],
    ['#ffacd9','#fa7fbe','#d9519c']
  ];
  const ctx=$('blockBoard').getContext('2d'),cell=45;
  // Pre-render the rounded tiles once at 2x for the playfield and previews.
  function rounded(g,x,y,w,h,r,fill,stroke,lineWidth=1){
    g.beginPath();g.roundRect(x,y,w,h,r);
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=lineWidth;g.stroke()}
  }
  function tile([bright,base,dark]){
    const surface=document.createElement('canvas');surface.width=surface.height=120;
    const g=surface.getContext('2d');g.scale(2,2);
    const face=g.createLinearGradient(15,1,41,54);
    face.addColorStop(0,bright);face.addColorStop(.76,base);
    rounded(g,1.5,2,57,57,13,dark);
    rounded(g,1.5,1.5,57,51.5,12,face);
    rounded(g,4,4,52,46,10,null,'#ffffff4f',1.3);
    g.strokeStyle='#ffffffb0';g.lineCap='round';g.lineWidth=3;
    g.beginPath();g.moveTo(10,17);g.quadraticCurveTo(10,10,17,10);g.lineTo(23,10);g.stroke();
    g.fillStyle='#ffffff96';g.beginPath();g.arc(31,10,1.7,0,2*Math.PI);g.fill();
    return surface;
  }
  const gems=palette.map(p=>p&&tile(p));
  function drawPiece(g,p,cx,cy,s,angle=0){
    const width=1+Math.max(...p.cells.map(c=>c[0])),height=1+Math.max(...p.cells.map(c=>c[1]));
    g.save();g.translate(cx,cy);g.rotate(angle);
    for(const [x,y] of p.cells)g.drawImage(gems[p.color],s*(x-width/2),s*(y-height/2),s,s);
    g.restore();
  }
  function logo(){
    const g=$('blockLogo').getContext('2d');
    for(const [x,y,id] of [[6,6,1],[65,6,2],[6,65,3],[65,65,4]])g.drawImage(gems[id],x,y,54,54);
  }
  function cover(el){
    el.style.backgroundImage='url("'+arenaURL('meadow')+'")';
    const banner=document.createElement('canvas');banner.width=800;banner.height=382;
    const g=banner.getContext('2d');
    g.shadowColor='#1b539632';g.shadowBlur=18;g.shadowOffsetY=16;
    for(const [color,x,y,s,r,cells] of [
      [2,113,141,65,-.27,[[0,0],[0,1],[1,1]]],
      [4,650,136,74,.23,[[0,0],[1,0],[1,1],[2,1]]],
      [1,374,163,92,-.13,[[0,0],[1,0],[2,0],[1,1]]],
      [3,223,317,68,.1,[[0,0],[1,0],[2,0]]],
      [6,497,340,74,.15,[[0,0],[1,0],[0,1],[1,1]]]
    ])drawPiece(g,{color,cells},x,y,s,r);
    el.append(banner);
  }
  function previews(next){
    const g=$('blockNext').getContext('2d');
    g.clearRect(0,0,560,194);
    for(const [i,p] of next.entries()){
      rounded(g,i*292,0,268,194,32,'#e7f5f9');
      drawPiece(g,p,134+i*292,97,Math.min(57,154/(1+Math.max(...p.cells.map(c=>c[1])))));
    }
  }
  const grid=document.createElement('canvas');
  grid.width=ctx.canvas.width;grid.height=ctx.canvas.height;
  const field=grid.getContext('2d');
  field.scale(2,2);
  const fieldColor=field.createLinearGradient(0,0,0,720);
  fieldColor.addColorStop(0,'#d8f3fa');fieldColor.addColorStop(1,'#eff9fb');
  field.fillStyle=fieldColor;field.fillRect(0,0,450,720);
  field.fillStyle='#b5dce984';
  for(let x=1;x<10;x++)field.fillRect(x*cell-.5,0,1,720);
  for(let y=1;y<16;y++)field.fillRect(0,y*cell-.5,450,1);
  const sample=[
    '0000000000',
    '0000000006',
    '0400000066',
    '4440000222',
    '5110066773',
    '5550667733'
  ];
  const effects=[];
  function effect(event){
    if(reduced)return;
    effects.push({...event,age:0});
  }
  function paintEffects(dt){
    for(let i=effects.length-1;i>=0;i--){
      const e=effects[i];
      e.age+=dt;
      const t=e.age/(e.type==='lock'?.22:e.type==='drop'?.19:.62);
      if(t>=1){effects.splice(i,1);continue}
      ctx.save();ctx.globalAlpha=(1-t)**1.6;
      if(e.type==='clear'){
        const rows=e.bonus?[...e.rows,15]:e.rows;
        for(const y of rows){
          ctx.fillStyle=e.bonus?'#ffdf6a':'#fff';
          ctx.fillRect(0,(y+t/2)*cell,450,cell*(1-t));
          for(let n=0;n<29;n++){
            ctx.fillStyle=palette[n%7+1][1];
            ctx.save();ctx.translate((n*57+25)%450+Math.sin(n)*26*t,(y+.5)*cell-130*t*(.6+Math.cos(n)*.45)+82*t*t);
            ctx.rotate(t*n);ctx.fillRect(-4,-4,9,11);ctx.restore();
          }
        }
      }else if(e.type==='drop'){
        for(const [x,y] of e.cells){
          const bottom=(e.end+y+.5)*cell;
          const top=Math.min(bottom-2,(e.start+y)*cell+(bottom-(e.start+y)*cell)*t);
          const trail=ctx.createLinearGradient(0,top,0,bottom);
          trail.addColorStop(0,'#ffffff00');trail.addColorStop(1,palette[e.color][0]+'d0');
          ctx.fillStyle=trail;ctx.fillRect((x+e.x)*cell+4,top,cell-8,bottom-top);
        }
      }else{
        for(const [x,y] of e.cells)rounded(ctx,x*cell+1,y*cell+1,43,43,9,'#ffffffb0');
      }
      ctx.restore();
    }
  }
  function board(game,t,dt,example){
    ctx.setTransform(2,0,0,2,0,0);ctx.drawImage(grid,0,0,450,720);
    if(!game){
      const bob=reduced?0:Math.sin(t*1.8)*6;
      if(example)drawPiece(ctx,example,225,91+bob,45);
      for(const [r,row] of sample.entries())for(let x=0;x<10;x++){
        if(+row[x])ctx.drawImage(gems[row[x]],x*cell,(16-sample.length+r)*cell,cell,cell);
      }
      return;
    }
    game.board.forEach((row,y)=>row.forEach((color,x)=>{
      if(color)ctx.drawImage(gems[color],x*cell,y*cell,cell,cell);
    }));
    if(!game.over){
      const p=game.piece,ghost=game.ghostY;
      const [,base,dark]=palette[p.color];
      if(ghost>p.y){
        ctx.setLineDash([6,4]);
        for(const [x,y] of p.cells)
          rounded(ctx,(x+p.x)*cell+3,(y+ghost)*cell+3,39,39,8,base+'38',dark+'ca',2);
        ctx.setLineDash([]);
      }
      const progress=game.lockProgress;
      for(const [x,y] of p.cells){
        const cx=(x+p.x)*cell,cy=(y+p.y)*cell;
        ctx.drawImage(gems[p.color],cx,cy,cell,cell);
        if(progress)rounded(ctx,cx+5,cy+36,35*progress,4,2,'#fff');
      }
    }
    paintEffects(dt);
  }
  return {cover,previews,board,effect,logo,reset(){effects.length=0}};
})();
