// 월급날 아침·장중에 창이 숨은 채 흘렀을 때 나오는 알림 글 전부(소문·움직임·상한가·월급·결산)를 모아 본다.
//   node tests/notify-payday.mjs
import { launch, sleep, startPreview } from './lib/chrome.mjs';
const srv = await startPreview(4180);
const c = await launch();
const stub = `
window.__notes=[];window.__hour=12;window.__hidden=true;
class N{constructor(t,o){window.__notes.push({title:t,body:o&&o.body})} static get permission(){return 'granted'} static requestPermission(){return Promise.resolve('granted')}}
window.Notification=N;
Object.defineProperty(document,'hidden',{get:()=>window.__hidden,configurable:true});
Date.prototype.getHours=function(){return window.__hour};
`;
try {
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: stub });
  for (const h of ['#0700-d7-hold-notify-x60-still', '#0900-d3-hold-notify-x60-still']) {
    await c.goto(`${srv.base}${h}`);
    await c.eval('window.__hour=12');
    await c.clickExact('받을래요');
    await sleep(20_000);
    const notes = await c.eval('window.__notes');
    console.log(`\n${h}: ${notes.length}개`);
    for (const n of notes) console.log(`  title=${n.title} | ${n.body}`);
  }
} finally { c.close(); srv.stop(); }
