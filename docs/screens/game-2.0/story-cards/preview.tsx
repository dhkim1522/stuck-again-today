// 점심 내기와 수익 인증방 카드의 글을 실제 카드 부품으로 띄우는 검수 화면.
// 판을 처음부터 플레이하지 않고 주소의 #offer, #result, #room 으로 상태를 고른다.
import { createRoot } from 'react-dom/client';
import '../../../../src/ui/style.css';
import '../../../../src/ui/console-ui.css';
// 게임 화면이 쓰는 스타일을 같은 순서로 불러온다
import { Stage } from '../../../../src/ui/App.tsx';
import { HOLIDAYS } from '../../../../src/data/holidays.ts';
import { seededLifeMarketsV3 } from '../../../../src/data/lifeMarkets.ts';
import { PROOF_ROOM_STORY } from '../../../../src/data/stories/proofRoom.ts';
import { TIME } from '../../../../src/data/time.ts';
import { openChapterMarket } from '../../../../src/engine/chapterMarket.ts';
import { createChapterProgress } from '../../../../src/engine/chapterProgress.ts';
import { bundleFactIds, bundleWindows } from '../../../../src/engine/lifeStoryBundle.ts';
import { applyLunchChoice, isLunchScheduled } from '../../../../src/engine/lunchBet.ts';
import { sync } from '../../../../src/engine/player.ts';
import { BlindDateCard } from '../../../../src/ui/BlindDateCard.tsx';
import { playingSession } from '../../../../src/ui/chapterPlay.ts';
import { newGame } from '../../../../src/ui/game.ts';
import { bundleCardDetails, chooseBundleCard } from '../../../../src/ui/lifeStoryBundle.ts';
import { lunchCardDetails } from '../../../../src/ui/lunchBet.ts';
import { proofRoomWindows } from '../../../../src/ui/proofRoomText.ts';

const market = seededLifeMarketsV3('32534ebd44983280d56ed04352c9a016')[0]!;
const { world } = openChapterMarket(market, HOLIDAYS);
const game = newGame('검수', market.entryDate, world);
const progress = { ...createChapterProgress('story-cards', { age: 29, target: 0, market }, game.account), facts: [] };
playingSession(game, progress, problem => { throw new Error(String(problem)); }, async (_, saved) => ({ ok: true, progress: saved }));

function goTo(day: number, minute: number) {
  if (game.account.at.day < day) {
    game.account.at = { day, minute: TIME.wakeMinute - 1 };
    game.account.livingPaidThrough = world.calendar.epochDayOf(day) - 1;
  }
  sync(game.account, world, { day, minute });
  game.clock = { ...game.clock, game: { day, minute } };
}

/** 첫 점심 내기의 제안 카드, 또는 첫 종목을 고르고 20시가 된 결과 카드 */
function lunch(result: boolean) {
  let day = game.account.startDay;
  while (day < game.life!.deadline.day && !isLunchScheduled(game.account, world, day)) day++;
  goTo(day, 12 * 60 + 15);
  if (result) {
    applyLunchChoice(game.account, world, game.clock.game, 'join');
    applyLunchChoice(game.account, world, game.clock.game, 'pick-0');
    goTo(day, TIME.afterClose + 1);
  }
  return lunchCardDetails(game, game.clock.game);
}

/** 초대를 받아들인 다음 날의 공지. 종목 이름이 채워진 글을 확인한다 */
async function room() {
  const find = (step: string) => proofRoomWindows(
    bundleWindows(29, game.account, game.life!.deadline, bundleFactIds(game.life!.facts), world.calendar), world.calendar)
    .find(window => window.card.story === PROOF_ROOM_STORY && window.step === step)!;
  const invite = find('proof-room-invite');
  goTo(invite.from.day, invite.from.minute);
  await chooseBundleCard(game, invite.step, 'join');
  const notice = find('proof-room-notice');
  goTo(notice.from.day, notice.from.minute);
  return bundleCardDetails(game, notice.from).find(card => card.id === notice.step);
}

const card = location.hash === '#room' ? await room() : lunch(location.hash === '#result');
if (!card) throw new Error('카드가 열리지 않았다');
createRoot(document.getElementById('root')!).render(<Stage>
  <BlindDateCard card={card} pending={false} cash={game.account.cash} onChoose={() => {}} onDismiss={() => {}} />
</Stage>);
