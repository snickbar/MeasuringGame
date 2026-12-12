// Which Chrome the browser tests launch: CHROME_PATH if set, the installed Chrome on Windows, otherwise Playwright's Chromium
// (so the same tests also run on Linux/cloud machines). Chromium on Linux running as root also needs --no-sandbox (see chromeArgs).
const fs=require('fs');
function chromePath(){
  if(process.env.CHROME_PATH)return process.env.CHROME_PATH;
  if(process.platform==='win32')return 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  try{const p=require(require.resolve('playwright',{paths:[process.cwd(),'/usr/lib/node_modules','/usr/local/lib/node_modules']})).chromium.executablePath();if(fs.existsSync(p))return p;}catch{}
  for(const p of ['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'])if(fs.existsSync(p))return p;
  return 'chrome';
}
const extra=process.platform!=='win32'&&process.getuid&&process.getuid()===0?['--no-sandbox']:[];
module.exports={path:chromePath(),args:extra};
