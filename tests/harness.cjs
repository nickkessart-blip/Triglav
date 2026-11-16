const http = require('http');
const fs = require('fs');
const path = require('path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
async function launchGame() {
  const missing = [], errors = [], warnings = [];
  const server = http.createServer((req,res)=>{
    let p = path.resolve(root, '.'+decodeURIComponent(req.url.split('?')[0]));
    if(!p.startsWith(root+path.sep) && p!==root) { res.writeHead(403);res.end();return; }
    if(fs.existsSync(p) && fs.statSync(p).isDirectory()) p=path.join(p,'index.html');
    if(!fs.existsSync(p)){missing.push(req.url);res.writeHead(404);res.end('missing');return;}
    const mime={'.css':'text/css','.ogg':'audio/ogg','.js':'application/javascript','.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.woff2':'font/woff2'}[path.extname(p)] || 'application/octet-stream';
    res.setHeader('Content-Type',mime);res.setHeader('Cache-Control','no-store');fs.createReadStream(p).pipe(res);
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser = await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',e=>{errors.push(e.stack||e.message||String(e));console.log('BROWSER_ERROR',e.message||String(e));});
  page.on('console',m=>{if(m.type()==='warning'||m.type()==='error')warnings.push(m.text());});
  const base=`http://127.0.0.1:${server.address().port}`;
  await page.goto(base);await page.waitForFunction(()=>window.GAME && GAME.scene.isActive('title'),null,{timeout:20000});
  const close=async()=>{await browser.close();await new Promise(r=>server.close(r));};
  return {page,browser,server,base,missing,errors,warnings,close};
}
module.exports={launchGame};
