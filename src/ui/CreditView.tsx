// 신용(빚투) 화면 (기획서 7장 "친구 피드백 뒤 결정"): 내 주식 머리의 신용 칸(빌린 돈·담보 비율·갚기)과 갚기 화면.
// 마이너스 통장(현금이 0 아래, "주문 가능"의 빨간 숫자)과 헷갈리지 않게 늘 "신용"이라는 이름을 붙이고, 빌린 돈은 본문 색에 -로 쓴다(UI_RULES 색).
// 계산은 엔진(src/engine/player.ts), 수치는 src/data/money.ts CREDIT.

import { useState } from 'react';
import { CREDIT } from '../data/money.ts';
import type { GameTime } from '../engine/clock.ts';
import { debtOf, marginRatio, repayCredit } from '../engine/player.ts';
import { Icon } from './art.tsx';
import { BackButton } from './BackButton.tsx';
import { ratioText, ratioWarn } from './credit.ts';
import { won } from './format.ts';
import { save, type Game } from './game.ts';
import { useBackStep } from './backstep.ts';
import { play } from './sound.ts';
import { ActionButton, PanelHeader } from './UiChrome.tsx';

/** 내 주식 머리: 빌린 돈이 있을 때만. 빌린 돈, 담보 비율(기준에 가까우면 노랑), 갚기 */
export function CreditBox({ game, t, onRepay }: { game: Game; t: GameTime; onRepay: () => void }) {
  const a = game.account;
  const debt = debtOf(a);
  if (debt <= 0) return null;
  const r = marginRatio(a, game.world, t);
  const short = a.credit?.short !== undefined;
  return (
    <div className="cash two credit-box px6">
      <span className="kv">
        <span className="t9 sub">신용 빌린 돈</span>
        <span className="t11 down">−{won(debt)}원</span>
      </span>
      <span className="kv mid">
        <span className="t9">
          <span className="sub">담보 비율 </span>
          <span className={ratioWarn(r) || short ? 'warn-t' : ''}>
            {ratioText(r)}
            {short ? ' · 내일 반대매매' : ''}
          </span>
        </span>
        <button type="button" className="repay-btn px6 t9" onClick={onRepay}>
          갚기
        </button>
      </span>
    </div>
  );
}

/** 갚기 화면: 현금으로 갚을 수 있는 만큼(현금과 빌린 돈 중 작은 쪽) 한 번에 갚는다. 장이 닫혀 있어도 된다 */
export function RepayView({ game, t, onClose }: { game: Game; t: GameTime; onClose: () => void }) {
  const a = game.account;
  const [done, setDone] = useState<number | null>(null);
  useBackStep(true, 3, onClose);
  const debt = debtOf(a);
  const cash = Math.max(0, a.cash);
  const pay = Math.min(cash, debt);
  const r = marginRatio(a, game.world, t);
  const go = () => {
    const x = repayCredit(a, game.world, t);
    if (x <= 0) return;
    save(game);
    play('sell');
    setDone(x);
  };
  if (done != null) return <RepayDone paid={done} left={debtOf(a)} onOk={onClose} />;
  return (
    <div className="over trade-repay">
      <PanelHeader className="bar trade-header" title={<span className="t11b">신용 갚기</span>} leading={<BackButton label="내 주식으로" className="ic" onClick={onClose} />} />
      <div className="scroll trade-repay-scroll">
        <div className="qty trade-qty">
          <div>
            <span className="t9 sub">갚을 돈</span>
            <strong className="t14 big">{won(pay)}<small>원</small></strong>
          </div>
          <div>
            <span className="t9 sub">갚고 나면 남는 빚</span>
            <strong className="t11b">{won(debt - pay)}원</strong>
          </div>
        </div>
        {pay === 0 && (
          <p className="t9 qwarn" role="status">
            {debt > 0 ? '현금이 없어요. 주식을 팔면 빌린 돈부터 갚아요.' : '갚을 신용이 없어요.'}
          </p>
        )}
        <div className="sum">
          <div className="kv">
            <span className="t9 sub">신용 빌린 돈</span>
            <span className="t9 down">−{won(debt)}원</span>
          </div>
          <div className="kv">
            <span className="t9 sub">보유 현금</span>
            <span className={`t9${a.cash < 0 ? ' down' : ''}`}>{won(a.cash)}원</span>
          </div>
          <div className="kv">
            <span className="t9 sub">담보 비율</span>
            <span className={`t9${ratioWarn(r) ? ' warn-t' : ''}`}>
              {ratioText(r)} <span className="sub">(기준 {ratioText(CREDIT.keepRatio)})</span>
            </span>
          </div>
          <div className="kv">
            <span className="t9 sub">이자</span>
            <span className="t9">연 {Math.round(CREDIT.rate * 1000) / 10}% · 매일 붙어요</span>
          </div>
        </div>
      </div>
      <div className="acts">
        <ActionButton variant="tradeConfirm" disabled={pay <= 0} onClick={go}>
          {pay > 0 ? `${won(pay)}원 갚기` : '갚기'}
        </ActionButton>
      </div>
    </div>
  );
}

function RepayDone({ paid, left, onOk }: { paid: number; left: number; onOk: () => void }) {
  return (
    <div className="over done trade-done">
      <Icon className="trade-done-mark" name="check" size={56} />
      <span className="t14">{won(paid)}원을 갚았어요</span>
      <span className="t9 sub">{left > 0 ? `남은 빌린 돈 ${won(left)}원` : '빌린 돈이 없어요'}</span>
      <div className="acts">
        <ActionButton variant="tradeConfirm" onClick={onOk}>
          확인
        </ActionButton>
      </div>
    </div>
  );
}
