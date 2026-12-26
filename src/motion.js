(() => {
  'use strict';
  // Lazy and local, including for file://. Do not start a camera until explicitly requested.
  const vendor = window.TutuVision ? null : new URL('../vendor/pose.js', document.currentScript.src).href;
  let current, loading;
  function load() {
    if (window.TutuVision) return Promise.resolve();
    if (!loading) loading = new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = vendor;
      tag.onload = () => window.TutuVision ? resolve() : tag.onerror();
      tag.onerror = () => {
        loading = null;
        reject(new Error('体感文件加载失败，请保留 vendor 文件夹。'));
      };
      document.head.appendChild(tag);
    });
    return loading;
  }

  // One frame at a time, transferred to a private worker, no camera data leaves the device.
  async function workerMain(numPoses) {
    try {
      const model = await self.TutuPose.create(numPoses);
      self.onmessage = ({data: {image, time}}) => {
        try {
          const {landmarks} = model.detectForVideo(image, time);
          self.postMessage(landmarks);
        } catch (_) { self.postMessage('error'); }
        finally { image.close(); }
      };
      self.postMessage('ready');
    } catch (_) { self.postMessage('error'); }
  }

  async function engine(numPoses) {
    await load();
    if (window.OffscreenCanvas && window.createImageBitmap && window.Worker) {
      const blob = new Blob(['(', window.TutuVision.toString(), ')();(', workerMain.toString(), ')(', numPoses, ');'], {type:'text/javascript'});
      const url = URL.createObjectURL(blob);
      let worker, timer;
      try {
        worker = new Worker(url);
        await new Promise((resolve, reject) => {
          timer = setTimeout(reject, 10000);
          worker.onerror = reject;
          worker.onmessage = e => e.data === 'ready' ? resolve() : reject();
        });
        let closed = false;
        return {
          async detect(video, time) {
            const image = await createImageBitmap(video);
            if (closed) { image.close(); return []; }
            return new Promise((resolve, reject) => {
              worker.onerror = reject;
              worker.onmessage = e => e.data === 'error' ? reject() : resolve(e.data);
              worker.postMessage({image, time}, [image]);
            });
          },
          close() { closed = true; worker.terminate(); }
        };
      } catch (_) { worker?.terminate(); }
      finally { URL.revokeObjectURL(url); clearTimeout(timer); }
    }
    // Fallback for browsers lacking OffscreenCanvas or WebGL inside workers.
    window.TutuVision();
    const model = await window.TutuPose.create(numPoses);
    return {
      detect(video, time) { return model.detectForVideo(video, time).landmarks; },
      close() { model.close(); }
    };
  }

  const visible = p => p && (p.visibility ?? 1) >= .32 && p.x >= -.04 && p.x <= 1.04 && p.y >= -.04 && p.y <= 1.04;
  const mix = (a,b,t) => a + (b-a)*t;

  // Screen coordinates: +x is the player's right in a mirror, +y is up, +z is
  // towards the camera. Rotate the wrist axes with the shoulders. Normalize all
  // distances, including depth, by the player's smoothed shoulder span.
  function sample(points, ratio, time, prev, smoothing) {
    if (!visible(points[11]) || !visible(points[12])) return null;
    const [left,right] = points[11].x > points[12].x ? [11,12] : [12,11];
    const a=points[left], b=points[right];
    const dx=a.x-b.x, dy=(a.y-b.y)*ratio, span=Math.hypot(dx,dy);
    if (span<.065 || span>.63 || dx<.45*span) return null;
    const cosine=dx/span, sine=dy/span, mx=(a.x+b.x)/2, my=(a.y+b.y)/2;
    const dt=prev ? time-prev.time : 0;
    const width=prev ? mix(prev.width,span,1-Math.exp(-dt/245)) : span;
    const k=1-Math.exp(-dt/smoothing);
    const smooth=(v,old)=>old==null?v:mix(old,v,k);
    const f={time,width, x:smooth(1-mx,prev?.x), y:smooth(-my*ratio,prev?.y),
      roll:smooth(sine,prev?.roll), arms:[], elbows:[]};
    if (visible(points[0])) f.head=smooth(-points[0].y*ratio,prev?.head);
    if (visible(points[23]) && visible(points[24])) {
      f.lean=smooth(((points[23].x+points[24].x)/2-mx)/width,prev?.lean);
    }
    for (const [index,side] of [[left,-1],[right,1]]) {
      const wrist=points[index+4], shoulder=points[index], elbow=points[index+2];
      if(visible(elbow)){
        const u=(mx-elbow.x)/width,v=(my-elbow.y)*ratio/width;
        f.elbows.push({side,x:side*(u*cosine+v*sine),y:v*cosine-u*sine});
      }
      // If a raised wrist just left the frame, an elbow above the shoulder
      // still confirms the lift. Never infer a punch from the elbow alone.
      if (!visible(wrist)) {
        if(visible(elbow)&&(my-elbow.y)*ratio/width>.09)
          f.arms.push({side,x:Math.abs(mx-elbow.x)/width,y:.48,z:0,estimated:true});
        continue;
      }
      const u=(mx-wrist.x)/width, v=(my-wrist.y)*ratio/width;
      const old=prev?.arms.find(h=>h.side===side);
      const depth=((shoulder.z||0)-(wrist.z||0))/width;
      const arm={side,x:smooth(side*(u*cosine+v*sine),old?.x),
        y:smooth(v*cosine-u*sine,old?.y),z:smooth(depth,old?.z)};
      if(visible(elbow)){
        const eu=(shoulder.x-elbow.x)/width,ev=(shoulder.y-elbow.y)*ratio/width;
        arm.ex=smooth(eu*cosine+ev*sine,old?.ex);
        arm.ey=smooth(ev*cosine-eu*sine,old?.ey);
        arm.ez=smooth(((shoulder.z||0)-(elbow.z||0))/width,old?.ez);
      }
      f.arms.push(arm);
    }
    return f;
  }

  // Model order is unstable. Bind players to the two mirrored halves even if
  // one disappears. Leave a gap around the divider for ambiguous detections.
  function pairTracker() {
    const previous=[null,null];
    return (landmarks,ratio,time) => {
      const poses=[null,null], frames=[null,null], distance=[Infinity,Infinity];
      for (const points of landmarks) {
        const a=points[11], b=points[12];
        if (!visible(a) || !visible(b)) continue;
        const x=1-(a.x+b.x)/2;
        if (Math.abs(x-.5)<Math.max(.035,.35*Math.abs(a.x-b.x))) continue;
        const side=x<.5?0:1;
        const prior=previous[side];
        const prev=prior && time-prior.time<260 ? prior : null;
        const d=Math.abs(x-(prev?.x ?? (side===0 ? .25 : .75)));
        if (d>=distance[side]) continue;
        const frame=sample(points,ratio,time,prev,28);
        if (!frame) continue;
        distance[side]=d;
        frames[side]=frame;
        poses[side]=points;
      }
      for (const [i,frame] of frames.entries()) if (frame) previous[i]=frame;
      return {poses,frames};
    };
  }

  // Each hand gets a sliding origin, with a short window for flicks and a
  // longer one for slower reaches. No mandatory pose between successive moves.
  function travel(h,history,time,since) {
    let up=0,down=0,confirmedDrop=0,priorDown=0,out=0,inside=0,push=0,pull=0,fast=0;
    for(let i=history.length-1;i>=0;i--){
      const f=history[i],dt=time-f.time;
      if (dt>510 || f.time<since) break;
      const p=f.arms.find(a=>a.side===h.side);
      if(!p||p.estimated) break;
      const dx=h.x-p.x,dy=h.y-p.y;
      up=Math.max(up,dy); out=Math.max(out,dx); inside=Math.max(inside,-dx);
      if (dt<=390) push=Math.max(push,h.z-p.z);
      if (dt<=300) {
        // Need two preceding high samples. A single bad wrist estimate
        // must not count as a downward hit on the next good frame.
        confirmedDrop=Math.max(confirmedDrop,Math.min(priorDown,-dy));
        down=Math.max(down,-dy);
        priorDown=-dy;
        pull=Math.max(pull,p.z-h.z);
      }
      if (dt<=360) fast=Math.max(fast,Math.hypot(dx,dy));
    }
    return {...h,up,down,confirmedDrop,out,inside,push,pull,fast};
  }

  // Each arm re-arms independently at the turning point of its own stroke.
  // A new extension after a pause also counts even without a full retraction.
  function followStroke(hand,time,state) {
    if(!state)return;
    const distance=hand[state.axis]*state.sign;
    if(state.ready){
      // Depth retracts through most of a jab. Track its trough, but do not
      // let tiny changes in z erase the start of a sideways or upward blow.
      if(state.direction==='straight' && state.valley-distance>.055){
        state.valley=distance;
        state.since=time;
      }
      return;
    }
    if(distance>state.peak+.015){
      state.peak=distance;state.at=time;
    }else if(state.peak-distance>.135 || time-state.at>=165){
      state.ready=true;
      state.since=time;
      state.valley=distance;
    }
  }
  function beginStroke(h,direction,time) {
    const axis=direction==='straight'?'z':direction==='hook'||direction==='diagonal'?'x':'y';
    const sign=direction==='down'||direction==='hook'||(direction==='diagonal'&&h.x<.5)?-1:1;
    return {axis,sign,direction,at:time,peak:h[axis]*sign,since:time,ready:false};
  }

  // A recognisable end position also works after a slow reach, or if a
  // camera frame was missed. The latch requires release before a second cast.
  function command(f,history,origin,last,strokes,pose) {
    const hands=f.arms.map(h=>{
      const state=strokes.get(h.side);
      if(!h.estimated)followStroke(h,f.time,state);
      return travel(h,history,f.time,Math.max(last.time,state?.since??-Infinity));
    });
    const [l,r]=hands;
    const both=condition=>r&&hands.every(condition);
    const gap=r?l.x+r.x:0;
    const raised=both(h=>h.y>.085)&&(!l.estimated||!r.estimated||gap>.72);
    const open=both(h=>!h.estimated&&h.x>.69&&h.y>-.66&&h.y<.63)&&gap>1.74;
    const guard=both(h=>!h.estimated&&h.x<.50&&h.y>-.71&&h.y<.48)&&gap<.67;
    const tucked=both(h=>h.x<.47&&h.y>-.1&&h.y<.4)&&gap<.83;
    const shape=open&&Math.min(l.y,r.y)<.32?'jump':guard||tucked?'shield':raised?'charge':null;
    if(shape!==pose.shape){pose.shape=shape;pose.start=f.time}
    if(pose.lock&&shape!==pose.lock){
      pose.release??=f.time;
      if(f.time-pose.release>=130)pose.lock=null;
    }else pose.release=null;
    if(both(h=>!h.estimated)){
      const level=both(h=>h.y>-.80 && h.y<.61);
      if(both(h=>h.down>.59 && h.y<.13 && h.y+h.down>.31)) return ['super',0];
      // Lifting or crossing the arms also changes depth. A push has to
      // travel predominantly toward the camera, with hands kept apart.
      if(!shape && level && gap>.41 && both(h=>h.z>.48 && h.x<1.12 &&
        h.push>Math.max(.21,.82*h.up,1.48*h.inside,1.20*h.out))) return ['super',0];
    }
    if(shape&&pose.lock!==shape){
      const quick=shape==='jump'?both(h=>h.out>.15):
        shape==='charge'?both(h=>h.up>.20||h.estimated)&&gap>.52:
        both(h=>h.inside>.08);
      if(quick||f.time-pose.start>=115)return [shape,0];
      return;
    }
    if(both(h=>!h.estimated)){
      // Keep the two arms' shared travel even if one arrives first.
      const face=both(h=>h.x<.52&&h.y>-.02&&h.y<.56&&h.up>.21);
      if(!pose.lock&&face&&gap<.94&&both(h=>h.inside>.08))return ['shield',0];
      const lifting=both(h=>h.up>.12)&&Math.min(l.up,r.up)>.32*Math.max(l.up,r.up)
        && Math.abs(l.push-r.push)<.31;
      if(lifting||both(h=>h.out>.10)||both(h=>h.inside>.08)
        ||both(h=>h.push>.085)||both(h=>h.down>.14))return;
    }
    const dx=(f.x-origin.x)/f.width,dy=(f.y-origin.y)/f.width;
    const lean=f.lean!=null&&origin.lean!=null?f.lean-origin.lean:0;
    const roll=f.roll-origin.roll;
    const recent=history.filter(p=>f.time-p.time<=400);
    const rising=recent.some(p=>(f.y-p.y)/f.width>.155 && (p.head==null || f.head==null || (f.head-p.head)/f.width>.10));
    if(dy>.13 && rising) return ['jump',0];
    for(const side of [-1,1]){
      const moved=recent.some(p=>side*(f.x-p.x)/f.width>.27);
      const tilt=recent.some(p=>side*(p.roll-f.roll)>.223 || side*(f.lean-p.lean)>.30);
      if((moved&&side*dx>.29)||(tilt&&(side*lean>.28||-side*roll>.226)))
        return ['dash',side];
    }
    if(shape&&pose.lock===shape)return;
    const free=hands.filter(h=>!h.estimated&&strokes.get(h.side)?.ready!==false);
    for(const h of free){
      const prior=strokes.get(h.side)?.direction;
      if(h.inside>.47 && h.x<.07 && h.y>-.9)
        return ['punch',h.side,'hook'];
      if((h.up>.43 && h.y>.36 || h.up>.84 && h.y>.15)
         && (prior!=='down'||h.push>.23||h.y>.68))
        return ['punch',h.side,'upper'];
      // Returning after an uppercut also drops the hand. Require a new
      // forward drive to count that reversal as another attack.
      const chopping=h.down>.48 && h.confirmedDrop>.37
        && h.down>Math.max(h.out,h.inside) && h.y<-.04 && h.pull<.16;
      if(chopping && (prior!=='upper'||h.push>.22))
        return ['punch',h.side,'down'];
    }
    for(const h of free) {
      if(h.y<-.98 || h.y>.64 || h.down>.15 || h.pull>.16) continue;
      const forward=h.push>.235 && h.z>.43;
      // A level return from a cross-body sweep passes through the shoulder
      // again. Ignore that recovery unless the hand also moves towards us.
      const extending = h.inside>.19 && h.x<.31 || h.out>.19 && h.x>.73;
      const swipe=h.fast>.30 && extending && h.y<.31;
      if(forward)return ['shoot',h.side,'straight'];
      if(swipe)return ['shoot',h.side,'diagonal'];
    }
  }

  function gestures(onAction,onLevel,onPose) {
    const history=[];
    const strokes=new Map();
    let pose={},origin, pending, tracked, last={time:-Infinity}, lostAt;
    return (points,ratio,time) => {
      let prev=history.at(-1);
      if(prev && time-prev.time>260) { history.length=0; strokes.clear(); pose={}; prev=pending=null; }
      const f=sample(points,ratio,time,prev,onAction?37:22);
      if(!f){
        pending=null;
        lostAt??=time;
        if(tracked===undefined || time-lostAt>170 && tracked){
          tracked=false;
          onLevel?.(false,'正对镜头，双肩入镜');
        }
        return;
      }
      lostAt=null;
      const view=f.arms.length===2?'双手已锁定':f.arms.length===1?'让另一只手也入镜':'请让手腕入镜';
      if(tracked!==view){tracked=view;onLevel?.(true,view)}
      if(!prev)origin={...f};
      const dt=prev?time-prev.time:0;
      // Re-centre slowly as the player changes stance. A sidestep back to
      // neutral should not count as a second dodge.
      for(const key of ['x','y','lean','roll'])if(f[key]!=null){
        const offset=Math.abs(f[key]-origin[key])/(key==='x'||key==='y'?f.width:1);
        origin[key]=mix(origin[key]??f[key],f[key],1-Math.exp(-dt/(offset>.18?3400:1250)));
      }
      while(history.length && time-history[0].time>530) history.shift();
      const hit=onAction&&command(f,history,origin,last,strokes,pose);
      onPose?.(f,pose.lock==='shield'&&pose.shape==='shield');
      history.push(f);
      if(!hit){ pending=null; return; }
      const [key,side,direction]=hit;
      if(key!==pending?.key || pending.side!==side)pending={key,side,since:time};
      // Two readings reject isolated landmark spikes. Wait a little longer
      // on a diagonal to distinguish crossing the centre line (a hook).
      const wrist=f.arms.find(h=>h.side===side);
      // A mild lift/sweep with very little depth is also the first half
      // of a two-arm command. Fast, decisive blows keep their short window.
      if(direction==='upper')pending.high=Math.max(pending.high??0,wrist.y);
      const maybeLift=direction==='upper'&&pending.high<.56&&wrist.z<.45&&wrist.y>=pending.high-.05;
      const maybeOpen=direction==='diagonal'&&wrist.x<1.05&&wrist.x>0;
      if(time-pending.since<(maybeOpen||maybeLift?185:direction==='diagonal'?88:32))return;
      if(direction){
        strokes.set(side,beginStroke(wrist,direction,time));
      }else{
        if(time-last.time<(last.single?70:key==='super'&&last.key==='charge'?115:175))return;
        if(last.key===key && last.side===side && time-last.time<580)return;
        strokes.clear();
        if(key===pose.shape){pose.lock=key;pose.release=null}
      }
      last={key,side,time,single:!!direction};
      pending=null;
      onAction?.(key,{side,direction});
    };
  }

  function drawTrails(ctx,points,trails,now,iw,ih) {
    // Trails retain only 220 ms of wrist coordinates, never video frames.
    ctx.lineCap='round';
    for (const [i,trail] of trails){
      const point=points[i];
      if (!visible(point)){trail.length=0;continue;}
      while(trail.length && now-trail[0].time>220)trail.shift();
      trail.push({x:point.x*iw,y:point.y*ih,time:now});
      ctx.strokeStyle=i===15?'#ffb727':'#72d7ff';
      for(let j=1;j<trail.length;j++){
        const a=trail[j-1],b=trail[j];
        ctx.globalAlpha=.9*(1-(now-a.time)/220);
        ctx.lineWidth=2+6*ctx.globalAlpha;
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
  }

  function skeleton(ctx,points,iw,ih,color) {
    ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.lineCap = 'round';
    for (const [a,b] of [[11,12],[11,13],[12,14],[13,15],[14,16],[11,23],[12,24],[23,24]]) {
      if (!visible(points[a]) || !visible(points[b])) continue;
      ctx.beginPath(); ctx.moveTo(points[a].x*iw,points[a].y*ih); ctx.lineTo(points[b].x*iw,points[b].y*ih); ctx.stroke();
    }
    for (const i of [11,12,13,14,15,16]) {
      if (!visible(points[i])) continue;
      ctx.fillStyle = i>14 ? '#ffda24' : '#fff';
      ctx.beginPath(); ctx.arc(points[i].x*iw,points[i].y*ih, i>14 ? 6 : 4,0,2*Math.PI); ctx.fill();
    }
  }

  function draw(ctx,video,poses,trails,now) {
    const {width:w,height:h} = ctx.canvas;
    const s = Math.min(w/video.videoWidth,h/video.videoHeight);
    const iw = video.videoWidth*s, ih = video.videoHeight*s;
    ctx.save();
    ctx.fillStyle = '#091b37'; ctx.fillRect(0,0,w,h);
    ctx.translate((w+iw)/2, (h-ih)/2); ctx.scale(-1,1);
    ctx.drawImage(video,0,0,iw,ih);
    if (trails) {
      drawTrails(ctx,poses[0],trails,now,iw,ih);
      skeleton(ctx,poses[0],iw,ih,'#4bffed');
    } else {
      ctx.fillStyle='#ffffffcc';
      ctx.fillRect(iw/2-1,0,2,ih);
      if (poses[0]) skeleton(ctx,poses[0],iw,ih,'#35eaff');
      if (poses[1]) skeleton(ctx,poses[1],iw,ih,'#ff8b31');
    }
    ctx.restore();
  }

  function stop() { current?.close(); }
  const release = stream => stream?.getTracks().forEach(t=>t.stop());
  async function play({canvas,onAction,onLevel,onPose,onPair,onError} = {}) {
    stop();
    if (!navigator.mediaDevices?.getUserMedia) throw new Error(window.tutuTablet?'请更新系统的 Android System WebView 后重试。':'请用 Chrome 直接打开游戏或使用 localhost。');
    const ctx = canvas?.getContext('2d');
    const video = document.createElement('video');
    video.playsInline = true; video.muted = true;
    let stream, model, raf, timer, running, cancel;
    const cancelled = new Promise((_,reject) => { cancel=reject; });
    const session = current = {close};
    let gesture;
    session.center=()=>{gesture=onPair?pairTracker():gestures(onAction,onLevel,onPose)};
    session.center();
    const trails = [[15,[]],[16,[]]];
    let lastFrame = -1, lastRun = -Infinity, fresh;
    function close() {
      if (current !== session) return;
      current = undefined;
      window.removeEventListener('pagehide', stop);
      cancelAnimationFrame(raf);
      clearInterval(timer);
      release(stream);
      video.pause(); video.srcObject = null;
      ctx?.clearRect(0,0,canvas.width,canvas.height);
      if (!running) cancel(new Error('已取消体感。'));
      model?.close();
    }
    function fail() {
      if (current !== session) return;
      close();
      if (running) onError?.('摄像头或识别已中断，请重新开启体感。');
    }
    async function frame(now) {
      if (current !== session) return;
      if (video.readyState >= 2 && lastFrame !== video.currentTime && now-lastRun >= 40) {
        lastFrame = video.currentTime; lastRun = now;
        try {
          const landmarks = await model.detect(video,now);
          if (current !== session) return;
          fresh = performance.now();
          const ratio=video.videoHeight/video.videoWidth;
          if (onPair) {
            const {poses,frames}=gesture(landmarks,ratio,now);
            if (ctx) draw(ctx,video,poses,null,now);
            onPair(frames,now);
          } else {
            const points=landmarks[0]||[];
            if (ctx) draw(ctx,video,[points],trails,now);
            gesture(points,ratio,now);
          }
        } catch (_) { fail(); return; }
      }
      if (current === session) raf = requestAnimationFrame(frame);
    }
    window.addEventListener('pagehide',stop);
    try {
      const camera = navigator.mediaDevices.getUserMedia({
        audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}}
      }).then(async result => {
        if (current !== session) return release(result);
        stream = result;
        stream.getVideoTracks()[0].onended = fail;
        video.srcObject = stream;
        await video.play();
      });
      const init = engine(onPair?2:1).then(result => {
        if (current !== session) return result.close();
        model = result;
      });
      await Promise.race([Promise.all([camera,init]),cancelled]);
      if (current !== session) throw new Error('已取消体感。');
      running = true;
      fresh = performance.now();
      timer = setInterval(() => {
        if (document.hidden) fresh = performance.now();
        if (performance.now()-fresh > 5000) fail();
      }, 1000);
      raf = requestAnimationFrame(frame);
    } catch (e) {
      close();
      if(window.tutuTablet&&e?.name==='NotAllowedError')throw new Error('相机权限未开启，请在应用权限中允许相机。');
      const messages = {
        NotAllowedError:'请允许浏览器使用摄像头，或改用按键。',
        NotFoundError:'未找到摄像头，请检查连接。',
        NotReadableError:'摄像头无法使用，请关闭其他占用摄像头的应用。'
      };
      throw new Error(messages[e?.name] || (/[\u4e00-\u9fff]/.test(e?.message) ? e.message : window.tutuTablet?'体感初始化失败，请更新系统 WebView 或重启应用。':'体感启动失败，请尝试新版 Chrome。'));
    }
  }
  window.Motion = {play,stop};
  window.Motion.center=()=>current?.center();
})();
