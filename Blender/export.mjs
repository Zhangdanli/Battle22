// node Blender/export.mjs [path/to/Blender] [--portraits]
// Sample the same pose that was used to build the editable character scenes.
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const require=createRequire(import.meta.url);
const dir=fileURLToPath(new URL('.',import.meta.url));
global.window=global;
global.THREE=require('../vendor/three.min.js');
require('../src/hero3d.js');
require('../src/monster3d.js');
require('../src/blenderActors.js');
const rigs=Array.from({length:12},(_,i)=>{
  const actor=i<6?createHero3D(i):createMonster3D(i-6);
  actor.update({time:[.6,.06,.44,.25,.33,.5,.5,.05,.4,.2,.24,.1][i]});
  actor.root.rotation.y=[-.34,-.29,-.24,-.28,-.26,-.085,.16,.06,.14,.14,.13,.06][i];
  actor.root.updateMatrixWorld(true);
  const groups=BlenderActors.joints(actor.root);
  const plasma=groups.flatMap(g=>g.children).find(o=>o.material?.name==='plasma');
  return {joints:groups.map(g=>({world:g.matrixWorld.elements,count:g.children.filter(o=>o.isMesh).length})),
    plasma:plasma?.material.color.getHexString()};
});
const tmp=mkdtempSync(join(tmpdir(),'battle22-'));
try{
  const path=join(tmp,'bind.json');
  writeFileSync(path,JSON.stringify(rigs));
  const bin=process.argv.slice(2).find(a=>!a.startsWith('--'))||
    (process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender');
  const result=spawnSync(bin,['-b',join(dir,'图图大作战-全角色.blend'),'--python-exit-code','1',
    '-P',join(dir,'export.py'),'--',path,...(process.argv.includes('--portraits')?['--portraits']:[])],{stdio:'inherit'});
  if(result.error)throw result.error;
  process.exitCode=result.status??1;
}finally{rmSync(tmp,{recursive:true})}
