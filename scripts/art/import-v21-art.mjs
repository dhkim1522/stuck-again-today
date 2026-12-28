// 2.1 원화 들이기: npm run art:v21 [-- 원화 이름 ...]   (예: npm run art:v21 -- D9-1 N2b-2)
// art-inbox/<원화 이름>.png(ImageGen 원화, 커밋하지 않음. 표에 dir이 있으면 art-inbox/<dir>/)를 크기와 형식만 바꿔 정해진 파일로 넣는다. 덧그리지 않는다.
// 같은 이름의 원화가 바뀌어 다시 넣으면 그림 출처 목록(tests/fixtures/art/provenance.json)의 해시와,
// 그 묶음 기록(docs/art/v2-1/*.md)에 적힌 예전 원화 SHA-256을 새 값으로 바꾼다. 원화를 다른 이름으로 바꿀 때는 아래 표의 이름을 고친다.
// 넣은 뒤 그 묶음의 캡처를 다시 찍고 `npm run test:assets`를 돌린다(캡처 경로는 표의 capture).
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const rights = 'OpenAI 내장 ImageGen으로 제작한 프로젝트 원화. 외부 이미지와 상표를 사용하지 않았다.';
const review = 'handoff/features/v2-1-art-1.md';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

// 묶음: 기록 문서와 실제 화면 캡처
const GROUPS = {
  result: {
    source: 'docs/art/v2-1/result-additions.md',
    review: 'handoff/features/v2-1-result-art.md',
    capture: 'docs/screens/game-2.0/result-at-place/result-art-comparison.jpg',
  },
  result2: {
    source: 'docs/art/v2-1/result-additions.md',
    review: 'handoff/features/v2-1-result-art.md',
    capture: 'docs/screens/game-2.0/result-at-place/result-art-comparison-2.jpg',
  },
  result3: {
    source: 'docs/art/v2-1/result-additions.md',
    review: 'handoff/features/v2-1-result-art.md',
    capture: 'docs/screens/game-2.0/result-at-place/result-art-comparison-3.jpg',
  },
  result4: {
    source: 'docs/art/v2-1/result-additions.md',
    review: 'handoff/features/v2-1-result-art.md',
    capture: 'docs/screens/game-2.0/result-at-place/result-art-comparison-4.jpg',
  },
  home: { source: 'docs/art/v2-1/d9-d12-home-winter-dusk.md', capture: 'docs/screens/game-2.0/home-day/winter-dusk-390.jpg' },
  street: { source: 'docs/art/v2-1/l1-l2-morning-alley.md', capture: 'docs/screens/game-2.0/street/morning-alley-390.jpg' },
  race: { source: 'docs/art/v2-1/b4-b6-race-winter.md', capture: 'docs/screens/game-2.0/weekend-race/winter-390.jpg' },
  story: { source: 'docs/art/v2-1/story-cards-second.md', capture: 'docs/screens/game-2.0/story-art/second-390.jpg' },
  phone: { source: 'docs/art/v2-1/n1-n3-phone.md', capture: 'docs/screens/game-2.0/story-art/phone-390.jpg' },
  phoneNight: { source: 'docs/art/v2-1/n1-n3-phone.md', capture: 'docs/screens/game-2.0/story-art/phone-night-390.jpg' },
  sky: { source: 'docs/art/v2-1/sky-alley-car.md', capture: 'docs/screens/game-2.0/street/sky-390.jpg' },
  storyThird: { source: 'docs/art/v2-1/story-cards-third.md', capture: 'docs/screens/game-2.0/story-art/third-390.jpg' },
  phoneWay: { source: 'docs/art/v2-1/story-cards-third.md', capture: 'docs/screens/game-2.0/story-art/phone-way-390.jpg' },
  place: { source: 'docs/art/v2-1/place-scenes.md', capture: 'docs/screens/game-2.0/result-at-place/places-390.jpg' },
};
// 장면은 390×844 PNG, 카드는 900×400 WebP(품질 90). 경마 겨울 배경은 390×845, 승패 컷은 원본 크기 그대로 WebP(품질 86)
const scene = (src, name) => ({ src, group: 'home', asset: `src/assets/redesign/scenes/${name}.png`, size: [390, 844], format: 'png' });
const card = (src, name, group = 'story') => ({ src, group, asset: `src/assets/events/${name}.webp`, size: [900, 400], format: 'webp', quality: 90 });
// 다시 받은 원화(N1-2, N2b-2, N3-2, I2-3, E11-2, 붉은 기를 줄인 노을 방 D11-2·D12-2)는 art-inbox/cards2에 있다
const redo = job => ({ ...job, dir: 'cards2' });
// 골목·차 안의 낮·노을·밤(L3~L11, V1~V6)과 겨울의 흐린 방(D13·D14). 원화 이름이 아니라 하늘 판 이름으로 둔다(src/ui/skyArt.ts)
const sky = (src, name, group = 'sky') => redo({ ...scene(src, name), group });
const place = name => sky(name, name, 'place');
export const JOBS = [
  scene('D9-1', 'homeDayWinter'), scene('D10-1', 'homeDayWinterTwo'), redo(scene('D11-2', 'homeDusk')), redo(scene('D12-2', 'homeDuskTwo')),
  { ...scene('L1-1', 'morningAlley'), group: 'street' }, { ...scene('L2-1', 'morningAlleyRain'), group: 'street' },
  card('C4-2', 'blindDateHome'), card('C5-2', 'blindDateClosing'), card('C10-2', 'lifeMessagesHome'),
  card('E9-2', 'returnedKeyClear'), card('E10-1', 'returnedBoardAutumn'), redo(card('E11-2', 'returnedEmptySeatDiner')), card('E12-1', 'returnedCafeWindow'),
  card('G2-2', 'retireOfferNight'), card('H2-2', 'passbookDrawer'), redo(card('I2-3', 'proofRoomSilent')), card('J3-1', 'limitedQueueSummer'),
  card('K2-2', 'lunchBetCoffee'),
  redo(card('N1-2', 'lifeMessagesMorning', 'phone')), redo(card('N2b-2', 'lifeMessagesOffice', 'phone')), redo(card('N3-2', 'lifeBillsMorning', 'phone')),
  sky('L3-1', 'dayAlleyWinter'), sky('L4-1', 'dayAlleyCloudyWinter'), sky('L5-1', 'duskAlley'), sky('L6-1', 'dayAlleyRain'),
  sky('L7-1', 'nightWinter'), sky('L8-1', 'dayAlleyCloudy'), sky('L9-1', 'nightRainWinter'), sky('L10-1', 'dayAlleyRainWinter'),
  sky('L11-1', 'duskAlleyWinter'),
  sky('V1-1', 'carNight'), sky('V2-1', 'carDusk'), sky('V3-1', 'carDay'), sky('V4-1', 'carDayRain'), sky('V5-1', 'carNightWinter'),
  sky('V6-1', 'carDayCloudy'),
  sky('D13-1', 'homeDayCloudyWinter', 'home'), sky('D14-1', 'homeDayCloudyWinterTwo', 'home'),
  // 겨울 차 안 V7~V11, 상한가 노을·겨울밤 A1-5·A1-6, 비 안 오는 월급날 책상 S1-1
  sky('V7-1', 'carDayWinter'), sky('V8-1', 'carDuskWinter'), sky('V9-1', 'carDayCloudyWinter'), sky('V10-1', 'carDayRainWinter'),
  sky('V11-1', 'carNightRainWinter'),
  sky('A1-5', 'specialLimitUpDusk'), sky('A1-6', 'specialLimitUpWinter'), sky('S1-1', 'specialPaydayClear'),
  // 겨울 방·사무실: 겨울밤 H1·H2, 겨울 노을 H3·H4, 겨울 새벽 H5·H6, 겨울 낮 사무실 H7(첫 판 H7-1은 산 위 전망탑이 빠져 H7-2를 쓴다).
  // 이야기 카드의 H1-1·H2-1·H2-2(통장 상자, art-inbox 바로 아래)와 이름이 같아 이 원화는 art-inbox/cards2에서만 읽는다
  sky('H1-1', 'homeNightWinter', 'home'), sky('H2-1', 'homeNightWinterTwo', 'home'), sky('H3-1', 'homeDuskWinter', 'home'),
  sky('H4-1', 'homeDuskWinterTwo', 'home'), sky('H5-1', 'wakeMorningWinter', 'home'), sky('H6-1', 'wakeMorningWinterTwo', 'home'),
  sky('H7-2', 'dayOfficeWinter', 'home'),
  // 날씨별 사무실: 흐림 W1, 비 W2, 겨울 흐림·눈 W3, 겨울 비 W4, 겨울 노을 W5, 겨울 노을 끝 뒤의 밤 W6.
  // W2~W6은 둘째 판이다(첫 판은 겨울 네 장에서 산 위 전망탑이 빠졌고, W2-1은 물방울이 만화처럼 크고 처마의 흰 선이 눈처럼 보였다)
  sky('W1-1', 'dayOfficeCloudy', 'home'), sky('W2-2', 'dayOfficeRain', 'home'), sky('W3-2', 'dayOfficeCloudyWinter', 'home'),
  sky('W4-2', 'dayOfficeRainWinter', 'home'), sky('W5-2', 'duskOfficeWinter', 'home'), sky('W6-2', 'nightOfficeWinter', 'home'),
  // 사무실 책상 월말 표(O1), 명세서의 사무실 낮(O2)·집의 낮(O3). 파일이 없으면 지금 그림이 나온다(src/ui/phoneArt.ts)
  redo(card('O1-1', 'lifeSheetsOffice', 'phone')), redo(card('O2-1', 'lifeFinanceOffice', 'phone')), redo(card('O3-1', 'lifeFinanceMorning', 'phone')),
  // 겨울 아침 휴대폰(N1-3), 고지서 아침 책상(N3-4 봄·여름·가을, N3-5 겨울). 백지였던 N3-2(lifeBillsMorning)는 쓰지 않지만 지우지 않는다
  redo(card('N1-3', 'lifeMessagesMorningWinter', 'phone')), redo(card('N3-4', 'lifeBillsMorningWarm', 'phone')), redo(card('N3-5', 'lifeBillsMorningWinter', 'phone')),
  // 겨울 판: 명세서 집 낮(O4), 명세서 밤(O5), 고지서 밤(O6). 집의 저녁·밤 휴대폰(N4-1 봄·여름·가을, N4-2 겨울)
  redo(card('O4-1', 'lifeFinanceMorningWinter', 'phoneNight')), redo(card('O5-1', 'lifeFinanceWinter', 'phoneNight')), redo(card('O6-1', 'lifeBillsWinter', 'phoneNight')),
  redo(card('N4-1', 'lifeMessagesHomeNight', 'phoneNight')), redo(card('N4-2', 'lifeMessagesHomeNightWinter', 'phoneNight')),
  // 출근길·퇴근길 휴대폰: 골목 벤치의 낮빛 판과 밤 판(구도가 같은 짝). 같은 날 받은 첫 판(bench-day, bench-night)은 쓰지 않는다
  redo(card('bench-day-2', 'lifeMessagesWayDay', 'phoneWay')), redo(card('bench-night-2', 'lifeMessagesWayNight', 'phoneWay')),
  // 셋째 묶음: 창턱의 우산, 탕비실 소문, 공고 띄운 모니터, 소개팅 상대와 걷는 동네의 낮·노을 뒤(구도가 같은 짝. 첫 판 walk-evening은 쓰지 않는다)
  redo(card('umbrella-sill', 'bridgeUmbrellaSill', 'storyThird')), redo(card('pantry-rumor', 'retireOfferPantry', 'storyThird')),
  redo(card('notice-monitor', 'retireOfferNoticeMonitor', 'storyThird')),
  redo(card('walk-day', 'blindDateWalkDay', 'storyThird')), redo(card('walk-evening-2', 'blindDateWalkEvening', 'storyThird')),
  // 날씨별 편의점 계산대(T1 맑거나 흐린 밤, T2 맑은 노을, T3 흐린 낮, T4 비 오는 낮, T5 겨울밤, T6 겨울 비 밤). T2~T6은 창밖 집·담·가로등을 원본에 맞춘 둘째 판이다(첫 판은 쓰지 않는다)
  sky('T1-1', 'storeCounterNight'), sky('T2-2', 'storeCounterDusk'), sky('T3-1', 'storeCounterDay'), sky('T4-2', 'storeCounterDayRain'),
  sky('T5-2', 'storeCounterNightWinter'), sky('T6-2', 'storeCounterRainWinter'),
  // 출근길 전철 창밖: 맑은 여름 P1, 흐림 P2, 비 P3(봄·여름·가을), 겨울 맑음 P4, 겨울 흐림·눈 P5, 겨울 비 P6
  sky('P1-1', 'morningSubwayClearSummer'), sky('P2-1', 'morningSubwayCloudy'), sky('P3-1', 'morningSubwayRain'),
  sky('P4-1', 'morningSubwayClearWinter'), sky('P5-1', 'morningSubwayCloudyWinter'), sky('P6-1', 'morningSubwayRainWinter'),
  // 밤의 특별 장면: 반대매매 비 안 오는 밤 M1, 겨울밤 M2, 겨울 비 밤 M3, 겨울의 대박 날 J1, 겨울의 파산한 밤 B1. 다시 산 아침의 겨울 R1, 흐림 R2
  sky('M1-1', 'specialMarginCallClear'), sky('M2-1', 'specialMarginCallWinter'), sky('M3-1', 'specialMarginCallRainWinter'),
  sky('J1-1', 'specialJackpotWinter'), sky('B1-1', 'specialBankruptWinter'), sky('R1-1', 'specialRebuyWinter'), sky('R2-1', 'specialRebuyCloudy'),
  // 겨울 비 오는 아침 방: 원룸 K1, 투룸 K2
  sky('K1-1', 'wakeMorningRainWinter', 'home'), sky('K2-1', 'wakeMorningRainWinterTwo', 'home'),
  { src: 'B4-1', group: 'race', asset: 'src/assets/weekend/racecourse-winter.webp', size: [390, 845], format: 'webp', quality: 86 },
  { src: 'B5-1', group: 'race', asset: 'src/assets/weekend/race-win-winter.webp', format: 'webp', quality: 86 },
  { src: 'B6-1', group: 'race', asset: 'src/assets/weekend/race-lose-winter.webp', format: 'webp', quality: 86 },
  // 결과가 나오는 장소(src/data/resultPlaces.ts). 원화 이름과 파일 이름이 같다. 공원·출구·건널목은 흐림·겨울·흐린 겨울 판, 벚꽃길은 흐림 판이 따로 있다(src/ui/placeScenes.ts)
  place('placeBloodBus'), place('placeCafe'), place('placeClinic'), place('placeContest'),
  place('placeDiner'), place('placeEmptyHome'), place('placeFuneral'), place('placeGym'),
  place('placeHallway'), place('placeLaundry'), place('placeLibrary'), place('placeMeeting'),
  place('placeMoving'), place('placePromo'), place('placeRestaurant'), place('placeWedding'),
  place('placeBlossom'), place('placeBlossomCloudy'), place('placeCrossing'), place('placeCrossingCloudy'),
  place('placeCrossingWinter'), place('placeCrossingCloudyWinter'), place('placeExit'), place('placeExitCloudy'),
  place('placeExitWinter'), place('placeExitCloudyWinter'), place('placePark'), place('placeParkCloudy'),
  place('placeParkWinter'), place('placeParkCloudyWinter'),
  ...[
    'placeBusStopRainNight', 'placeFriendRoom', 'placeParkRainNight', 'placeTeaHouse',
    'placeStationNight', 'placeStationNightWinter', 'placeStationRainNight', 'placeStationRainNightWinter',
    'specialLimitUpCar', 'specialLimitUpRain', 'specialLimitUpSnowWinter',
  ].map(name => ({ ...scene(name, name), group: 'result' })),
  ...['blindDateWalkWinter', 'reunionWalkPark'].map(name => ({ ...card(name, name, 'result'), kind: 'illustration' })),
  { src: 'racecourseCardWinter', group: 'result', asset: 'src/assets/weekend/racecourse-card-winter.webp', size: [212, 224], format: 'webp', quality: 90 },
  { src: 'proofRoomMay', group: 'result', asset: 'src/assets/chapter-interlude/proofRoomMay.webp', size: [195, 422], format: 'webp', quality: 90 },
  // 맑은 밤 공원(여름·겨울)과 카드 결과의 새 장소 여섯 곳. 원화는 art-inbox/cards2에 있다
  ...[
    'placeParkNight', 'placeParkNightWinter', 'placeBirthdayHall', 'placeHairSalon',
    'placeOptician', 'placeDentist', 'placeCarInspection', 'placePoliceBox',
  ].map(name => redo({ ...scene(name, name), group: 'result2' })),
  // 식당·마트·빵집·지하철·낮의 역 앞·작은 공연장 여덟 곳. 원화는 art-inbox/cards2에 있다
  ...[
    'placeHotpotDiner', 'placeNoodleStall', 'placeMalaDiner', 'placeMart',
    'placeBakery', 'placeSubway', 'placeStationDay', 'placeSmallStage',
  ].map(name => redo({ ...scene(name, name), group: 'result3' })),
  // 겨울 맑은 낮의 역 앞. 원화는 art-inbox/cards2에 있다
  redo({ ...scene('placeStationDayWinter', 'placeStationDayWinter'), group: 'result4' }),
];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const only = process.argv.slice(2);
  const unknown = only.filter(src => !JOBS.some(job => job.src === src));
  if (unknown.length) throw new Error(`표에 없는 원화 이름: ${unknown.join(', ')}`);
  const entries = JSON.parse(readFileSync(join(root, 'tests/fixtures/art/provenance.json'), 'utf8'));
  const records = readdirSync(join(root, 'docs/art/v2-1')).filter(name => name.endsWith('.md')).map(name => `docs/art/v2-1/${name}`);
  for (const job of JOBS.filter(job => !only.length || only.includes(job.src))) {
    const from = join(root, 'art-inbox', job.dir ?? '', `${job.src}.png`);
    // 이름 없이 모두 넣을 때는 아직 오지 않은 원화를 건너뛴다(이름을 준 원화가 없으면 읽기 오류로 멈춘다)
    if (!only.length && !existsSync(from)) {
      console.log(`${job.src}\t원화가 아직 없어 건너뜀 (${job.asset})`);
      continue;
    }
    const input = readFileSync(from);
    let image = sharp(input);
    if (job.size) image = image.resize(job.size[0], job.size[1], { fit: 'cover', position: 'centre', kernel: 'lanczos3' });
    image = image.removeAlpha();
    image = job.format === 'png' ? image.png({ compressionLevel: 9, adaptiveFiltering: true })
      : image.webp({ quality: job.quality, effort: 6, smartSubsample: true });
    const output = await image.toBuffer();
    writeFileSync(join(root, job.asset), output);
    const original = sha256(input);
    const { source, capture } = GROUPS[job.group];
    const at = entries.findIndex(item => item.assets && job.asset in item.assets);
    const before = at >= 0 ? entries[at].originalSha256 : undefined;
    const entry = { kind: job.kind ?? 'scene', method: 'ImageGen', source, rights, review: GROUPS[job.group].review ?? review, capture, originalSha256: original, assets: { [job.asset]: sha256(output) } };
    if (at >= 0) entries[at] = entry;
    else entries.push(entry);
    // 예전 원화 SHA-256이 적힌 기록은 새 값으로 바꾼다
    if (before && before !== original) {
      for (const record of records) {
        const text = readFileSync(join(root, record), 'utf8');
        if (text.includes(before)) writeFileSync(join(root, record), text.replaceAll(before, original));
      }
    }
    const meta = await sharp(output).metadata();
    console.log(`${job.src}\t${job.asset}\t${meta.width}×${meta.height}\t${output.length}바이트\t${original}${before && before !== original ? '\t(원화 바뀜)' : ''}`);
  }
  writeFileSync(join(root, 'tests/fixtures/art/provenance.json'), JSON.stringify(entries, null, 2) + '\n');
  const missing = [...new Set(Object.values(GROUPS).flatMap(group => [group.source, group.capture]))].filter(path => !existsSync(join(root, path)));
  if (missing.length) console.log(`아직 없는 기록·캡처(test:assets 전에 만든다): ${missing.join(', ')}`);
}
