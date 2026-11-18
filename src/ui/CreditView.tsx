// 신용(빚투) 화면 (기획서 7장 "친구 피드백 뒤 결정"): 내 주식 머리의 신용 칸(빌린 돈·담보 비율·갚기)과 갚기 화면.
// 마이너스 통장(현금이 0 아래, "주문 가능"의 빨간 숫자)과 헷갈리지 않게 늘 "신용"이라는 이름을 붙이고, 빌린 돈은 본문 색에 -로 쓴다(UI_RULES 색).
// 계산은 엔진(src/engine/player.ts), 수치는 src/data/money.ts CREDIT.

import { useEffect, useRef, useState } from 'react';
import { CREDIT } from '../data/money.ts';
import type { GameTime } from '../engine/clock.ts';
import { debtOf, marginRatio, repayCredit } from '../engine/player.ts';
import { CHECK, Icon } from './art.tsx';
import { ratioText, ratioWarn } from './credit.ts';
import { won } from './format.ts';
import { save, world, type Game } from './game.ts';
import { useBackStep } from './backstep.ts';
import { play } from './sound.ts';

/** 내 주식 머리: 빌린 돈이 있을 때만. 빌린 돈, 담보 비율(기준에 가까우면 노랑), 갚기 */
export function CreditBox({ game, t, onRepay }: { game: Game; t: GameTime; onRepay: () => void }) {
  const a = game.account;
  const debt = debtOf(a);
  if (debt <= 0) return null;
  const r = marginRatio(a, world, t);
  const short = a.credit?.short !== undefined;
  return (
    <div className="cash two credit-box px6">
      <span className="kv">
        <span className="t9 sub">신용 빌린 돈</span>
        <span className="t11">-{won(debt)}원</span>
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
  const r = marginRatio(a, world, t);
  const go = () => {
    const x = repayCredit(a, world, t);
    if (x <= 0) return;
    save(game);
    play('sell');
    setDone(x);
  };
  if (done != null) return <RepayDone paid={done} left={debtOf(a)} onOk={onClose} />;
  return (
    <div className="over">
      <div className="bar">
        <button type="button" className="ic" aria-label="내 주식으로" onClick={onClose}>
          <Icon name="back" />
        </button>
        <span className="nm">
          <span className="t11b">신용 갚기</span>
        </span>
      </div>
      <div className="order-info scroll">
        <div className="qty">
          <span className="t9 sub">갚을 돈</span>
          <span className="t14 big">{won(pay)}원</span>
          <span className={`t9 ${pay > 0 ? 'sub' : 'qwarn'}`}>{pay > 0 ? (pay >= debt ? '빌린 돈을 모두 갚아요' : '현금만큼 갚아요') : '현금이 없어요. 주식을 팔면 빌린 돈부터 갚아요.'}</span>
        </div>
        <div className="sum px6">
          <div className="kv">
            <span className="t9 sub">신용 빌린 돈</span>
            <span className="t9">-{won(debt)}원</span>
          </div>
          <div className="kv">
            <span className="t9 sub">주문 가능</span>
            <span className={`t9${a.cash < 0 ? ' up' : ''}`}>{won(a.cash)}원</span>
          </div>
          <div className="kv">
            <span className="t9 sub">담보 비율</span>
            <span className={`t9${ratioWarn(r) ? ' warn-t' : ''}`}>
              {ratioText(r)} <span className="sub">(기준 {ratioText(CREDIT.keepRatio)})</span>
            </span>
          </div>
          <div className="kv">
            <span className="t9 sub">이자</span>
            <span className="t9">연 {Math.round(CREDIT.rate * 1000) / 10}% · 날마다</span>
          </div>
        </div>
      </div>
      <div className="acts">
        <button type="button" className="act ok px6 t11b" disabled={pay <= 0} onClick={go}>
          {pay > 0 ? `${won(pay)}원 갚기` : '갚기'}
        </button>
      </div>
    </div>
  );
}

function RepayDone({ paid, left, onOk }: { paid: number; left: number; onOk: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    g.fillStyle = getComputedStyle(c).getPropertyValue('--sun').trim();
    CHECK.forEach((row, y) => [...row].forEach((ch, x) => ch === 'c' && g.fillRect(x, y + 2, 1, 1)));
  }, []);
  return (
    <div className="over done">
      <canvas ref={ref} width={18} height={18} aria-hidden="true" />
      <span className="t14">{won(paid)}원을 갚았어요</span>
      <span className="t9 sub">{left > 0 ? `남은 빌린 돈 ${won(left)}원` : '빌린 돈이 없어요'}</span>
      <div className="acts" style={{ alignSelf: 'stretch', marginTop: 24, padding: 0 }}>
        <button type="button" className="act ok px6 t11b" onClick={onOk}>
          확인
        </button>
      </div>
    </div>
  );
}
