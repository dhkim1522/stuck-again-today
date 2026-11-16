// mock.src.html에 글꼴·도구·장면을 끼워 넣어 한 파일짜리 시안을 만든다.
// out/mock.page.html : 아티팩트로 올리는 본문
// out/mock.html      : 브라우저에서 바로 여는 완성 문서
const fs = require('fs');
const path = require('path');
const dir = __dirname;

// 장면 오른쪽 위의 아이콘 둘 [수첩][설정] (16×16칸을 2배로 32px, 단추 52×52). 그림은 settings.src.html·게임(Notebook.tsx·Settings.tsx)과 같다.
// 시안 틀에 <!--__HUD_ICONS__-->를 두면 끼워 넣는다. 폰이 열리면(#stage.open / .full) 숨는다.
const NB = ['................', '...kkkkkkkkbkkk.', '...klllllllbllk.', '.wwwwccccccbcck.', '..ssccpppppbcck.', '...kccpqqqpbcck.', '.wwwwcpppppbcck.', '..sscccccccbcck.', '...kcccccccbcck.', '.wwwwccccccbcck.', '..sscccccccbcck.', '...kcccccccbcck.', '.wwwwccccccbcck.', '..ssdddddddbddk.', '...kkkkkrkkbkkk.', '........r.......'];
const NB_PAL = { k: '#3a1e2a', l: '#d8745a', c: '#b4523f', d: '#8a3a36', w: '#ece5d6', s: '#6e6a88', p: '#f3ead6', q: '#b8a27a', b: '#2a2550', r: '#ff6b6b' };
const GEAR = ['......lllg......', '..lg..lggh..lg..', '..hgllggggllgh..', '...lggggggggh...', '...lggggggggh...', '..lgggghhggggg..', 'llggggh..hgggglg', 'lggggh....lggggh', 'lggggh....lggggh', 'hhggggh..lgggghh', '..hggggllggggh..', '...lggggggggh...', '...lggggggggh...', '..lghhgggghhgl..', '..hh..lggh..hh..', '......hhhh......'];
const GEAR_PAL = { l: '#e2def8', g: '#a8a2dc', h: '#6258a0' };
const pxSvg = (rows, pal) => {
  const d = {};
  rows.forEach((row, y) => { for (let x = 0; x < row.length;) { const k = row[x]; let n = 1; while (row[x + n] === k) n++; if (pal[k]) d[k] = (d[k] || '') + `M${x} ${y}h${n}v1h-${n}z`; x += n; } });
  return `<svg viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true">${Object.keys(d).map((k) => `<path fill="${pal[k]}" d="${d[k]}"/>`).join('')}</svg>`;
};
const HUD_ICONS = '<style>.hicons{display:flex;gap:4px}.hicons .hic{width:52px;height:52px;background:var(--hud);display:flex;align-items:center;justify-content:center}.hicons svg{display:block;width:32px;height:32px}#stage.open .hicons,#stage.full .hicons{display:none}</style>'
  + `<div class="hicons"><span class="hic px6" role="img" aria-label="수첩">${pxSvg(NB, NB_PAL)}</span><span class="hic px6" role="img" aria-label="설정">${pxSvg(GEAR, GEAR_PAL)}</span></div>`;
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8').replace('<!--__HUD_ICONS__-->', () => HUD_ICONS);

const fonts = [['G9', 'Galmuri9'], ['G11', 'Galmuri11'], ['G11B', 'Galmuri11-Bold'], ['G14', 'Galmuri14']]
  .map(([fam, file]) => `@font-face{font-family:${fam};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, 'fonts', file + '.woff2')).toString('base64')}) format('woff2');font-display:block}`)
  .join('\n');

// 게임 자료(src/data/*.ts)를 시안에서도 그대로 읽는다 (Node가 타입 표기를 걷어 내고 읽는다)
const data = (f) => require(path.join(dir, '..', '..', 'src', 'data', f));
const ENGINE = ['engine.js', 'glyphs.js', 'kit.js'].map(read).join('\n');
const scenes = fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort().map(read).join('\n');
const variants = [
  {
    file: 'mock-stall', scene: 'officeStall', theme: '', t0: 10000,
    title: '오늘도 물렸다 회사 화장실 시안', clock: '14:10', place: '6월 12일 금 · 화장실',
    sleep: '',
    aria: '회사 화장실 칸 안(1인칭). 변기에 앉아 무릎 사이에서 두 손으로 폰을 쥐고 증권 앱을 본다. 잠근 문에는 가방이 걸려 있고 금연 딱지와 청소 점검표, 달빛증권 광고가 붙어 있다. 문 아래 틈으로 누군가의 구두가 보인다.',
  },
  {
    file: 'mock-wake', scene: 'wakeMorning', theme: '', t0: 5000,
    title: '오늘도 물렸다 아침 기상 시안', clock: '07:00', place: '6월 12일 금 · 집',
    sleep: '',
    aria: '아침, 이불 속에서 본 내 방(1인칭). 손에 든 폰에서 7시 알람이 울리고, 이불 위에 앉은 고양이가 나를 본다. 창밖은 맑은 아침 하늘과 도시이고, 책상에는 꺼진 모니터와 어젯밤의 컵라면이 그대로 있다. 주황 후드는 의자에 걸쳐 있다.',
  },
  {
    file: 'mock-subway', scene: 'morningSubway', theme: '', t0: 3000,
    title: '오늘도 물렸다 출근길 지하철 시안', clock: '08:12', place: '6월 12일 금 · 지하철',
    sleep: '',
    aria: '아침 출근길, 철교를 건너는 전철을 밖에서 나란히 따라가며 본 장면. 창 안에 출근하는 사람들이 빽빽하고, 주황 겉옷의 주인공이 서서 폰을 본다. 뒤로 아침 해에 물든 구름과 강 건너 도시가 흐르고, 강물에 전철이 비친다.',
  },
  {
    file: 'mock-office', scene: 'dayOffice', theme: '', t0: 3000,
    title: '오늘도 물렸다 회사 책상 시안', clock: '13:20', place: '6월 12일 금 · 회사',
    sleep: '',
    aria: '낮의 회사 창가 자리. 주인공이 모니터의 엑셀 앞에 앉아 있고, 모니터 옆에 몰래 세워 둔 폰에는 주식 차트가 떠 있다. 창밖으로 빌딩과 뭉게구름이 보이고, 칸막이 너머로 부장이 지나간다.',
  },
  {
    file: 'mock-office-morning', scene: 'morningOffice', theme: '', t0: 3000,
    title: '오늘도 물렸다 회사 책상 아침 시안', clock: '08:40', place: '6월 12일 금 · 회사',
    sleep: '',
    aria: '아침의 회사 창가 자리. 하늘 아래쪽이 살구빛이고 먼 도시는 안개에 잠겼다. 건너편 유리 빌딩에 아침 해가 비치고, 낮은 햇빛이 왼쪽에서 책상으로 비스듬히 든다.',
  },
  {
    file: 'mock-office-dusk', scene: 'duskOffice', theme: '', t0: 3000,
    title: '오늘도 물렸다 회사 책상 노을 시안', clock: '17:20', place: '6월 12일 금 · 회사',
    sleep: '',
    aria: '노을 지는 회사 창가 자리. 건너편 빌딩 옆으로 해가 걸려 하늘이 주황과 보라로 물들고, 빌딩 창에 불이 켜졌다. 주인공과 칸막이는 역광으로 어둡고 책상 양옆에 주황빛이 든다. 모니터의 엑셀만 환하다.',
  },
  {
    file: 'mock-clear', scene: 'nightClear', theme: '', t0: 3000,
    title: '오늘도 물렸다 맑은 저녁 시안', clock: '18:20', place: '6월 12일 금 · 퇴근길',
    sleep: '',
    aria: '맑은 저녁 퇴근길. 지평선에 노을이 남은 하늘에 초승달과 별이 떴다. 환하게 불 켜진 편의점 앞에 주인공이 봉지를 들고 서서 폰을 본다. 자판기 옆에는 고양이가 앉아 있고, 왼쪽에는 택시가 깜빡이를 켜고 서 있다.',
  },
  {
    file: 'mock-rain', scene: 'nightRain', theme: '', t0: 3000,
    title: '오늘도 물렸다 비 오는 밤 시안', clock: '19:42', place: '6월 12일 금 · 퇴근길',
    sleep: '',
    aria: '비 오는 밤 퇴근길. 환하게 불 켜진 편의점 앞에 주인공이 우산을 쓰고 봉지를 들고 서 있다. 젖은 길에 가게 불빛과 네온 간판이 비치고, 왼쪽에는 택시가 깜빡이를 켜고 서 있다.',
  },
  {
    file: 'mock-day', scene: 'dayAlley', theme: '', t0: 3000,
    title: '오늘도 물렸다 낮 골목 시안', clock: '08:12', place: '6월 12일 금 · 출근길',
    sleep: '',
    aria: '맑은 아침 출근길 언덕 골목. 짙은 파란 하늘에 뭉게구름이 피어 있고, 나무 그늘이 드리운 동네 슈퍼 앞에서 주인공이 커피를 들고 폰을 본다. 담 위에는 고양이가 앉아 있고 멀리 도시와 전철이 보인다.',
  },
  {
    file: 'mock', scene: 'homeNight', theme: '', t0: 1500,
    title: '오늘도 물렸다 도트 시안', clock: '20:35', place: '11월 13일 화 · 집',
    sleep: '  <button type="button" class="sleep px6 t11b" id="sleep">잠자기</button>',
    aria: '밤의 자취방. 창밖으로 전철이 지나가고, 주인공이 책상에 앉아 주식 차트를 보고 있다. 스탠드 불빛 아래 고양이가 방석에서 잔다.',
  },
  {
    file: 'mock-morning', scene: 'stationMorning', theme: 'light', t0: 3200,
    title: '오늘도 물렸다 아침 승강장 시안', clock: '08:12', place: '11월 14일 수 · 승강장',
    sleep: '',
    aria: '아침 출근길 승강장. 맞은편에 전철이 들어왔다 떠나고, 주인공이 커피를 들고 서 있다. 옆 의자에서는 직장인이 졸고, 바닥에는 비둘기가 돌아다닌다.',
  },
];
fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
const wrapDoc = (page) => '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + page + '</body></html>';
{ // 이벤트 모달과 그림체 비교
  const page = read('event.src.html')
    .replace('/*__FONTS__*/', () => fonts)
    .replace('/*__ENGINE__*/', () => ENGINE)
    .replace('/*__SCENE__*/', () => scenes);
  fs.writeFileSync(path.join(dir, 'out', 'mock-event.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-event.html'), wrapDoc(page));
  console.log('만듦: mock-event', (page.length / 1024 / 1024).toFixed(2) + 'MB');
}
{ // 이벤트 그림체 비교: 같은 사건을 도트와 수채화로
  const wc = ['wc.js', 'scene-event-window.js'].map((f) => fs.readFileSync(path.join(dir, '..', 'watercolor', f), 'utf8')).join('\n');
  const page = read('event-style.src.html')
    .replace('/*__FONTS__*/', () => fonts)
    .replace('/*__ENGINE__*/', () => ENGINE)
    .replace('/*__SCENE__*/', () => scenes)
    .replace('/*__WC__*/', () => wc);
  fs.writeFileSync(path.join(dir, 'out', 'mock-event-style.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-event-style.html'), wrapDoc(page));
  console.log('만듦: mock-event-style', (page.length / 1024 / 1024).toFixed(2) + 'MB');
}
// 수채화 이벤트 그림 (모달과 "돌아왔을 때"에 쓴다)
const WC_EVENTS = ['wc.js', 'scene-event-window.js', 'scene-event-oil.js', 'scene-event-drug.js'].map((f) => fs.readFileSync(path.join(dir, '..', 'watercolor', f), 'utf8')).join('\n');
{ // 이벤트 모달의 등장 연출 (소문은 서서히, 공식 발표는 한 번에)
  const wc = WC_EVENTS;
  const page = read('event-in.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes).replace('/*__WC__*/', () => wc);
  fs.writeFileSync(path.join(dir, 'out', 'mock-event-in.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-event-in.html'), wrapDoc(page));
}
{ // 속보 연출과 새 사건 창 (2026-11-16): 띠가 가로채 창이 된다. 세기 셋, 전·후, 후보 셋
  const wc = ['wc.js', 'scene-event-board.js', 'scene-event-earnings.js', 'scene-event-drug.js', 'scene-event-embezzle.js', 'scene-event-oil.js'].map((f) => fs.readFileSync(path.join(dir, '..', 'watercolor', f), 'utf8')).join('\n');
  const page = read('breaking.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes).replace('/*__WC__*/', () => wc);
  fs.writeFileSync(path.join(dir, 'out', 'mock-breaking.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-breaking.html'), wrapDoc(page));
  console.log('만듦: mock-breaking', (page.length / 1024 / 1024).toFixed(2) + 'MB');
}
{ // 생활 이벤트 카드 (선택지 두 개 / 확인만)
  const page = read('life.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes).replace('/*__LIFE__*/', () => read('life-icons.js') + '\nvar LIFE_CARDS = ' + JSON.stringify(data('lifeCards.ts').LIFE_CARDS) + ';');
  fs.writeFileSync(path.join(dir, 'out', 'mock-life.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-life.html'), wrapDoc(page));
}
{ // 문구 모음 (오늘의 한 줄, 생활 카드): 읽고 고치기 위한 문서
  const page = read('lines.src.html').replace('/*__FONTS__*/', () => fonts)
    .replace('/*__DATA__*/', () => read('life-icons.js') + '\nvar LIFE_CARDS = ' + JSON.stringify(data('lifeCards.ts').LIFE_CARDS) + ';\nvar DAILY_LINES = ' + JSON.stringify(data('dailyLines.ts').DAILY_LINES) + ';');
  fs.writeFileSync(path.join(dir, 'out', 'mock-lines.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-lines.html'), wrapDoc(page));
}
{ // 하루 흐름: 시계가 흐르며 장면이 바뀐다
  const page = read('day.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes);
  fs.writeFileSync(path.join(dir, 'out', 'mock-dayflow.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-dayflow.html'), wrapDoc(page));
}
{ // 계절·날씨 장면 모음 (겨울: 눈과 겨울 옷)
  const page = read('winter.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes);
  fs.writeFileSync(path.join(dir, 'out', 'mock-winter.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-winter.html'), wrapDoc(page));
}
{ // 계절 장면 모음 (봄: 벚꽃, 2026-11-15)
  const page = read('spring.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes);
  fs.writeFileSync(path.join(dir, 'out', 'mock-spring.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-spring.html'), wrapDoc(page));
}
{ // 계절 장면 모음 (여름: 장마, 2026-11-16)
  const page = read('summer.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes);
  fs.writeFileSync(path.join(dir, 'out', 'mock-summer.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-summer.html'), wrapDoc(page));
}
{ // 계절 장면 모음 (가을: 은행나무, 2026-11-16)
  const page = read('autumn.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes);
  fs.writeFileSync(path.join(dir, 'out', 'mock-autumn.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-autumn.html'), wrapDoc(page));
}
{ // 1인칭 컷 모음 (2026-11-15): 출근길 지하철 손잡이와 폰, 퇴근길 편의점 계산대 (물린 날·겨울 판)
  const page = read('firstperson.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes);
  fs.writeFileSync(path.join(dir, 'out', 'mock-firstperson.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-firstperson.html'), wrapDoc(page));
}
{ // 가까이 잡은 특별 장면 넷 (V2-4: 상한가 날, 월급날, 크게 물린 날, 대박 날)
  const page = read('special.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes);
  fs.writeFileSync(path.join(dir, 'out', 'mock-special.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-special.html'), wrapDoc(page));
}
{ // 차 안 출퇴근 장면 모음 (V2-6: 차를 산 사람의 출근길·퇴근길, 날씨·겨울·물린 날 판)과 갈림길 카드의 작은 차 그림
  const page = read('drive.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__LIFE__*/', () => read('life-icons.js')).replace('/*__SCENE__*/', () => scenes);
  fs.writeFileSync(path.join(dir, 'out', 'mock-drive.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-drive.html'), wrapDoc(page));
}
{ // 사건 도감 (V2-3): 수채화 그림 전부와 사건 이름·층·결말, 그림 연결(eventArt.ts)
  const wcAll = ['wc.js'].concat(fs.readdirSync(path.join(dir, '..', 'watercolor')).filter((n) => n.startsWith('scene-event-')).sort()).map((f) => fs.readFileSync(path.join(dir, '..', 'watercolor', f), 'utf8')).join('\n');
  const EV = data('events.ts').EVENTS.map((e) => ({ id: e.id, name: e.name || e.stages[e.start].title, layer: e.layer, endings: Object.entries(e.stages).filter(([, st]) => !st.next || !st.next.length).map(([k, st]) => ({ k, tag: st.tag, title: st.title })) }));
  const ART = data('eventArt.ts').EVENT_ART, art = {}, alt = {};
  for (const id of Object.keys(ART)) { art[id] = ART[id].scene; alt[id] = ART[id].alt; }
  const page = read('codex.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes).replace('/*__WC__*/', () => wcAll)
    .replace('/*__DATA__*/', () => 'var DEX_EVENTS = ' + JSON.stringify(EV) + ';\nvar EVENT_ART = ' + JSON.stringify(art) + ';\nvar EVENT_ALT = ' + JSON.stringify(alt) + ';');
  fs.writeFileSync(path.join(dir, 'out', 'mock-codex.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-codex.html'), wrapDoc(page));
  console.log('만듦: mock-codex', (page.length / 1024 / 1024).toFixed(2) + 'MB');
}
{ // 수첩 (2026-11-15): 내 정보 탭을 앱 밖으로. 가계부·목표·일기·도감(2026-11-15). 도감은 codex와 같은 자료
  const wcAll = ['wc.js'].concat(fs.readdirSync(path.join(dir, '..', 'watercolor')).filter((n) => n.startsWith('scene-event-')).sort()).map((f) => fs.readFileSync(path.join(dir, '..', 'watercolor', f), 'utf8')).join('\n');
  const EV = data('events.ts').EVENTS.map((e) => ({ id: e.id, name: e.name || e.stages[e.start].title, layer: e.layer, endings: Object.entries(e.stages).filter(([, st]) => !st.next || !st.next.length).map(([k, st]) => ({ k, tag: st.tag, title: st.title })) }));
  const ART = data('eventArt.ts').EVENT_ART, art = {}, alt = {};
  for (const id of Object.keys(ART)) { art[id] = ART[id].scene; alt[id] = ART[id].alt; }
  const page = read('notebook.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes).replace('/*__WC__*/', () => wcAll)
    .replace('/*__DATA__*/', () => ['var DEX_EVENTS = ' + JSON.stringify(EV), 'var EVENT_ART = ' + JSON.stringify(art), 'var EVENT_ALT = ' + JSON.stringify(alt),
      'var MILESTONES = ' + JSON.stringify(data('milestones.ts').MILESTONES), 'var MONEY = ' + JSON.stringify(data('money.ts').MONEY), 'var DAILY_LINES = ' + JSON.stringify(data('dailyLines.ts').DAILY_LINES)].join(';\n') + ';');
  fs.writeFileSync(path.join(dir, 'out', 'mock-notebook.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-notebook.html'), wrapDoc(page));
  console.log('만듦: mock-notebook', (page.length / 1024 / 1024).toFixed(2) + 'MB');
}
{ // 설정 (2026-11-15): 위쪽 아이콘 둘(수첩·설정)과 설정 창. 탭 게임·소리·기록·테스트
  const page = read('settings.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes)
    .replace('/*__DATA__*/', () => 'var MONEY = ' + JSON.stringify(data('money.ts').MONEY) + ';');
  fs.writeFileSync(path.join(dir, 'out', 'mock-settings.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-settings.html'), wrapDoc(page));
  console.log('만듦: mock-settings', (page.length / 1024 / 1024).toFixed(2) + 'MB');
}
{ // 갈림길 카드와 투룸, 내 정보의 자산 단계 (V2-1)
  const page = read('milestone.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes)
    .replace('/*__DATA__*/', () => 'var MILESTONES = ' + JSON.stringify(data('milestones.ts').MILESTONES) + ';');
  fs.writeFileSync(path.join(dir, 'out', 'mock-milestone.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-milestone.html'), wrapDoc(page));
}
{ // 같은 장면의 평범한 날과 물린 날
  const page = read('mood.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes);
  fs.writeFileSync(path.join(dir, 'out', 'mock-mood.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-mood.html'), wrapDoc(page));
}
{ // 종목 상세와 주문
  const page = read('stock.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes);
  fs.writeFileSync(path.join(dir, 'out', 'mock-stock.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-stock.html'), wrapDoc(page));
}
{ // 종목 목록 (증권 탭 첫 화면, 종목 100개)
  const page = read('list.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes).replace('/*__LIST_DATA__*/', () => { const secs = data('sectors.ts').SECTORS; return 'var MOCK_SECTORS = ' + JSON.stringify(secs.map((x) => x.name)) + ';\nvar MOCK_STOCKS = ' + JSON.stringify(data('stocks.ts').STOCKS.map((x) => [x.name, secs.findIndex((y) => y.id === x.sector), x.price, x.character])) + ';'; });
  fs.writeFileSync(path.join(dir, 'out', 'mock-list.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-list.html'), wrapDoc(page));
}
{ // 20시 결산
  const page = read('daily.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes).replace('/*__DAILY__*/', () => 'var DAILY_LINES = ' + JSON.stringify(data('dailyLines.ts').DAILY_LINES) + ';');
  fs.writeFileSync(path.join(dir, 'out', 'mock-daily.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-daily.html'), wrapDoc(page));
}
{ // 결산 카드 공유 (V3-1): 20시 결산·수첩 일기의 [카드 보내기], 미리보기, 보내지는 카드 1080×1350. 수채화는 사진 후보 셋만 끼운다
  const wc = ['wc.js', 'scene-event-window.js', 'scene-event-earnings.js', 'scene-event-embezzle.js'].map((f) => fs.readFileSync(path.join(dir, '..', 'watercolor', f), 'utf8')).join('\n');
  const page = read('share.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes).replace('/*__WC__*/', () => wc)
    .replace('/*__DAILY__*/', () => 'var DAILY_LINES = ' + JSON.stringify(data('dailyLines.ts').DAILY_LINES) + ';');
  fs.writeFileSync(path.join(dir, 'out', 'mock-share.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-share.html'), wrapDoc(page));
  console.log('만듦: mock-share', (page.length / 1024 / 1024).toFixed(2) + 'MB');
}
{ // 초대 복권과 계정 (V3-3): 친구 추가 창, 긁는 즉석 복권(하루 5장), 친구가 시작했을 때 주식 1주, 간단 가입·복구 코드·지문 로그인·이어 하기
  const page = read('lottery.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes).replace('/*__LIFE__*/', () => read('life-icons.js'));
  fs.writeFileSync(path.join(dir, 'out', 'mock-lottery.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-lottery.html'), wrapDoc(page));
  console.log('만듦: mock-lottery', (page.length / 1024 / 1024).toFixed(2) + 'MB');
}
{ // 친구 화면 (2026-11-16): 위쪽 셋째 아이콘, 목록·상세·메시지·추가·나·가입 전 소개. 종목 이름과 업종은 게임 자료에서
  const secRank = {};
  const STOCK_ROWS = data('stocks.ts').STOCKS.map((x) => { secRank[x.sector] = (secRank[x.sector] ?? -1) + 1; return [x.name, x.sector, secRank[x.sector]]; });
  const page = read('friends.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes)
    .replace('/*__DATA__*/', () => 'var STOCKS = ' + JSON.stringify(STOCK_ROWS) + ';');
  fs.writeFileSync(path.join(dir, 'out', 'mock-friends.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-friends.html'), wrapDoc(page));
  console.log('만듦: mock-friends', (page.length / 1024 / 1024).toFixed(2) + 'MB');
}
{ // 폰의 뉴스 탭, 내 정보 탭, 알림 한 줄
  const page = read('phone.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes);
  fs.writeFileSync(path.join(dir, 'out', 'mock-phone.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-phone.html'), wrapDoc(page));
}
{ // 처음 시작 (2026-11-16): 오프닝 컷과 첫날 따라 하기. 따라 하기의 바탕은 게임에서 찍은 화면(onboard-shots.mjs → onboard/*.png, targets.json)
  const od = path.join(dir, 'onboard');
  if (fs.existsSync(path.join(od, 'targets.json'))) {
    const shots = {};
    for (const f of fs.readdirSync(od).filter((n) => n.endsWith('.png'))) shots[f.slice(0, -4)] = 'data:image/png;base64,' + fs.readFileSync(path.join(od, f)).toString('base64');
    const g = data('guide.ts');
    const page = read('onboard.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes)
      .replace('/*__DATA__*/', () => ['var OPENING = ' + JSON.stringify(g.OPENING), 'var FIRST_DAY = ' + JSON.stringify(g.FIRST_DAY), 'var TARGETS = ' + fs.readFileSync(path.join(od, 'targets.json'), 'utf8').trim(), 'var SHOTS = ' + JSON.stringify(shots)].join(';\n') + ';');
    fs.writeFileSync(path.join(dir, 'out', 'mock-onboard.page.html'), page);
    fs.writeFileSync(path.join(dir, 'out', 'mock-onboard.html'), wrapDoc(page));
    console.log('만듦: mock-onboard', (page.length / 1024 / 1024).toFixed(2) + 'MB');
  }
}
{ // 처음 시작, 취침, 돌아왔을 때의 요약
  const page = read('flow.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__ENGINE__*/', () => ENGINE).replace('/*__SCENE__*/', () => scenes).replace('/*__WC__*/', () => WC_EVENTS)
    .replace('/*__GUIDE__*/', () => 'var START_NOTE = ' + JSON.stringify(data('guide.ts').START_NOTE) + ';\nvar GUIDE = ' + JSON.stringify(data('guide.ts').GUIDE) + ';');
  fs.writeFileSync(path.join(dir, 'out', 'mock-flow.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-flow.html'), wrapDoc(page));
}
for (const v of variants) {
  const page = read('mock.src.html')
    .replace('/*__FONTS__*/', () => fonts)
    .replace('/*__ENGINE__*/', () => ENGINE)
    .replace('/*__SCENE__*/', () => scenes)
    .replace('__TITLE__', v.title).replace('__THEME__', v.theme).replace('__ARIA__', v.aria)
    .replace('__CLOCK__', v.clock).replace('__PLACE__', v.place).replace('__SLEEP__', v.sleep)
    .replace('__SCENE_NAME__', v.scene).replace('__T0__', String(v.t0));
  fs.writeFileSync(path.join(dir, 'out', v.file + '.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', v.file + '.html'),
    '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + page + '</body></html>');
  console.log('만듦:', v.file, (page.length / 1024 / 1024).toFixed(2) + 'MB');
}
