import {createServer} from 'node:http';
import {readFile, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join, extname} from 'node:path';
import assert from 'node:assert/strict';

const profile = await mkdtemp(join(tmpdir(), 'suricate-browser-'));
console.log('Starting local browser check');
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    const content = await readFile(join(process.cwd(), 'public', path === '/' ? 'index.html' : path));
    res.setHeader('Content-Type', ({'.html':'text/html', '.css':'text/css', '.js':'application/javascript', '.svg':'image/svg+xml', '.jpg':'image/jpeg'})[extname(path)] || 'application/octet-stream');
    res.end(content);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--user-data-dir=' + profile, 'about:blank'], {windowsHide: true, stdio:['ignore','ignore','pipe']});
let ws;
try {
  const endpoint = await new Promise((resolve, reject) => {
    let output = '';
    const timeout = setTimeout(() => reject(new Error('Chrome startup timed out: ' + output)), 20000);
    chrome.on('error', reject);
    chrome.stderr.on('data', chunk => { output += chunk; const match = output.match(/DevTools listening on (ws:\/\/\S+)/); if (match) { clearTimeout(timeout); resolve(match[1]); } });
  });
  const debug = new URL(endpoint);
  console.log('Chrome ready');
  const pages = await (await fetch('http://' + debug.host + '/json/list', {signal:AbortSignal.timeout(10000)})).json();
  ws = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve,reject) => { ws.addEventListener('open', resolve, {once:true}); ws.addEventListener('error', reject, {once:true}); });
  console.log('Browser connected');
  let nextId = 0;
  const pending = new Map();
  ws.addEventListener('message', event => { const message = JSON.parse(event.data); if (message.id) { const {resolve,reject} = pending.get(message.id); pending.delete(message.id); message.error ? reject(message.error) : resolve(message.result); } });
  const call = (method, params = {}) => new Promise((resolve,reject) => { const id = ++nextId; const timeout = setTimeout(()=>reject(new Error(method + ' timed out')),15000); pending.set(id,{resolve:value=>{clearTimeout(timeout);resolve(value)},reject:error=>{clearTimeout(timeout);reject(error)}}); ws.send(JSON.stringify({id,method,params})); });
  const evaluate = async expression => {
    const result = await call('Runtime.evaluate', {expression,returnByValue:true});
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  await call('Page.enable');
  const url = 'http://127.0.0.1:' + server.address().port + '/staff.html';
  await call('Page.navigate', {url});
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await evaluate('document.readyState === "complete"')) break;
    await new Promise(resolve => setTimeout(resolve,100));
  }
  for (const [width, height, columns] of [[1280,900,3],[800,1024,2],[390,844,1]]) {
    await call('Emulation.setDeviceMetricsOverride', {width,height,deviceScaleFactor:1,mobile:false});
    const result = await evaluate(`(() => { const grids = [...document.querySelectorAll('.staff-grid')]; const photo = document.querySelector('.staff-photo').getBoundingClientRect(); return {columns:grids.map(grid=>getComputedStyle(grid).gridTemplateColumns.split(' ').length), count:document.querySelectorAll('.staff-card').length, overflow:document.documentElement.scrollWidth>innerWidth, square:Math.abs(photo.width-photo.height)<1}; })()`);
    assert.deepEqual(result.columns, Array(6).fill(columns));
    assert.equal(result.count,12); assert.equal(result.overflow,false); assert.equal(result.square,true);
    console.log(width + 'px: ' + columns + ' columns, 12 visible cards, square photos, no overflow');
  }
  await evaluate(`document.querySelector('.staff-socials a').focus()`);
  await call('Input.dispatchKeyEvent', {type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  await call('Input.dispatchKeyEvent', {type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  const focus = await evaluate(`({second:document.activeElement===document.querySelectorAll('.staff-socials a')[1], outline:getComputedStyle(document.activeElement).outlineWidth})`);
  assert.equal(focus.second,true); assert.equal(focus.outline,'3px');
  await evaluate(`document.querySelector('.menu-toggle').click()`);
  assert.equal(await evaluate(`document.querySelector('.menu-toggle').getAttribute('aria-expanded')`),'true');
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('#navigation')).display`),'flex');
  await call('Input.dispatchKeyEvent', {type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  assert.equal(await evaluate(`document.querySelector('.menu-toggle').getAttribute('aria-expanded')`),'false');
  assert.equal(await evaluate(`document.activeElement.className`),'menu-toggle');
  await evaluate(`document.querySelector('.menu-toggle').click(); document.querySelector('#navigation a').addEventListener('click',event=>event.preventDefault()); document.querySelector('#navigation a').click()`);
  assert.equal(await evaluate(`document.querySelector('.menu-toggle').getAttribute('aria-expanded')`),'false');
  console.log('Keyboard Tab focus and outline, mobile menu toggle, Escape focus return, and link close passed');
  await call('Emulation.setScriptExecutionDisabled', {value:true});
  await call('Page.navigate', {url:url+'?nojs'});
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await evaluate('document.readyState === "complete" && document.querySelectorAll(".staff-card").length === 12')) break;
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  assert.equal(await evaluate(`document.querySelectorAll('.staff-card').length`),12);
  assert.equal(await evaluate(`[...document.querySelectorAll('.staff-card')].every(card=>card.getBoundingClientRect().height>0)`),true);
  console.log('JavaScript disabled: all 12 profiles remain visible');
  const screenshot = await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  const screenshotPath = join(tmpdir(),'suricate-staff-mobile.png');
  await writeFile(screenshotPath, Buffer.from(screenshot.data,'base64'));
  console.log('Screenshot: ' + screenshotPath);
} finally {
  ws?.close(); chrome.kill(); server.close();
  await new Promise(resolve=>setTimeout(resolve,500));
  await rm(profile,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
