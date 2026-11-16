// 간판에 쓸 글자를 도트 글꼴(Galmuri)에서 칸 그림으로 뽑아 glyphs.js에 담는다.
// 장면 코드는 글꼴을 쓸 수 없어서(칸을 직접 찍으므로) 필요한 글자만 미리 뽑아 둔다.
// 사용: 아래 TEXT에 글자를 더하고 `node docs/pixel/glyphs.cjs` (크롬 필요)
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const TEXT = '슈퍼편의점달빛치킨호프노래방약국세탁분식부동산마트카페미용실택시빈차주차금지오늘도물렸다은행증권커피학원식당포차김밥꽃집서점한성실월급야근퇴회보고부장대리사원출입구안전제일금연화휴게층이번역강남북동대문청내쪽임산배려석약자기마오손잡세요환승선호매수도상하가종목계좌잔액별엔터님어디유소휘발경등반체우칩스생각로짝재듬비깨봇친양나라철벽패바조정밀눈드론항공든탄똥위평테크갑옷업큰검황에너름길푸른람햇솜심해추윤활명땅속백년결직새싹봄튼신음품적진단키만병통온누털톡메저몰아짤중왕타버랜코인거먼뮤돌영웹툰을얼광천션떠투쉼표텔면루즈운여힘찬개극굴러튬율랩림충폐융으뜸험축삑모박끼삭콤과송틱막걸건즙현용빌린갚았팔담침셨완료끝죄송 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ.-:%+원값관교돈들옴감알빠져익률총날,!?';
const FONTS = [['b', 'Galmuri11-Bold', 12], ['s', 'Galmuri9', 10]];
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const dir = __dirname;
const chars = [...new Set([...TEXT])].filter((c) => c !== ' ');
const faces = FONTS.map(([k, file]) => `@font-face{font-family:F${k};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, 'fonts', file + '.woff2')).toString('base64')}) format('woff2')}`).join('\n');
const html = `<!doctype html><meta charset="utf-8"><style>${faces}</style><pre id="o"></pre><script>
(async () => {
  const chars = ${JSON.stringify(chars)}, fonts = ${JSON.stringify(FONTS)}, out = {};
  for (const [k, , size] of fonts) {
    await document.fonts.load(size + 'px F' + k, chars.join(''));
    const c = document.createElement('canvas'); c.width = 24; c.height = 24;
    const g = c.getContext('2d', { willReadFrequently: true });
    out[k] = {};
    for (const ch of chars) {
      g.clearRect(0, 0, 24, 24); g.font = size + 'px F' + k; g.textBaseline = 'top'; g.fillStyle = '#000';
      g.fillText(ch, 4, 4);
      const d = g.getImageData(0, 0, 24, 24).data;
      let x0 = 24, x1 = -1;
      for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (d[(y * 24 + x) * 4 + 3] > 127) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
      if (x1 < 0) continue;
      const rows = [];
      for (let y = 4; y < 4 + size; y++) { let r = ''; for (let x = x0; x <= x1; x++) r += d[(y * 24 + x) * 4 + 3] > 127 ? '#' : '.'; rows.push(r); }
      out[k][ch] = rows;
    }
  }
  document.getElementById('o').textContent = 'GLYPHS' + JSON.stringify(out) + 'END';
})();
</script>`;
const tmp = path.join(os.tmpdir(), 'px-glyphs-' + process.pid + '.html');
fs.writeFileSync(tmp, html);
let dom;
try {
  dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--virtual-time-budget=5000', '--dump-dom', 'file://' + tmp], { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
} finally { fs.unlinkSync(tmp); }
const m = dom.match(/GLYPHS(\{.*\})END/);
if (!m) { console.error('글자를 뽑지 못했다'); process.exit(1); }
const data = JSON.parse(m[1].replace(/&amp;/g, '&'));
// 위아래 빈 줄은 글꼴마다 한꺼번에 잘라 글자끼리 줄이 맞게 한다
for (const k of Object.keys(data)) {
  const all = Object.values(data[k]);
  let top = 99, bot = -1;
  for (const rows of all) rows.forEach((r, i) => { if (r.includes('#')) { if (i < top) top = i; if (i > bot) bot = i; } });
  for (const ch of Object.keys(data[k])) data[k][ch] = data[k][ch].slice(top, bot + 1);
}
const js = `// 자동으로 만든 파일. 고치지 말고 glyphs.cjs의 TEXT에 글자를 더한 뒤 다시 만든다.
// b = Galmuri11 Bold, s = Galmuri9 (SIL OFL)
(function (root) { root.PXGlyphs = ${JSON.stringify(data)}; })(typeof globalThis !== 'undefined' ? globalThis : this);
`;
fs.writeFileSync(path.join(dir, 'glyphs.js'), js);
console.log('만듦: glyphs.js', Object.keys(data).map((k) => k + ' ' + Object.keys(data[k]).length + '자, 높이 ' + Object.values(data[k])[0].length).join(' / '));
