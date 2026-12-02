import fs from 'node:fs';
import vm from 'node:vm';
import {entryKindFor} from '../anim/entry-styles.mjs';
const root=new URL('../',import.meta.url), html=fs.readFileSync(new URL('index.html',root),'utf8');
const array=name=>'const '+name+' = '+html.match(new RegExp('const '+name+' = (\\[[\\s\\S]*?\\n  \\]);'))[1]+';';
const start=html.indexOf('  const MEASUREMENT_GROUPS = {'), end=html.indexOf('\n',html.indexOf('  const OBJECT_BY_ID = ',start));
const sandbox={};
vm.runInNewContext([array('OBJECTS'),html.slice(html.indexOf('  const BATCH3_DEFS = ['),html.indexOf('  const RELATIVE_MIN_RATIO =')),
  array('HOLIDAY_OBJECT_DEFS'),array('FANTASY_OBJECT_DEFS'),
  'const HOLIDAY_OBJECTS=HOLIDAY_OBJECT_DEFS.map(d=>({id:d[1],name:d[2],plural:d[3],mm:d[4],pack:d[0]}));',
  'const FANTASY_OBJECTS=[];',html.slice(start,end),
  'globalThis.result={objects:ALL_OBJECTS,types:MEASUREMENT_TYPES,definite:[...MEASUREMENT_DEFINITE_IDS]};'
].join('\n'),sandbox,{timeout:2000});
const engine=fs.readFileSync(new URL('anim/stack-anim.js',root),'utf8');
const poses={};
vm.runInNewContext(fs.readFileSync(new URL('anim/orient-data.js',root),'utf8').replace('export const ORIENT','const ORIENT')+'\nglobalThis.orient=ORIENT;\n'+engine.match(/const MOTION = \{[\s\S]*?\n\};/)[0]+'\nglobalThis.motion=MOTION;',poses);
const objects=JSON.parse(JSON.stringify(sandbox.result.objects)).filter(o=>fs.existsSync(new URL('items/'+o.id+'.webp',root))).map(o=>{
  const pose=poses.orient[o.id]||{leanL:'ccw',leanR:'cw'}, saved=poses.motion[o.id], leanL=['cw','ccw'].includes(pose.leanL), leanR=['cw','ccw'].includes(pose.leanR);
  return {...o,timing:{leanL,leanR,styled:entryKindFor(o,typeof saved==='string'?saved:saved?.small||'slide',leanL)!=='slide'}};
});
const constants=engine.slice(engine.indexOf('const PLAYBACK_TIME_SCALE ='),engine.indexOf('const PAN_PX ='));
const timeline=engine.slice(engine.indexOf('function timelineFor('),engine.indexOf('\nexport function animationDuration'));
fs.writeFileSync(new URL('functions/reveal-timing.mjs',root),'// Generated from the game reveal engine; do not edit.\n'+constants+'\n'+timeline+'\nexport const animationMs=(a,b)=>Math.ceil(timelineFor(b.mm/a.mm,b.timing.leanR,a.timing.leanL,a.timing.styled).tEnd*PLAYBACK_TIME_SCALE*1000);\n');
fs.writeFileSync(new URL('functions/catalog.json',root),JSON.stringify({...sandbox.result,objects},null,2)+'\n');
// Public cosmetics use the same IDs as the installed game, never arbitrary URLs.
const avatarIds=[...html.matchAll(/\bid:\s*["']([\w-]+)["'][^\n]*\b(?:img|image):\s*["']avatars\//g)].map(m=>m[1]);
const fallback=fs.readdirSync(new URL('avatars/',root)).filter(f=>f.endsWith('.webp')&&!f.includes('-')).map(f=>f.slice(0,-5));
fs.writeFileSync(new URL('functions/avatar-ids.json',root),JSON.stringify([...new Set([...avatarIds,...fallback])])+'\n');
console.log('Public Party catalog:',objects.length,'objects; no fantasy unlocks.');
const rx={}; vm.runInNewContext(html.match(/const REACTIONS = \{[\s\S]*?\n  \};/)[0]+'\nglobalThis.keys=Object.keys(REACTIONS)',rx);
fs.writeFileSync(new URL('functions/reactions.json',root),JSON.stringify(rx.keys)+'\n');
