// Run with node build.mjs to generate the standalone, offline local edition.
import {readFileSync, writeFileSync} from 'node:fs';
const local=name=>new URL(name,import.meta.url);
const source=name=>readFileSync(local(name),'utf8');
const png=name=>'data:image/png;base64,'+readFileSync(local('assets/'+name+'.png')).toString('base64');
const inline=js=>{
  if(/<\/script/i.test(js))throw new Error('Unexpected script end in bundle');
  return '<script>'+js+'</script>';
};
const assets=Object.fromEntries(['arena','ice','lava','sky','deep','orbit','meadow','sprout','stadium','sprint'].map(s=>[s,png(s)]));
const actors=Array.from({length:12},(_,i)=>(i<6?'h':'b')+i%6);
const portraits=Object.fromEntries(actors.map(id=>[id,png('portraits/'+id)]));
const voices=Object.fromEntries(actors.flatMap(id=>Array.from({length:5},(_,j)=>{
  const key=id+'-'+j;
  return [key,'data:audio/mpeg;base64,'+readFileSync(local('assets/voice/'+key+'.mp3')).toString('base64')];
})));
const license=source('vendor/NOTICE.txt')+'\n'+source('vendor/LICENSE.txt')+'\n'+source('vendor/THREE-LICENSE.txt');
const html=source('index.html')
  .replace('<script src="vendor/three.min.js"></script>',()=>inline(source('vendor/three.min.js')))
  .replace(/<link rel="stylesheet" href="(src\/[a-zA-Z0-9_/-]+\.css)">/g,(_,file)=>'<style>'+source(file)+'</style>')
  .replace(' src="assets/arena.png"','')
  .replace('assets/tutu.png',()=>png('tutu'))
  .replace(/<script src="(src\/[a-zA-Z0-9_/-]+\.js)"><\/script>/g,(_,file)=>{
    const extras=file==='src/motion.js'?'<script type="text/plain" id="vendor-notices">'+license+'</script>'+inline(source('vendor/pose.js')):'';
    const init=file==='src/dialogue.js'?inline('window.inlineArenas='+JSON.stringify(assets)+';window.inlinePortraits='+JSON.stringify(portraits)+';window.inlineVoices='+JSON.stringify(voices)+';'):'';
    return extras+init+inline(source(file));
  });
writeFileSync(local('../图图大作战.html'),html);
