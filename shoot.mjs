// shoot.mjs — screenshot helper: headless Chromium via CDP, no dependencies.
// Usage: node shoot.mjs <url> <out.jpg> [jpeg-quality]
import { spawn } from 'node:child_process';
import { writeFileSync, statSync } from 'node:fs';

const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const [, , url, outPath, qualityArg] = process.argv;
if (!url || !outPath) { console.error('usage: node shoot.mjs <url> <out.jpg> [quality]'); process.exit(2); }
const quality = qualityArg ? Number(qualityArg) : 86;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--window-size=1280,720', '--remote-debugging-port=9341', 'about:blank',
], { stdio: 'ignore' });

let target = null;
for (let i = 0; i < 60 && !target; i++) {
  await sleep(200);
  try {
    const list = await (await fetch('http://127.0.0.1:9341/json/list')).json();
    target = list.find((t) => t.type === 'page');
  } catch { /* chrome not up yet */ }
}
if (!target) { console.error('no CDP target'); chrome.kill(); process.exit(1); }

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let id = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
};
const send = (method, params = {}) => new Promise((resolve) => {
  const mid = ++id;
  pending.set(mid, resolve);
  ws.send(JSON.stringify({ id: mid, method, params }));
});

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });

let ready = false;
for (let i = 0; i < 60; i++) {
  await sleep(250);
  const r = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
  if (r.result?.result?.value === true) { ready = true; break; }
}
if (!ready) console.error('WARNING: __shotReady never became true; capturing anyway');
await sleep(200);
const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality });
const data = shot.result?.data;
if (!data) { console.error('capture failed'); chrome.kill(); process.exit(1); }
writeFileSync(outPath, Buffer.from(data, 'base64'));
console.log('wrote', outPath, statSync(outPath).size, 'bytes');
ws.close();
chrome.kill();
process.exit(0);
