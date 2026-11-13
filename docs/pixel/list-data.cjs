// 종목 목록 시안에 쓸 종목 100개를 엔진 브랜치의 자료에서 옮겨 온다.
// 쓰기: node docs/pixel/list-data.cjs  → docs/pixel/list-data.js
// (시안용 사본이다. 게임은 엔진의 src/data/stocks.ts를 그대로 쓴다.)
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const show = (f) => execSync('git show engine:' + f, { cwd: path.join(__dirname, '..', '..'), encoding: 'utf8' });

const sectors = [...show('src/data/sectors.ts').matchAll(/id: '([\w-]+)', name: '([^']+)'/g)].map((m) => ({ id: m[1], name: m[2] }));
const stocks = [];
let sector = null;
for (const line of show('src/data/stocks.ts').split('\n')) {
  const s = line.match(/inSector\('([\w-]+)'/);
  if (s) sector = sectors.findIndex((x) => x.id === s[1]);
  const m = line.match(/name: '([^']+)', character: '(\w+)', price: (\d+)/);
  if (m && sector != null) stocks.push([m[1], sector, +m[3], m[2]]);
}
const out = '// node docs/pixel/list-data.cjs 가 만든 파일. 직접 고치지 않는다.\n' +
  'var MOCK_SECTORS = ' + JSON.stringify(sectors.map((s) => s.name)) + ';\n' +
  '// [이름, 업종 번호, 기준 가격, 성격]\n' +
  'var MOCK_STOCKS = [\n' + stocks.map((s) => '  ' + JSON.stringify(s)).join(',\n') + '\n];\n';
fs.writeFileSync(path.join(__dirname, 'list-data.js'), out);
console.log('업종', sectors.length, '종목', stocks.length);
