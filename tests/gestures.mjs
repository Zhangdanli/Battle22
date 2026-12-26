// Run with node tests/gestures.mjs. No browser, camera or model downloads.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../src/motion.js',import.meta.url),'utf8');
const sandbox={window:{TutuVision:true}};
runInNewContext(source.replace('window.Motion = {play,stop};','window.Motion = {gestures};'),sandbox);
const {gestures}=sandbox.window.Motion;

const idle={l:[.55,-.69,.16],r:[.55,-.69,.16],x:0,y:0,roll:0};
function frames(pose,{width=.21,cx=.5,cy=.43,ratio=.75,angle=0}) {
  const p=Array(33);
  const a=pose.roll+angle,c=Math.cos(a),s=Math.sin(a);
  function joint(x,y,z=0){
    return {x:1-cx-width*(pose.x+c*x-s*y),y:cy-width*(pose.y+s*x+c*y)/ratio,z:-z*width,visibility:.98};
  }
  p[0]=joint(0,.54);
  for(const [index,key,side] of [[11,'l',-1],[12,'r',1]]){
    p[index]=joint(side*.5,0);p[index+12]=joint(side*.4,-1.33);
    const [x,y,z]=pose[key];
    p[index+4]=joint(x*side,y,z);
  }
  return p;
}
function simulation(options={}) {
  const actions=[],levels=[],directions=[],timestamps=[];
  const observe=gestures((key,{side,direction})=>{
    actions.push(key+(side<0?'-':side>0?'+':''));
    if(direction)directions.push(direction);
    timestamps.push(time);
  },t=>levels.push(t));
  const dt=options.dt??45,ratio=options.ratio??.75;
  let prev=options.initial??idle,time=0;
  function to(changes,ms=options.speed??240) {
    const target={...prev,...changes}, n=Math.ceil(ms/dt);
    const blend=(a,b,t)=>Array.isArray(a)?a.map((v,i)=>blend(v,b[i],t)):a+t*(b-a);
    for(let i=1;i<=n;i++){
      const pose=Object.fromEntries(Object.keys(idle).map(k=>[k,blend(prev[k],target[k],i/n)]));
      observe(frames(pose,options),ratio,time+=dt);
    }
    prev=target;
  }
  function wait(ms){ to({},ms) }
  function lose(ms){for(let i=0;i<ms;i+=dt)observe([],ratio,time+=dt)}
  wait(460);
  return {to,wait,lose,actions,levels,observe,directions,timestamps};
}
const both=(x,y,z=.21)=>({l:[x,y,z],r:[x,y,z]});
const cases=[
  [{l:[.43,-.29,.74]},'shoot-'],[{r:[.52,-.68,.64]},'shoot+'],
  [{l:[1.01,-.34,.16]},'shoot-'],[{r:[.13,-.36,.16]},'shoot+'],
  [{l:[-.43,-.17,.32]},'punch-'],[{r:[.51,.84,.36]},'punch+'],
  [both(-.29,-.16),'shield'],[both(.2,-.24),'shield'],[both(.33,.29),'shield'],
  [{x:-.45},'dash-'],[{x:.42},'dash+'],[{roll:.32},'dash-'],[{roll:-.35},'dash+'],
  [{y:.26},'jump'],[both(1.19,-.39),'jump'],[both(.64,.63),'charge'],
  [both(.45,-.22,.91),'super']
];
let count=0;
const failures=[];
function check(actual,expected,label){
  count++;
  if(actual.join()!==expected.join())failures.push([label,actual.join(),expected.join()]);
}
for(const config of [
  {}, {angle:.18,width:.14,speed:145,cx:.36,cy:.38,dt:35},
  {angle:-.135,width:.29,speed:390,cx:.56,cy:.54,dt:64},
  {ratio:9/16,width:.155,angle:-.19,speed:285,dt:70}
]){
  for(const [pose,expected] of cases){
    const s=simulation(config);
    s.to(pose);s.wait(850);s.to(idle,expected==='charge'?900:config.speed);s.wait(550);
    check(s.actions,[expected],JSON.stringify([config,pose]));
  }
}
{
  const s=simulation();
  s.to(both(.75,.73));s.wait(800);s.to(both(.4,-.34),220);s.wait(400);
  check(s.actions,['charge','super'],'high to low');
}
{
  const s=simulation();
  for(let i=0;i<4;i++){
    s.to({l:[.44,-.33,.8]},130);s.wait(90);s.to({l:[.47,-.32,.28]},170);
  }
  s.wait(400);
  check(s.actions,Array(4).fill('shoot-'),'repeat short jabs');
}
{
  const s=simulation();
  for(let i=0;i<4;i++) {
    s.to({[i%2?'r':'l']:[.5,-.26,.82],[i%2?'l':'r']:[.48,-.51,.19]},190);s.wait(90);
  }
  s.wait(400);
  check(s.actions,['shoot-','shoot+','shoot-','shoot+'],'alternating jabs');
}
{
  const s=simulation();
  for(let i=0;i<30;i++){
    const v=Math.sin(i*4);
    s.to({...both(.54+.03*v,-.52+.05*v,.15+.07*v),roll:.04*v,x:.04*v,y:.02*v},45);
  }
  s.to({r:[.44,-.23,1.1]},45);s.to(idle,45);s.wait(400);
  s.lose(450);s.to({x:.57,y:.27},45);s.wait(500);
  check(s.actions,[],'jitter, one-frame spike and reacquisition');
  check(s.levels,[true,false,true],'tracking');
}

for(const [pose,expected] of [
  [both(.48,-.31,.92),'super'],[both(.15,-.25),'shield'],
  [both(.65,.79),'charge'],[both(1.21,-.36),'jump']
]) {
  for(const direction of ['l','r']){
    const s=simulation();
    const part=idle[direction].map((v,i)=>v+.46*(pose[direction][i]-v));
    s.to({[direction]:part},92);
    s.to(pose,185);
    s.wait(760);s.to(idle,800);s.wait(520);
    check(s.actions,[expected],'staggered '+expected+' '+direction);
  }
}
for(const [pose,expected] of [
  [both(.47,-.36,.86),'super'],[both(.1,-.32),'shield'],
  [both(.73,.71),'charge'],[both(1.25,-.31),'jump']
]) {
  const s=simulation();
  s.to(pose,300);
  s.wait(850);s.to(idle,880);s.wait(170);
  s.to(pose,320);s.wait(470);
  check(s.actions,[expected,expected],'repeated '+expected);
}
for(const [pose,expected] of [
  [{l:[-.48,-.61,.16]},'punch-'],[{r:[-.52,-.68,.21]},'punch+'],
  [{l:[.41,-.44,.6]},'shoot-']
]) {
  const s=simulation();s.to(pose);s.wait(660);s.to(idle);s.wait(580);
  check(s.actions,[expected],'level return '+expected);
}
// Front-facing punches. Holding a fist out or withdrawing it must not farm hits.
for(const hand of ['l','r'])for(const config of [
  {dt:40,speed:120}, {dt:46,speed:220,angle:.16}, {dt:65,speed:320,angle:-.13}
]){
  for(const [direction,end] of [
    ['straight',[.51,-.37,.94]],['hook',[-.44,-.11,.29]],
    ['upper',[.49,.76,.29]],['down',[.5,-.82,.42]],
    ['diagonal',[1.11,-.23,.17]]
  ]){
    const initial=direction==='down'?{...idle,[hand]:[.47,.17,.28]}:idle;
    const s=simulation({...config,initial});
    s.to({[hand]:end});s.wait(530);s.to(initial);s.wait(470);
    const label=direction+' '+hand+' '+config.speed;
    check(s.directions,[direction],label);
    const move=['straight','diagonal'].includes(direction)?'shoot':'punch';
    check(s.actions,[move+(hand==='l'?'-':'+')],label+' side');
  }
}
for(const dt of [40,50]){
  const s=simulation({dt});
  for(let i=0;i<8;i++){
    s.to({[i%2?'r':'l']:[.46,-.35,.95],[i%2?'l':'r']:[.52,-.49,.15]},dt*3);
  }
  s.wait(450);
  check(s.actions,Array(4).fill(['shoot-','shoot+']).flat(),'rapid alternating '+dt);
  check(s.directions,Array(8).fill('straight'),'rapid directions '+dt);
  assert.ok(s.timestamps.at(-1)-s.timestamps[0]<=dt*22);
  const single=simulation({dt});
  for(let i=0;i<6;i++){
    single.to({r:[.47,-.4,.96]},dt*3);
    single.to({r:[.54,-.43,.22]},dt*2);
  }
  single.wait(450);
  check(single.directions,Array(6).fill('straight'),'rapid single '+dt);
  assert.ok(single.timestamps.at(-1)-single.timestamps[0]<=dt*26);
  const upper=simulation({dt});
  for(let i=0;i<4;i++){
    upper.to({l:[.5,.78,.29]},dt*3);
    upper.to(idle,dt*3);
  }
  upper.wait(480);
  check(upper.directions,Array(4).fill('upper'),'uppercut recovery '+dt);
}
{
  const s=simulation({dt:40});
  s.to({r:[.49,-.42,.89]},160);
  s.to({r:[.4,-.46,.25]},120);
  s.to({r:[-.43,-.39,.29]},160);
  s.to({r:[.47,-.49,.23]},160);
  s.to({r:[.54,.89,.26]},160);
  s.to(idle,160);
  s.to({r:[1.19,-.27,.15]},200);
  s.wait(160);
  s.to(idle,180);
  check(s.directions,['straight','hook','upper','diagonal'],'one arm changing directions');
}
{
  const s=simulation({dt:40});
  s.to({l:[.55,.74,.15]},180);s.wait(240);
  s.to({l:[.5,-.72,.83]},160);s.wait(220);
  check(s.directions,['upper','down'],'downward drive after upper');
}
for(const dt of [40,50]){
  const s=simulation({dt});
  for(let i=0;i<4;i++){
    s.to({r:[-.48,-.52,.19]},dt*3);
    s.to(idle,dt*3);
  }
  s.wait(240);
  check(s.directions,Array(4).fill('hook'),'hook repeat '+dt);
}
{
  const s=simulation({dt:45});
  s.to({l:[.5,-.42,.64]},135);
  s.wait(315);
  s.to({l:[.5,-.35,1.15]},135);
  s.wait(240);
  check(s.directions,['straight','straight'],'pause then extend again');
}
{
  const s=simulation({dt:45});
  s.to({l:[.5,-.24,1.32]},660);
  s.wait(460);
  s.to(idle,230);
  s.wait(150);
  check(s.directions,['straight'],'slow extension counted once');
}
{
  const s=simulation({dt:45});
  s.to({r:[.55,.66,.26]},180);
  s.to(idle,135);
  s.wait(250);
  check(s.directions,['upper'],'quick downward release is not a chop');
}
{
  const s=simulation({dt:40,initial:{...idle,l:[.52,.14,.24]}});
  for(let i=0;i<4;i++){
    s.to({l:[.55,-.73,.31]},120);
    s.to({l:[.52,.14,.24]},120);
  }
  s.wait(240);
  check(s.directions,Array(4).fill('down'),'repeated downward stroke');
}
{
  const low={...idle,l:[.55,-1.23,.14]};
  const s=simulation({dt:45,initial:low});
  s.to({l:[.55,.74,.22]},225);s.wait(450);
  s.to(low,180);s.wait(400);
  check(s.directions,['upper'],'long-arm relaxed release');
}
{
  const s=simulation({dt:45});
  s.to({r:[.55,.95,.14]},45);s.to(idle,45);s.wait(400);
  check(s.directions,[],'vertical one-frame spike');
}
// Slow, held and asymmetric poses, above-camera wrists and mixed torso motion.
for(const [pose,k] of [[both(.18,-.28),'shield'],[both(.61,.5),'charge'],[both(.98,-.22),'jump']]){
  for(const dt of [45,72]){
    const s=simulation({dt,initial:{...idle,...pose}});
    s.wait(1700);check(s.actions,[k],'initial pose '+k+dt);
    const a=simulation({dt});
    a.to(pose,1100);a.wait(800);check(a.actions,[k],'slow '+k+dt);
    const b=simulation({dt});
    b.to({l:pose.l},225);b.to({r:pose.r},250);b.wait(900);
    check(b.actions,[k],'delayed second arm '+k+dt);
    const c=simulation({dt});
    c.to({...pose,x:.38,roll:.26},300);c.wait(720);
    check(c.actions,[k],'arm+torso '+k+dt);
  }
}
{
  const s=simulation();
  s.to({x:.265},260);s.wait(250);s.to(idle,210);s.wait(350);
  check(s.actions,[],'small shoulder shift');
}
{
  const s=simulation();
  for(let i=0;i<20;i++){
    const p=frames({...idle,...both(.6,.68)},{});
    p[13]={...p[15],y:.35};p[15].visibility=0;
    s.observe(p,.75,535+45*i);
  }
  check(s.actions,['charge'],'one lifted wrist out of frame');
}
for(const [pose,k] of [[both(.18,-.25,.64),'shield'],[both(.56,.53,.68),'charge'],[both(1.19,-.29,.55),'jump']]){
  const s=simulation();
  s.to(pose,360);s.wait(750);
  check(s.actions,[k],'wrists forward while casting '+k);
}
{
  const s=simulation();
  s.to(both(.54,.42),500);s.wait(300);s.to(both(.43,-.38),185);s.wait(400);
  check(s.actions,['charge','super'],'short downward release');
}
console.log({count,failures});
assert.equal(failures.length,0);
