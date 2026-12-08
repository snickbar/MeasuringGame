const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8');
const catalog=source.slice(source.indexOf('  const HOME_SCREENS = ['),source.indexOf('  const ownsHomeScreen ='));
const preview=source.slice(source.indexOf('  function openHomePreview(h)'),source.indexOf('  function renderHomeRows(container)'));
const shell=source.slice(source.indexOf('  function cosmPreviewShell(title, bodyNode)'),source.indexOf('  function openBackgroundPreview(id, label)'));
const css=source.slice(source.indexOf('  #cosm-pv-overlay {'),source.indexOf('  .cosm-pv-bg .mk-q'));
const expected={ants:'anim/home-art/home-thumbs/ants.webp',town:'anim/home-art/home-thumbs/town.webp',corgi:'anim/home-art/home-thumbs/corgi.webp',wheels:'anim/home-art/home-thumbs/wheels.webp','toy-box':'anim/home-art/home-thumbs/toy-box.webp',giraffe:'anim/home-art/home-thumbs/giraffe.webp',underwater:'anim/home-art/home-thumbs/underwater.webp',snacks:'anim/home-art/home-thumbs/snacks.webp',penguin:'anim/home-art/home-thumbs/penguin.webp','make-believe':'anim/home-art/home-thumbs/make-believe.webp',cactus:'anim/home-art/home-thumbs/cactus.webp',space:'anim/home-art/home-thumbs/space.webp'};
expected['cat-room']='anim/home-art/home-thumbs/cat-room.webp';
expected.games='anim/home-art/home-thumbs/games.webp';
expected.house='anim/home-art/home-thumbs/house.webp';
expected.dragon='anim/home-art/home-thumbs/dragon.webp';
expected['holiday-mix']='anim/home-art/home-thumbs/holiday-mix.webp';
expected.sunflower='anim/home-art/home-thumbs/sunflower.webp';
expected.lighthouse='anim/home-art/home-thumbs/lighthouse.webp';
expected['birds-bugs']='anim/home-art/home-thumbs/birds-bugs.webp';
const packaged=new Set(require('./production-files.cjs').list());
for(const file of Object.values(expected))assert(packaged.has(file),'preview is included in website and phone updates');
assert(!/src="\$\{(?:home|h)\.file\}"/.test(source),'Home image thumbnails use the shared preview selector');
assert(source.includes('image:homePreviewFile(home),wide:true'),'unlock previews use refreshed art');
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><style>body{margin:0}${css}</style><script>${catalog}${preview}${shell}window.ready=true;window.showHome=id=>openHomePreview(homeScreenOf(id));window.homeFiles=()=>HOME_SCREENS.map(h=>({id:h.id,file:homePreviewFile(h),original:h.file}));</script>`;
runFixture({html,widths:[320,390,430],height:840,out:'output/home-preview-dialogs',check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<100&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));
 const files=await evaluate('homeFiles()');assert.equal(files.length,25);
 for(const home of files)assert.equal(home.file,expected[home.id]||home.original,'untouched Home scenes retain their preview');
 for(const [id,file]of Object.entries(expected)){
  await evaluate(`showHome('${id}')`);
  const result=await evaluate(`(async()=>{const bg=document.querySelector('.cosm-pv-bg'),url=bg.style.backgroundImage.slice(5,-2),im=new Image();im.src=url;await im.decode();const card=document.querySelector('.cosm-pv-card').getBoundingClientRect(),box=bg.getBoundingClientRect();return{boxW:box.width,boxH:box.height,boxInCard:box.left>=card.left&&box.right<=card.right,url:im.src,width:im.naturalWidth,height:im.naturalHeight,inside:card.left>=0&&card.right<=innerWidth&&card.top>=0&&card.bottom<=innerHeight,close:document.querySelector('.cosm-pv-btns button').textContent}})()`);
  assert(result.url.endsWith('/'+file));assert([600,854].includes(result.width),'Current and optimized preview widths are supported');assert(Math.abs(result.height/result.width-1844/854)<.003,'Preview keeps the tall Home aspect ratio');assert(result.inside);assert(Math.abs(result.boxW/result.boxH-854/1844)<.01,id+' at '+width+': the preview box has the picture own shape, so nothing is cropped ('+result.boxW+'x'+result.boxH+')');assert(result.boxInCard,'the box stays inside the dialog');assert(result.boxH>=Math.min(840-190,500)-2||result.boxH>=380,'the picture is shown large');assert.equal(result.close,'Close');
  if(width===390)await screenshot(id+'.png');
  await evaluate("document.querySelector('.cosm-pv-btns button').click()");assert(await evaluate("!document.getElementById('cosm-pv-overlay')"),'preview closes normally');
 }
 console.log('PASS twenty current Home previews, dialog fit, close behavior and remaining 5 fallbacks',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
