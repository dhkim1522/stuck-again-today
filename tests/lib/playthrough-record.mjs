// 연속 플레이의 기록: 사건 JSONL, 장별 story.md, 콘솔 오류, 자동 검사 후보(findings.md)
import { appendFileSync, mkdirSync, writeFileSync, existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const TYPE_NAME = { card: '카드', story: '이야기 카드', life: '생활 카드', news: '속보', settle: '결산', weekend: '주말',
  interlude: '전환 컷', arrival: '새 장 도착', ending: '마지막 화면', confirm: '확인 창', other: '알림', trade: '거래', action: '행동',
  summary: '주말 요약', race: '경마', buy: '매수', sell: '매도', shop: '옷 가게', resign: '퇴사', apply: '구직' };

export class Recorder {
  constructor(dir) {
    this.dir = dir;
    mkdirSync(join(dir, 'shots'), { recursive: true });
    this.events = join(dir, 'events.jsonl');
    this.consoleFile = join(dir, 'console.txt');
    this.findingsFile = join(dir, 'findings.md');
    if (!existsSync(this.events)) writeFileSync(this.events, '');
    this.findings = existsSync(join(dir, 'findings.json')) ? JSON.parse(readFileSync(join(dir, 'findings.json'), 'utf8')) : [];
    this.byAge = new Map();
    this.seq = 0;
    for (const line of readFileSync(this.events, 'utf8').split('\n')) {
      if (!line) continue;
      const rec = JSON.parse(line);
      this.seq = Math.max(this.seq, rec.seq ?? 0);
      if (!this.byAge.has(rec.age)) this.byAge.set(rec.age, []);
      this.byAge.get(rec.age).push(rec);
    }
  }

  /** 장을 --from으로 다시 시작하면 그 장 이후 기록은 버린다 */
  truncateFrom(age) {
    const keep = [];
    for (const [a, list] of this.byAge) if (a < age) keep.push(...list); else this.byAge.delete(a);
    keep.sort((x, y) => x.seq - y.seq);
    writeFileSync(this.events, keep.map(r => JSON.stringify(r) + '\n').join(''));
    this.findings = this.findings.filter(f => f.age < age);
    this.seq = keep.at(-1)?.seq ?? 0;
    // 버린 기록의 캡처도 지운다(번호가 다시 매겨져 이전 판의 캡처와 섞이지 않게)
    const shots = join(this.dir, 'shots');
    for (const name of readdirSync(shots)) {
      const n = Number(name.match(/^(\d+)-/)?.[1]);
      if (n > this.seq) rmSync(join(shots, name));
    }
  }

  event(rec) {
    const full = { seq: ++this.seq, ...rec };
    appendFileSync(this.events, JSON.stringify(full) + '\n');
    if (!this.byAge.has(full.age)) this.byAge.set(full.age, []);
    this.byAge.get(full.age).push(full);
    return full;
  }

  consoleLines(lines) {
    if (lines.length) appendFileSync(this.consoleFile, lines.map(l => l + '\n').join(''));
  }

  finding(kind, age, where, text, extra = {}) {
    this.findings.push({ kind, age, where, text, ...extra });
  }

  /** 장 하나의 story.md: 처음부터 끝까지 시간 순서로 읽을 수 있게 */
  writeStory(age) {
    const list = (this.byAge.get(age) ?? []).filter(r => r.type !== 'action' || r.important);
    const lines = [`# ${age}세 장 기록`, '',
      '날짜·시각·장소·날씨, 제목, 본문, 고른 줄, 결과 문장, 캡처 이름 순서다. 결산은 한 줄로 줄였다.', ''];
    for (const r of list) {
      const head = `${r.date ?? '?'} ${r.time ?? ''} · ${r.place || '-'} · ${r.weather ?? '-'}`;
      if (r.type === 'settle') {
        lines.push(`- ${head} · **결산** ${r.summary ?? ''}${r.pick ? ` → ${r.pick}` : ''}`);
        continue;
      }
      if (r.type === 'action') {
        lines.push(`- ${head} · *${r.title}*${r.note ? ` (${r.note})` : ''}`);
        continue;
      }
      if (r.type === 'trade') {
        lines.push(`- ${head} · **거래** ${r.title}${r.result ? ` — ${r.result}` : ''}`);
        continue;
      }
      lines.push('', `## ${head} · ${TYPE_NAME[r.kind ?? r.type] ?? r.type}${r.title ? ` 「${r.title}」` : ''}`, '');
      if (r.body) lines.push(...r.body.split('\n').filter(Boolean).map(l => `> ${l}`), '');
      if (r.options?.length) lines.push(`선택지: ${r.options.map(o => `「${o}」`).join(' / ')}`, '');
      if (r.pick) lines.push(`고른 줄: **${r.pick}**`, '');
      if (r.result) lines.push(...r.result.split('\n').filter(Boolean).map(l => `결과: ${l}`), '');
      if (r.art?.length) lines.push(`그림: ${r.art.join(', ')}`, '');
      if (r.shot) lines.push(`캡처: shots/${r.shot}`, '');
    }
    writeFileSync(join(this.dir, `story-${age}.md`), lines.join('\n') + '\n');
  }

  writeFindings(summary = {}) {
    writeFileSync(join(this.dir, 'findings.json'), JSON.stringify(this.findings, null, 1));
    const lines = ['# 자동 검사 후보', '', '실패가 아니라 사람이 확인할 후보다. 나이 · 종류 · 위치 · 내용 순서다.', ''];
    if (summary.monitor?.length) {
      lines.push('## 건너뜀 감시 요약', '');
      for (const m of summary.monitor) lines.push(`- ${m.age}세: 거래일 ${m.played}/${m.expected}, 행동 없는 최대 뜀 ${m.maxQuiet}분, 표본 ${m.samples}, 행동 ${m.actions}`);
      lines.push('');
    }
    const kinds = [...new Set(this.findings.map(f => f.kind))];
    for (const kind of kinds) {
      const list = this.findings.filter(f => f.kind === kind);
      lines.push(`## ${kind} (${list.length})`, '');
      for (const f of list) lines.push(`- ${f.age}세 · ${f.where} · ${f.text}${f.shot ? ` · 캡처 shots/${f.shot}` : ''}`);
      lines.push('');
    }
    writeFileSync(this.findingsFile, lines.join('\n'));
  }
}

const TIME_WORDS = [
  { word: /아침/, ok: m => m >= 300 && m < 720, name: '아침' },
  { word: /점심/, ok: m => m >= 660 && m < 900, name: '점심' },
  { word: /저녁/, ok: m => m >= 1020 && m < 1500, name: '저녁' },
  { word: /(?<![가-힣])밤(?![송])/, ok: m => m >= 1140 || m < 300, name: '밤' },
  { word: /새벽/, ok: m => m >= 1440 || m < 480, name: '새벽' },
  { word: /퇴근/, ok: m => m >= 1020, name: '퇴근' },
];
const WEATHER_WORDS = [
  { word: /(?<![가-힣])비가|빗소리|빗방울|우산을 (?:쓰|펴|접)|장대비|빗길/, weather: ['rain'], name: '비' },
  { word: /눈이 (?:내|오|쌓)|눈발|함박눈/, weather: ['snow'], name: '눈' },
];

/** 본문의 시간·날씨 말이 실제 시각·날씨와 어긋나는지 (후보만) */
export function wordMismatch(text, minute, weather) {
  const out = [];
  // 큰따옴표 안 대사나 '어젯밤', '내일 아침', '집에서 맞을 아침'·'아침을 맞을'처럼 다른 때를 가리키는 말은 뺀다
  const plain = text.replace(/[“"][^”"]*[”"]/g, ' ').replace(/(어제|어젯|내일|모레|지난|다음|그날|주말)\s?(아침|점심|저녁|밤|새벽)/g, ' ')
    .replace(/(맞을|맞이할|보낼|찾아올)\s(아침|점심|저녁|밤|새벽)|(아침|점심|저녁|밤|새벽)을\s(맞을|맞이할|보낼)/g, ' ')
    .replace(/새벽종|점심은국밥/g, ' '); // 이름(「새벽종 인증」 방, 「점심은국밥」 님)
  for (const w of TIME_WORDS) if (w.word.test(plain) && !w.ok(minute)) out.push(`「${w.name}」이 나오는데 지금은 ${hhmm(minute)}`);
  for (const w of WEATHER_WORDS) if (w.word.test(plain) && weather && !w.weather.includes(weather)) out.push(`「${w.name}」 말이 나오는데 날씨는 ${weather}`);
  return out;
}

export function hhmm(minute) {
  const m = ((minute % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** "5만 원", "28,000원", "1,234,000원" 같은 금액을 원 단위로 */
export function amountsIn(text) {
  const out = [];
  for (const m of text.matchAll(/(\d[\d,]*)\s*(억|만|천)?\s*원/g)) {
    const n = Number(m[1].replace(/,/g, ''));
    const unit = m[2] === '억' ? 1e8 : m[2] === '만' ? 1e4 : m[2] === '천' ? 1e3 : 1;
    out.push(n * unit);
  }
  return out;
}
