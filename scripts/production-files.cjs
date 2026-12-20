// Only runtime files ship. Review tools and original alternatives remain in the
// repository and can still be served by the local development server.
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..');
const DIRS=['icons','avatars','sfx','items','anim','backgrounds','monthly'];
const FILES=['index.html','manifest.json','sw.js','privacy.html','icon-192.png','icon-512.png','og-image.jpg','robots.txt','sitemap.xml','app-ads.txt','home-make-believe.webp','home-holiday-mix.webp','home-cat-room.webp','home-jungle.webp','home-gadgets.webp','home-retro.webp','home-bedroom.webp','home-wild.webp','home-birds-bugs.webp',
 'home-sunflower.webp','home-corgi.webp','home-cactus.webp','home-penguin.webp','home-lighthouse.webp','home-watermelon.webp','home-games.webp','home-house.webp','home-wheels.webp','home-giraffe.webp','home-dragon.webp','home-space.webp','home-snacks.webp','home-town.webp','home-underwater.webp','home-toy-box.webp'];
const DEV_DIRS=['anim/sound-options/','anim/sound-suspense/','anim/artwork-candidates-2026-10-22-v3/'];
const UNUSED_SCENERY=new Set(['anim/scenery/indoor-wall.png','anim/scenery/kitchen.png','anim/scenery/wall-picture.png']);
// Retired versions stay available to artists in the repository, but never enter installs or updates.
const RETIRED_ART=new Set(require('./retired-runtime-art.json'));
const RETIRED_MASCOT_ART=new Set([...['body','arm-left','arm-right','chips','faces','gold'].map(n=>`icons/mascot-poses/pig-rig-v25/${n}.webp`),'anim/mode-mascots/quick-robot-idle-sheet.webp',...['elephant','mouse'].map(a=>`icons/mascot-poses/wb-${a}-choice-v2.webp`),
 'icons/mascot-poses/ant-motion.webp','icons/mascot-poses/pig-motion.webp',
 'icons/mascot-poses/ant-motion-v4.webp',
 ...['step-one','step-two','drawn-cheer','drawn-reactions','drawn-idles'].map(id=>`anim/mode-mascots/classic-ant-${id}.webp`),
 'anim/mode-mascots/quick-robot-idle-v2.webp','anim/mode-mascots/quick-robot-react-idle.webp','anim/mode-mascots/quick-robot-react-v4.webp',
 'anim/mode-mascots/quick-robot-react-v6.webp','anim/mode-mascots/quick-robot-react-v7.webp','anim/mode-mascots/quick-robot-acting.webp',
 'anim/mode-mascots/quick-robot-landing.webp','anim/mode-mascots/quick-robot-airborne.webp',
 ...['teamworlds','hlbird','hlshark'].map(id=>`icons/mascot-poses/${id}-motion.webp`),
 ...['win-jump','win-confetti','win-dance','soso-shrug','soso-scratch','soso-meh','lose-slump','lose-spring','lose-sink'].map(id=>`anim/mode-mascots/quick-robot-react-${id}.webp`)]);
// Superseded pose banks stay in source; only the active drawings ship.
const RETIRED_HOME_POSES=new Set(['anim/home-art/stories/picnic-basket-v2.webp','anim/home-art/plate-holiday-seasons-v1.webp','anim/home-art/plate-holiday-mix.webp','anim/home-art/top/dragon-wings.webp','anim/home-art/top/dragon-eyes-open.webp',...Array.from({length:4},(_,i)=>`anim/home-art/top/dragon-fx0-${i}.webp`),...Array.from({length:3},(_,i)=>`anim/home-art/top/dragon-fx1-${i}.webp`),'anim/home-art/stories/kitchen-freezer-interior-v1.webp',...Array.from({length:4},(_,i)=>`anim/home-art/top/house-fx0-${i}.webp`),...['bowl','lid-outer','lid-inner'].map(n=>`anim/home-art/stories/beach-oyster-${n}-v3.webp`),...['bowl','lid-outer','lid-inner'].map(n=>`anim/home-art/stories/beach-oyster-${n}-v1.webp`),'anim/home-art/refined/layers-blocks.webp','anim/home-art/top/games-top-slice.webp','anim/home-art/top/sunflower-wings.webp','anim/home-art/stories/garden-snail-v1.webp','anim/home-art/stories/garden-lady-body-v2.webp',...Array.from({length:8},(_,i)=>`anim/home-art/stories/lighthouse-chest-v3-${i}.webp`),
 ...Array.from({length:14},(_,i)=>`anim/home-art/home-birds-bugs/flamingo-wing-v3-${i}.webp`),
 ...Array.from({length:8},(_,i)=>`anim/home-art/home-birds-bugs/flamingo-leg-v3-${i}.webp`),
 ...['flamingo-2.webp','flamingo-up.webp','flamingo-leg-between-v4.webp','flamingo-wing-between-v4.webp'].map(f=>'anim/home-art/home-birds-bugs/'+f),
 'anim/home-art/home-birds-bugs/flamingo-body-v3.webp','anim/home-art/home-birds-bugs/flamingo-standing-leg-v3.webp']);
const isDevModule=p=>p.startsWith('anim/')&&/(?:^|\/)(?:artwork-comparison|avatar-tier-(?:review|choices)|cutout-review|object-review|mode-identity-mockups|scenery-(?:gallery|objects|object-data)|sound-(?:options|review|suspense))/.test(p);
const runtimeTexts=[fs.readFileSync(path.join(ROOT,'index.html'),'utf8')];
for(const entry of fs.readdirSync(path.join(ROOT,'anim'),{withFileTypes:true}))if(entry.isFile()&&/\.(?:mjs|js|css)$/.test(entry.name)&&!isDevModule('anim/'+entry.name))runtimeTexts.push(fs.readFileSync(path.join(ROOT,'anim',entry.name),'utf8'));
const SOUNDS=new Set([...runtimeTexts.join('\n').matchAll(/["'`](sfx\/[\w./-]+)["'`]/g)].map(m=>m[1]));
function include(relative){
 const p=relative.replaceAll('\\','/');
 if(p==='anim/fonts/OFL.txt')return true; // Redistributed fonts retain their license.
 if(DEV_DIRS.some(d=>p.startsWith(d))||UNUSED_SCENERY.has(p)||RETIRED_ART.has(p)||RETIRED_HOME_POSES.has(p)||RETIRED_MASCOT_ART.has(p)||isDevModule(p))return false;
 if(p.startsWith('anim/')&&/\.(?:html|json|md|txt)$/.test(p))return false;
 if(p.startsWith('sfx/')&&!SOUNDS.has(p))return false;
 return !/\.(?:md|txt)$/.test(p);
}
function list(){const files=FILES.filter(p=>fs.existsSync(path.join(ROOT,p)));function walk(dir){for(const e of fs.readdirSync(path.join(ROOT,dir),{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory()){if(!DEV_DIRS.includes(p+'/'))walk(p);}else if(include(p))files.push(p);}}for(const dir of DIRS)walk(dir);if(fs.existsSync(path.join(ROOT,'.well-known')))walk('.well-known');return files.sort();}
module.exports={ROOT,FILES,DIRS,include,list,SOUNDS};
