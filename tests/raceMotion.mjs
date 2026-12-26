// node tests/raceMotion.mjs — synthetic camera landmarks, no device access.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
const source=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8');
const sandbox={window:{TutuVision:true}};
runInNewContext(source('motion').replace('window.Motion = {play,stop};','window.Motion = {pairTracker};'),sandbox);
runInNewContext(source('raceMotion'),sandbox);
const {Motion,RaceMotion}=sandbox.window;

for(const [dt,ratio] of [[45,.75],[82,9/16],[132,.75]]){
  const track=Motion.pairTracker();
  const players=[new RaceMotion(),new RaceMotion()];
  let time=0,order=false;
  // Different heights and distances from the mirrored camera.
  function pose(side,{x=side ? .78 : .23,drop=0,l,r,elbow=false}={}){
    const points=[],width=side ? .19 : .105,y=side ? .33 : .47;
    const joint=(u,v)=>({x:1-x-u*width,y:y+(drop-v)*width/ratio});
    for(const [j,k,h] of [[11,-1,l],[12,1,r]]){
      points[j]=joint(k*.5,0);
      if(h!=null)points[j+4]=joint(k*.64,h);
      if(elbow)points[j+2]=joint(k*.68,.31);
    }
    return points;
  }
  const left=p=>pose(0,p),right=p=>pose(1,p);
  function step(a=left(),b=right(),ms=dt){
    let result;
    for(let t=0;t<ms;t+=dt){
      const list=[a,b].filter(Boolean);
      order=!order;
      if(order)list.reverse();
      const {frames}=track(list,ratio,time+=dt);
      if(frames[0])assert.ok(frames[0].x<.5);
      if(frames[1])assert.ok(frames[1].x>.5);
      result=players.map((p,i)=>p.read(frames[i],time));
    }
    return result;
  }
  assert.ok(step(null,null).every(p=>!p.present&&!p.ready));
  let [a,b]=step(left(),null,350);
  assert.ok(a.present&&a.progress>0&&!a.ready&&!b.present);
  [a,b]=step(left(),right(),400);
  assert.ok(a.ready&&!b.ready);
  assert.ok(step(left(),right(),450).every(p=>p.ready&&p.present&&!p.up&&!p.down));

  // Raised left hand and deep right squat survive detector order changes.
  [a,b]=step(left({l:.42}),right({drop:.65}),3*dt);
  assert.ok(a.up&&!a.down&&!b.up&&b.down);
  [a,b]=step(left({l:.09}),right({drop:.23}),3000);
  assert.ok(a.up&&b.down);
  assert.ok(step(left(),right(),3*dt).every(p=>!p.up&&!p.down));
  [a,b]=step(left({drop:.44}),right({l:.76,r:.66}),3*dt);
  assert.ok(!a.up&&a.down&&b.up&&!b.down);
  [a,b]=step(left({r:.6}),right({elbow:true}),3*dt);
  assert.ok(a.up&&!a.down&&b.up&&!b.down);
  // A transient dropout shouldn't break a held pose. Losing just one player
  // never routes the remaining landmarks to the other side.
  [a,b]=step(null,right({elbow:true}));
  assert.ok(a.present&&a.up&&b.up);
  [a,b]=step(null,right({drop:.57}),450);
  assert.ok(!a.present&&!a.up&&!a.down&&b.present&&b.down&&!b.up);
  [a,b]=step(left(),null,450);
  assert.ok(a.present&&!a.up&&!b.present&&!b.down);
  [a,b]=step(left({x:.505}),right({x:.49}),450);
  assert.ok(!a.present&&!b.present);
  // Two detections in one half must never activate the second slot.
  [a,b]=step(left({x:.405,l:.93}),left(),450);
  assert.ok(a.present&&!a.up&&!b.present);
  // Isolated spikes and minor standing jitter must not trigger a move.
  assert.ok(step(left({r:.65}),right({drop:.56})).every(p=>!p.up&&!p.down));
  for(let i=0;i<14;i++){
    const jitter={l:.03,drop:.075*Math.sin(i)};
    assert.ok(step(left(jitter),right(jitter)).every(p=>!p.up&&!p.down));
  }
  players[0].reset();
  [a,b]=step(left(),right(),390);
  assert.ok(!a.ready&&b.ready);
  [a,b]=step(left({drop:.6}),right());
  assert.equal(a.progress,0);
  [a,b]=step(null,right(),450);
  assert.ok(!a.present&&!a.ready&&!a.progress&&b.ready);
}
console.log('Mirrored two-player assignment, independent calibration, lift, crouch, jitter and dropouts passed.');

// --vision [--offline] also runs the bundled model in Chrome. Only the video
// source is synthetic. A reversal of detector order or mirroring will fail.
if(process.argv.includes('--vision')){
  const {chromium}=createRequire(import.meta.url)('playwright');
  const browser=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--enable-unsafe-swiftshader']});
  const file=process.argv.includes('--offline')?'../../图图大作战.html':'../index.html';
  try{
    for(const worker of [true,false]){
      const page=await browser.newPage();
      let workers=0;
      page.on('worker',()=>workers++);
      await page.goto(new URL(file,import.meta.url).href);
      await page.evaluate(async worker=>{
        if(!worker)window.Worker=undefined;
        const video=document.createElement('canvas'), preview=document.createElement('canvas');
        video.width=preview.width=640;
        video.height=preview.height=480;
        const ctx=video.getContext('2d');
        function oval(x,y,w,h,color){
          ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
        }
        function line(points,width,color){
          ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';
          ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);ctx.stroke();
        }
        function person(x,y,s,shirt,action){
          const d=action==='down'?52:0, knee=d?67:27;
          const skin='#be845e',hair='#230e08',pants='#292a31';
          ctx.save();ctx.translate(x,y+d*s);ctx.scale(s,s);
          oval(0,393-d,72,9,'#b4adad');
          for(const k of [-1,1]){
            line([[k*19,174],[k*knee,284-d],[k*30,374-d]],35,pants);
            line([[k*32,381-d],[k*43,388-d]],19,hair);
            if(action==='up'&&k===-1){
              line([[-38,70],[-83,41],[-86,-20]],19,skin);
              oval(-86,-34,10,18,skin);line([[-36,74],[-58,59]],29,shirt);
            }else{
              line([[k*38,70],[k*54,130],[k*58,192]],19,skin);
              oval(k*58,205,10,18,skin);line([[k*36,74],[k*47,97]],29,shirt);
            }
          }
          oval(0,174,42,32,pants);
          ctx.fillStyle=shirt;ctx.fillRect(-42,70,84,100);oval(0,70,45,22,shirt);
          line([[0,36],[0,53]],22,skin);oval(0,16,26,30,hair);oval(0,22,24,30,skin);
          oval(0,-1,25,9,hair);oval(-10,21,3,2,hair);oval(10,21,3,2,hair);
          line([[-6,39],[5,39]],2,'#883d2f');ctx.restore();
        }
        const test=window.raceTest={actions:['idle','idle']};
        setInterval(()=>{
          ctx.fillStyle='#e6e3de';ctx.fillRect(0,0,640,480);
          ctx.fillStyle='#cdc7c7';ctx.fillRect(0,360,640,120);
          if(test.actions[1])person(160,66,.94,'#c44367',test.actions[1]);
          if(test.actions[0])person(480,111,.82,'#2474c2',test.actions[0]);
        },40);
        let stream;
        navigator.mediaDevices.getUserMedia=async()=>stream=video.captureStream(24);
        const players=[new RaceMotion(),new RaceMotion()];
        await Motion.play({canvas:preview,onPair(frames,t){
          test.result=players.map((p,i)=>p.read(frames[i],t));
        }});
        test.release=()=>{
          Motion.stop();
          return !stream.active&&preview.getContext('2d').getImageData(320,210,1,1).data[3]===0;
        };
      },worker);
      const idle=['idle','idle'];
      for(const actions of [idle,['up','down'],idle,['down','up'],['up','up'],['down','down'],[null,'idle'],['idle',null],idle]){
        await page.evaluate(a=>window.raceTest.actions=a,actions);
        await page.waitForFunction(a=>window.raceTest.result?.every((p,i)=>p.present===!!a[i]&&p.ready&&
          p.up===(a[i]==='up')&&p.down===(a[i]==='down')),actions,{timeout:5000});
      }
      assert.equal(await page.evaluate(()=>window.raceTest.release()),true);
      assert.equal(workers,worker?1:0);
      await page.close();
    }
    console.log(file,'Local two-person model, both gestures, worker, fallback and camera cleanup passed.');
  }finally{await browser.close()}
}
