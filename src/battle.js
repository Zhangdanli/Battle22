'use strict';
// All simulation clock values are seconds. Enemy moves check the response at impact.
const mechs = [
  {name:'破晓',spec:'重装炮手 · 每四炮追加双导弹',color:'#32daff',hp:140,shot:9,cost:100,blade:12,ult:'破晓星炮'},
  {name:'赤刃',spec:'近战武士 · 每三连拳挥出焰刃',color:'#ff682d',hp:123,shot:7,cost:100,blade:16,ult:'赤焰十字斩'},
  {name:'星霆',spec:'浮游雷甲 · 每三炮引发落雷',color:'#c594ff',hp:112,shot:8,cost:85,blade:13,ult:'九霄雷暴'},
  {name:'玄岳',spec:'玄武巨盾 · 格挡反震修复装甲',color:'#56ffc1',hp:150,shot:8,cost:105,blade:14,ult:'万仞天壁'},
  {name:'隼光',spec:'羽刃飞甲 · 空中开炮追加羽刃',color:'#ffda63',hp:117,shot:9,cost:95,blade:13,ult:'天隼破云'},
  {name:'冥潮',spec:'深潜猎手 · 每四击触发虹吸',color:'#22ffe3',hp:125,shot:8,cost:100,blade:14,ult:'深渊涡流'}
];
// Strike time and raw damage. The last contact is the main impact.
const finishHits=[
  [[.54,25],[.73,35],[.95,65]],           // shoulder salvos, rail cannon
  [[.48,46],[.83,48],[1.12,42]],          // cut across, return, delayed split
  [[.59,19],[.76,19],[.93,19],[1.14,56]], // three bolts then thunderclap
  [[.98,132]],                            // stone eruption
  [[.66,12],[.76,12],[.86,12],[1.04,88]], // feather volley, dive
  [[.52,14],[.69,14],[.86,14],[1.03,14],[1.24,62]] // vortex collapse
];
const bosses = [
  {name:'紫晶猎蝎',spec:'蝎尾毒针 · 双钳夹击',color:'#d881ff',hp:840,moves:['needle','spike','rush','shards','salvo','rush','spike','needle']},
  {name:'极光翼龙',spec:'振翼悬空 · 雷羽风暴',color:'#46ffe1',hp:910,moves:['dive','feathers','gale','storm','thunder','dive','feathers','storm']},
  {name:'熔核龙王',spec:'熔岩踏击 · 熔核吐息',color:'#ff7335',hp:1020,moves:['quake','meteor','ram','inferno','burst','quake','bolt','inferno']},
  {name:'荒雷剑虎',spec:'剑齿突袭 · 荒野雷网',color:'#ffbc46',hp:930,moves:['fang','spark','stalk','roar','fang','claw','spark','roar']},
  {name:'沧渊巨鲲',spec:'海啸拍岸 · 高压水柱',color:'#52cdff',hp:980,moves:['tide','sonar','column','shoal','drown','tide','shoal','column']},
  {name:'蚀日魔像',spec:'重拳碎地 · 日蚀射线',color:'#ff5c4c',hp:1080,moves:['boulder','crush','eclipse','fissure','knuckle','crush','boulder','fissure']}
];
const arenas = [['月夜都市','arena'],['极光冰原','ice'],['熔岩基地','lava'],['云海天港','sky'],['深海遗迹','deep'],['星环前哨','orbit']];
const modes = [
  {name:'标准',tip:'预警更长，适合熟悉招式',speed:.8,damage:.72,hp:.84},
  {name:'精英',tip:'三阶段强化，决胜无时限',speed:1,damage:1,hp:1},
  {name:'极限',tip:'高伤害，短预警，快节奏',speed:1.22,damage:1.22,hp:1.17}
];
const actions = {
  shield:['护盾','A','双手在胸前合拢','挡住炮弹，命中前瞬间开盾可反击','#57eeff'],
  jump:['跃升','W','双臂向两侧展开','跳过地面震波，空中开炮有加成','#64ffc1'],
  dash:['闪避','D','身体向左或右倾','避开高空重击，成功可回能','#76adff'],
  shoot:['开炮','J','单手前推或斜挥','按住连射，体感挥拳自动连发','#ffda5b'],
  punch:['拳击','K','单手横扫或上勾','贴身连打，方向键选拳路，闪避绕后','#ff8960'],
  charge:['蓄能','L','双手举过肩','积蓄能量，蓄能时受击会被打断','#a5a0ff'],
  super:['必杀','I','举起双手再下压','满能量时爆发，释放期间无敌','#ffcc58']
};
const punches={straight:'直拳',hook:'摆拳',upper:'上勾拳',down:'下劈拳',diagonal:'斜拳'};
const punchOrder=['straight','hook','diagonal','upper','down'];
const attacks = {
  // The fifth field selects a skeleton motion shared by attacks with similar timing.
  needle:['蝎尾毒针','shield',20,1.62,'bolt'],
  salvo:['三连毒刺','shield',22,1.54,'burst'],
  spike:['紫晶地刺','jump',24,1.57,'quake'],
  shards:['晶簇坠落','dash',24,1.59,'meteor'],
  rush:['双钳夹击','punch',28,1.78],
  dive:['雷翼俯冲','dash',25,1.44,'meteor'],
  feathers:['飞羽齐射','shield',24,1.48,'burst'],
  gale:['翼刃风压','jump',22,1.49,'quake'],
  thunder:['极光电球','shield',21,1.49,'bolt'],
  storm:['雷羽风暴','dash',30,1.34],
  bolt:['炽焰龙息','shield',23,1.68],
  burst:['熔岩弹幕','shield',25,1.52],
  quake:['熔岩踏击','jump',26,1.65],
  meteor:['陨火天降','dash',26,1.53],
  ram:['龙角冲撞','punch',30,1.82,'rush'],
  inferno:['熔核过载','punch',35,1.58],
  fang:['剑齿突袭','punch',27,1.62,'rush'],
  spark:['电弧獠牙','shield',22,1.46,'bolt'],
  stalk:['荒野雷网','dash',25,1.41,'storm'],
  roar:['啸声裂地','jump',23,1.55,'quake'],
  claw:['三爪裂空','shield',24,1.48,'burst'],
  tide:['海啸拍岸','jump',26,1.63,'quake'],
  sonar:['低频声波','shield',22,1.55,'bolt'],
  column:['高压水柱','dash',28,1.52,'meteor'],
  shoal:['鱼雷群袭','shield',24,1.61,'burst'],
  drown:['巨口吞流','punch',29,1.8,'rush'],
  boulder:['陨石齐射','shield',27,1.68,'burst'],
  crush:['重拳碎地','jump',26,1.62,'quake'],
  eclipse:['日蚀射线','punch',33,1.73,'inferno'],
  fissure:['天降巨岩','dash',29,1.55,'meteor'],
  knuckle:['巨像冲拳','punch',31,1.7,'rush']
};
const clamp=(v,low=0,high=1)=>Math.max(low,Math.min(high,v));
const ease=x=>x*x*(3-2*x);
const DUEL_START=60;
const PHASE_SECONDS=DUEL_START/3;
const phaseNames=['强攻','反击','超载','决胜'];
const phaseRules=['击破装甲积累优势','防御成功自动反击','巨兽提速，机甲回能增强','装甲耗尽即败'];
function matchClock(seconds){
  const t=Math.max(0,Math.floor(seconds));
  return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
}
const pick={mech:0,foe:0,map:0,diff:1};
class Match {
  constructor(camera){
    this.hero=mechs[pick.mech];this.enemy=bosses[pick.foe];this.mode=modes[pick.diff];
    this.maxHP=this.hero.hp;this.hp=this.maxHP;
    this.maxBoss=Math.round(this.enemy.hp*this.mode.hp);this.boss=this.maxBoss;
    this.speed=this.mode.speed*(camera?.84:1);this.camera=camera;
    this.en=25;this.cd={};this.fx=[];this.hits=0;this.streak=0;this.best=0;this.chain=0;
    this.phase=0;this.breaks=[0,0];this.surge=[0,0];this.phaseAt=0;
    this.baseArmor=[this.maxHP,this.maxBoss];this.rebuilt=[-10,-10];
    this.burstUntil=-1;this.dir=-1;this.sweep=0;this.entryDelay=0;this.close=false;this.facing=1;this.shift=null;this.fists=[];this.hand=0;this.tech='straight';
    this.combo=0;this.punchHits=0;this.holdStrike=0;this.lastFist=-2;this.prevKey=null;
    this.t=camera?-5:-2;this.lastCount=0;this.seq=0;
    this.rage=false;this.attack=null;this.next=1.45;this.defenses=0;this.parries=0;this.ults=0;
    this.lastHit=-10;this.hurt=-10;this.shake=0;this.wrap=0;
    this.done=false;this.shots=[];this.cast=null;this.shotN=0;
    this.start=Object.fromEntries(Object.keys(actions).map(k=>[k,-10]));
  }
  get duel(){return this.phase===3}
  // Only the duel can end the match. Earlier armour breaks count as points.
  enterPhase(index){
    this.phase=index;this.phaseAt=this.t;this.rage=index>=2;
    if(index===2)SFX.play('rage');else SFX.play('start');
    if(index===3){
      const lead=this.breaks[0]-this.breaks[1];
      this.surge=[clamp(lead,0,6)*7,clamp(-lead,0,6)*7];
      this.maxHP=Math.round(this.baseArmor[0]*(1+this.surge[0]/100));
      this.maxBoss=Math.round(this.baseArmor[1]*(1+this.surge[1]/100));
      this.hp=this.maxHP;this.boss=this.maxBoss;this.streak=0;
      this.shots=[];this.attack=null;this.next=this.t+1.45;this.fists=[];this.combo=0;this.lastFist=-2;
      this.rebuilt=[this.t,this.t];this.fx=this.fx.filter(f=>f.type==='ult')
    }
  }
  crack(who){
    if(this.duel){this.finish(who===1);return}
    const attacker=1-who;
    this.breaks[attacker]++;this.rebuilt[who]=this.t;
    if(who)this.boss=this.maxBoss;else this.hp=this.maxHP;
    const col=who?'#77efff':'#ff9a68';
    const at=who?this.pos.bossX:this.pos.x;this.word(who?'击破 +1':'装甲重启',col,at,236,36);
    this.effect('breach',.95,{x:at,y:411,color:col});
    this.shake=10;SFX.play(who?'combo':'hurt')
  }
  get age(){return name=>this.t-this.start[name]}
  get energy(){return this.en/this.hero.cost}
  // +1 means the player is on the left. Crossing behind the target is an
  // arcing dash. Both rigs face the other character even halfway through.
  get formation(){
    const tr=this.shift,u=tr?clamp((this.t-tr.t)/tr.duration):1;
    const mix=ease(u),target=this.close?187:413;
    const gap=(tr?.gap||0)*(1-mix)+this.facing*target*mix;
    const near=(tr?.near||0)*(1-mix)+Number(this.close)*mix;
    const arc=tr?Math.sin(u*Math.PI):0;
    return {gap,near,arc,sign:gap<0?-1:1,over:tr?.cross?arc:0}
  }
  setRange(close,cross=false){
    if(this.close===close&&!cross)return;
    const from=this.formation;
    this.shift={...from,t:this.t,duration:cross?.44:close?.18:.23,cross};
    this.close=close;
    if(cross)this.facing*=-1;
    if(close)this.burstUntil=-1;
  }
  get shieldTime(){return (pick.mech===3?1.32:pick.mech===0?1.13:.92)+(this.camera?.23:0)}
  get guarding(){
    return this.camera&&this.guardHeld&&this.start.shield>=0&&this.age('shield')<2.65;
  }
  get pos(){
    const a=this.age,j=clamp(a('jump')/1.02),d=clamp(a('dash')/.78);
    const {gap,near,arc,sign,over}=this.formation;
    const p=clamp((a('punch')-this.entryDelay)/.26);
    const bob=4*j*(1-j),sidestep=Math.sin(Math.PI*d)**.85;
    const live=this.camera?this.follow:null,w=live?.weight||0;
    const stride=Math.sin(this.t*1.24),walk=(33*stride+13*Math.sin(this.t*2.47))*(1-w);
    const offset=w*(live?.shift||0);
    const drift=(1-near)*(walk+this.dir*sidestep*(112-45*w)+sign*bob*55);
    const lateral=drift+offset*(119-71*near);
    // Leave room for the projected width of wings, tail and heavy armour.
    const home=sign*(1-near);
    const inset=[0,51,56,21,76,52][pick.mech]*home;
    const rear=[25,50,36,32,52,23][pick.foe]*home;
    const travel=w?clamp(lateral*sign,-85,186)*sign:lateral;
    const strike=ease(clamp((p-.14)/.25))*(1-ease(clamp((p-.51)/.49)));
    return {x:716-gap+inset+travel+near*sign*(strike*23+8*stride*(1-w)),
      y:591-105*Math.max(bob,over)-19*arc-5*sidestep,move:arc,air:Math.max(bob,over),d:sidestep,
      step:(Math.abs(Math.cos(this.t*1.24))*.58*(1-w)+(live?.step||0)*w)*(1-arc)*(1-bob),landing:clamp(1-Math.abs(a('jump')-1.02)*5),
      windup:Math.sin(clamp(p/.35)*Math.PI),strike,sign,near,bossX:716+gap-rear}
  }
  queueFist(meta={}){
    const now=this.t;
    const entry=!this.close;
    this.setRange(true);
    this.burstUntil=-1;
    this.hand=meta.side<0?0:meta.side>0?1:1-this.hand;
    this.combo=now-this.lastFist<1.05?this.combo+1:1;
    this.lastFist=now;
    this.tech=Object.hasOwn(punches,meta.direction)?meta.direction:punchOrder[(this.combo-1)%punchOrder.length];
    this.entryDelay=entry?.066:0;
    this.sweep=this.combo%3;
    // A separate impact record for each input. New strikes never replace pending ones.
    const contact=Math.max(now+.098+this.entryDelay,this.shift.t+this.shift.duration-.018);
    this.fists.push({at:contact,style:this.tech,blade:pick.mech===1&&this.combo%3===0,finisher:this.combo%5===0,air:this.pos.air>.25});
    this.holdStrike=now+.22;
  }
  landFist({style,blade,finisher,air}){
    if(this.attack?.answer==='punch'&&!this.attack.fired&&!this.attack.solved){
      this.defend('破甲打断',true);
      this.attack.fired=true;this.attack.end=this.t;this.next=this.t+1.55/this.speed;
    }
    if(this.done)return;
    const p=this.pos,dir=p.sign;
    const y=({upper:298,down:469,straight:374,hook:398,diagonal:417})[style]-p.air*54;
    const x=p.x+dir*(style==='upper'?191:222);
    this.punchHits++;
    this.damage(this.hero.blade*(finisher?1.85:1)*(air?1.35:1)+(blade?8:0),finisher,finisher?10:4,{x,y});
    if(blade)this.effect('slash',.39,{x,y,dir});
    this.effect('fist',.25,{x,y,dir,style,finisher,color:this.hero.color});
    SFX.play('impact');
  }
  energyUp(value){
    const before=this.energy;
    this.en=Math.min(this.hero.cost,this.en+Math.ceil(value*(this.phase>=2?1.35:1)));
    if(this.energy>=1&&before<1){this.effect('ready',1);SFX.play('ready')}
  }
  effect(type,duration,data={}){
    this.fx.push({type,start:this.t,duration,...data});
  }
  word(msg,color='#75faff',x=370,y=317,size=34,combo=false){this.effect('word',.85,{msg,color,x,y,size,combo})}
  gesture(k,{side=0,direction}={}){
    if(this.t<0||this.done)return false;
    if(k==='dash')this.dir=side||-1;
    if(k==='shoot'&&this.close)k='punch';
    // A raised pair of hands can always disengage, even with a full reactor.
    if(k==='charge'&&this.close){
      this.setRange(false);
      if(this.energy>=1||this.t<this.cd.charge)return 'range';
    }
    // Two hands pushing before the reactor fills still produce a useful attack.
    if(k==='super'&&this.energy<1)k='shoot';
    if(k==='shoot'){
      this.burstUntil=this.t+.69;
      this.use('shoot');
      return 'shoot'
    }
    if(this.use(k,{side,direction,motion:true}))return k;
    return false
  }
  use(k,meta={}){
    if(this.t<0||this.done||this.cd[k]>this.t)return false;
    if(this.age('super')<1.28&&k!=='punch'){
      if(this.age('super')>=.91&&['shield','jump','dash','punch'].includes(k))this.buffer=k;
      return false;
    }
    const t=this.t, a=this.age, p=this.pos;
    if(k==='super'&&this.energy<1){this.word('能量 '+Math.floor(this.energy*100)+'%','#ffd367',348,240,26);return false}
    if(k==='charge'&&this.energy>=1){this.setRange(false);this.word('能量已满','#ffda57');return false}
    if(k!=='super'&&k!=='shield'&&k!=='dash'&&k!=='jump'&&k!=='punch'&&a('charge')<.58)return false;
    if(k==='charge'&&(a('punch')<(meta.motion ? .08 : .55)||a('dash')<.6||a('jump')<.65||a('shield')<.58))return false;
    if(k==='shoot'&&(a('dash')<.35||a('shield')<.44))return false;
    const cooldown={shoot:pick.mech===0?.31:.36,
      dash:1.54,jump:1.28,charge:3.6,shield:pick.mech===3?1.4:pick.mech===0?1.36:1.6,super:1.5};
    if(k!=='punch')this.cd[k]=t+cooldown[k];
    this.start[k]=t;
    if(k==='shoot'||k==='charge'||k==='super')this.setRange(false);
    else if(k==='dash'&&this.close)this.setRange(true,true);
    if(k!=='charge'&&k!=='shoot'&&this.charging){this.charging=false;this.start.charge=-10}
    SFX.play(k);
    switch(k){
      case 'shoot':{
        this.rapid=this.t-(this.prevShot??-10)<.48;this.prevShot=this.t;const power=this.streak>=5;
        const n=++this.shotN;
        const damage=this.hero.shot*(power?1.35:1)*(p.air>.2?1.5:1);
        const rockets=pick.mech===0&&n%4===0,arc=pick.mech===2&&n%3===0,feather=pick.mech===4&&p.air>.2;
        this.shots.push({time:t,from:p.x+210*p.sign,y:p.y-180,duration:rockets?.31:.265,power,n,damage,rockets,arc,feather});
        break;
      }
      case 'punch':
        this.queueFist(meta);break;
      case 'charge':
        this.charging=true;break;
      case 'dash':case 'jump':case 'shield':
        this.effect(k,.6,{x:p.x,y:p.y});break;
      case 'super':
        this.ults++;this.en=0;this.cast={index:0,total:0,hits:finishHits[pick.mech]};this.shake=3;
        this.fx=this.fx.filter(f=>f.type!=='ult');
        for(const m of ['punch','dash','jump','shield'])this.start[m]=-10;
        this.effect('ult',2.15);break;
    }
    return true;
  }
  damage(amount,heavy=false,bonus=0,at=null){
    if(this.done)return;
    this.hits++;this.streak++;this.best=Math.max(this.streak,this.best);
    this.chain=this.t+3;this.lastHit=this.t;
    const hit=Math.round(amount);
    this.boss=Math.max(0,this.boss-hit);this.energyUp(bonus);
    this.shake=Math.max(this.shake,heavy?10:2);
    const p=this.pos,x=at?.x??(p.bossX-88*p.sign),y=at?.y??395;
    const combo=!!at?.sum;
    if(combo)this.fx=this.fx.filter(f=>f.type!=='word'||!f.combo);
    this.effect('hit',heavy?.56:.32,{x,y,heavy,color:this.hero.color,combo});
    this.word('−'+(at?.sum||hit),heavy?'#ffde69':'#fff',x-54+(this.hits%3)*52,heavy?260:310,heavy?54:36,combo);
    SFX.play(this.streak%5===0?'combo':'hit');
    if(pick.mech===5&&this.hits%4===0){
      this.energyUp(7);this.hp=Math.min(this.maxHP,this.hp+3);
      this.effect('siphon',.52,{x,y});
    }
    if(!this.boss)this.crack(1);
  }
  warn(){
    const order=this.enemy.moves;
    let key=order[this.seq++%order.length];
    if(this.phase>0){
      const pool=order.filter(k=>attacks[k][1]!==this.prevKey);
      key=pool[Math.floor(Math.random()*pool.length)]
    }
    this.prevKey=attacks[key][1];
    const [title,answer,hit,base,motion=key]=attacks[key],speed=this.speed*(this.rage?1.13:1);
    const span=base/speed;
    this.attack={key,motion,title,answer,hit,span,start:this.t,end:this.t+span,lockX:this.pos.x,lockShift:this.follow?.weight>.5?this.follow.shift:null};
    SFX.play('warning');
  }
  defend(label,perfect=false){
    const a=this.attack;
    a.solved=true;this.defenses++;this.parries+=+perfect;
    this.energyUp(perfect?23:12);
    const x=this.pos.x+99*this.pos.sign;this.word(label,perfect?'#ffe690':'#83ffe8',x,355,36);
    this.effect('parry',.52,{x,y:399,color:perfect?'#ffe453':'#4fffd9'});
    SFX.play(perfect?'parry':'block');
    if(pick.mech===3&&a.answer==='shield'&&this.age('super')>=1.36){
      this.hp=Math.min(this.maxHP,this.hp+6);
      this.effect('rampart',.52,{x,y:397});
      this.damage(20,true);
      if(this.done)return;
    }
    if(perfect||this.phase===1){
      this.damage(perfect?36:22,true);
      this.effect('returnFire',.33,{color:this.hero.color})
    }
  }
  impact(){
    const a=this.attack, age=this.age;
    a.fired=true;
    this.next=this.t+(this.rage?.82:1.24)/this.speed;
    if(a.solved||this.done)return;
    const dt=age(a.answer), grace=this.camera?.23:0;
    if(age('super')<1.36)this.defend('无敌');
    else if(a.answer==='shield'&&(this.guarding||dt<this.shieldTime))this.defend(dt<.31?'完美反击':'格挡',dt<.31);
    else if(a.answer==='jump'&&dt<.945+grace)this.defend('凌空躲避');
    else if(a.answer==='dash'&&dt<.78+grace)this.defend('残影闪避');
    else if(a.answer==='dash'&&this.camera&&a.lockShift!=null&&this.follow?.weight>.75&&
      Math.abs(a.lockShift-this.follow.shift)>.67)this.defend('移步避开');
    else if(a.answer==='punch'&&dt<.28+grace)this.defend('极限打断',true);
    else{
      const hit=Math.ceil(a.hit*this.mode.damage*(this.rage?1.15:1));
      this.hp=Math.max(0,this.hp-hit);this.streak=0;this.hurt=this.t;this.shake=13;
      this.start.charge=-10;this.charging=false;
      this.word('−'+hit,'#ff725e',this.pos.x,287,52);
      this.effect('hit',.51,{x:this.pos.x,y:410,heavy:true,color:'#ff612a'});
      SFX.play('hurt');
      if(!this.hp)this.crack(0);
    }
  }
  finish(win){
    if(!this.duel||this.t<DUEL_START||this.done)return;
    this.done=true;this.win=win;this.end=this.t;this.shots=[];
    SFX.music('off');SFX.play(win?'combo':'hurt');
    if(win)this.effect('ko',1.15,{x:this.pos.bossX,y:415,color:this.enemy.color});
  }
  step(dt,held){
    this.t+=dt;this.shake=Math.max(0,this.shake-dt*37);
    this.fx=this.fx.filter(f=>this.t-f.start<f.duration);
    if(this.done){this.wrap+=dt;return}
    if(this.t<0){
      const count=Math.ceil(-this.t);
      if(count!==this.lastCount){this.lastCount=count;SFX.play('count')}
      return;
    }
    const phase=this.t>=DUEL_START?3:Math.floor(this.t/PHASE_SECONDS);
    if(phase!==this.phase)this.enterPhase(phase);
    if(this.chain<this.t)this.streak=0;
    if(this.buffer&&this.age('super')>=1.28){this.use(this.buffer);this.buffer=null}
    if(held||this.t<this.burstUntil)this.use('shoot');
    if(this.charging&&this.age('charge')>.58){this.charging=false;
      const val=pick.mech===2?44:35;this.energyUp(val);this.word('能量 +'+val,'#75faff',this.pos.x)}
    while(this.shots.length&&this.t-this.shots[0].time>=this.shots[0].duration){
      const s=this.shots.shift();
      this.damage(s.damage+(s.rockets?5:s.arc?9:s.feather?8:0),false,4);
      if(s.arc)this.effect('arc',.32);
      if(s.rockets)this.effect('barrage',.33);
    }
    if(this.done)return;
    while(!this.done&&this.fists.length&&this.fists[0].at<=this.t)this.landFist(this.fists.shift());
    if(this.done)return;
    while(this.cast&&!this.done&&this.age('super')>=this.cast.hits[this.cast.index][0]){
      const cast=this.cast,index=cast.index++,last=cast.index===cast.hits.length;
      if(last)this.cast=null;
      SFX.play('strike'+pick.mech);
      if(pick.mech===3){
        const repair=Math.min(this.maxHP-this.hp,12);
        this.hp+=repair;
        if(repair)this.word('装甲 +'+repair,this.hero.color,this.pos.x,347,26)
      }
      const p=this.pos,dir=p.sign;
      const pull=pick.mech===5&&!last?64:0;
      cast.total+=cast.hits[index][1];
      this.damage(cast.hits[index][1],last,0,{sum:cast.total,x:p.bossX-dir*(46+pull),y:396+(index%2?50:-42)});
    }
    if(this.done)return;
    if(this.t>=this.next&&(!this.attack||this.attack.fired)&&
       (this.duel||this.t<DUEL_START-2.8))this.warn();
    const a=this.attack;
    if(a){
      if(!a.cue&&a.end-this.t<=.54){SFX.play(a.answer==='dash'?'meteor':'enemy');a.cue=true}
      if(!a.fired&&this.t>=a.end)this.impact();
      if(a.fired&&this.t-a.end>.45)this.attack=null;
    }
  }
}
