import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/ui/style.css';
import '../../src/ui/console-ui.css';
import '../../src/ui/chapter-more.css';
import '../../src/ui/settings.css';
import '../../src/ui/reading-layout.css';
import { BackButton } from '../../src/ui/BackButton.tsx';
import { ConfirmationDialog } from '../../src/ui/ConfirmationDialog.tsx';
import { PlaceResult } from '../../src/ui/PlaceResult.tsx';
import { LifeChoiceActions } from '../../src/ui/LifeChoiceActions.tsx';
import { LifeChoiceDialog } from '../../src/ui/LifeChoiceDialog.tsx';
import { FullVersionDialog } from '../../src/ui/FullVersionDialog.tsx';
import { SummaryDetails } from '../../src/ui/SummaryDetails.tsx';
import {
  ActionButton, ActionLink, ActionRow, CompactFilterButton,
  DisclosureButton, EmptyState, IconButton, Panel, PanelHeader,
  SceneActionButton, StatusBadge, TabBar, TabButton, TextButton,
} from '../../src/ui/UiChrome.tsx';
import actions from '../../docs/design-system/actions.json';
import './catalog.css';

const sections = [
  ['actions', '버튼'],
  ['selection', '선택'],
  ['panels', '패널'],
  ['registry', '행동 등록'],
] as const;

type ConfirmationState = 'closed' | 'ready' | 'saving' | 'failed' | 'legacy';

function Catalog() {
  const [tab, setTab] = useState('종목');
  const [filter, setFilter] = useState('보유');
  const [expanded, setExpanded] = useState(false);
  const [hudPressed, setHudPressed] = useState(false);
  const [result, setResult] = useState('—');
  const [confirmation, setConfirmation] = useState<ConfirmationState>('closed');
  const [reading, setReading] = useState(false);
  const [fullVersion, setFullVersion] = useState(false);
  const [lifeChoice, setLifeChoice] = useState<'closed' | 'offer' | 'walk'>('closed');
  const trigger = useRef<HTMLButtonElement | null>(null);
  const lifeTrigger = useRef<HTMLButtonElement>(null);
  const restoreLifeFocus = useRef(false);
  const open = confirmation !== 'closed';
  const lifeOpen = lifeChoice !== 'closed';
  const walk = lifeChoice === 'walk';
  const saving = confirmation === 'saving';

  useEffect(() => {
    if (!open) trigger.current?.focus({ preventScroll: true });
  }, [open]);

  useLayoutEffect(() => {
    if (!lifeOpen && restoreLifeFocus.current) lifeTrigger.current?.focus({ preventScroll: true });
  }, [lifeOpen]);

  useEffect(() => {
    // 생활 창을 닫을 때 뒤로 가기용 방문 기록도 빠진다. 브라우저가 초점을 재설정한 뒤에도 돌려준다.
    let frame = 0;
    const restoreAfterBack = () => {
      if (!restoreLifeFocus.current) return;
      restoreLifeFocus.current = false;
      frame = requestAnimationFrame(() => lifeTrigger.current?.focus({ preventScroll: true }));
    };
    window.addEventListener('popstate', restoreAfterBack);
    return () => {
      window.removeEventListener('popstate', restoreAfterBack);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!saving) return;
    const timer = window.setTimeout(() => {
      setResult('저장 완료');
      setConfirmation('closed');
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [saving]);

  function openConfirmation(button: HTMLButtonElement, state: 'ready' | 'failed' | 'legacy') {
    trigger.current = button;
    setConfirmation(state);
  }

  function dismissConfirmation() {
    if (!saving) setConfirmation('closed');
  }

  function closeLifeChoice() {
    restoreLifeFocus.current = true;
    setLifeChoice('closed');
  }

  return (
    <div id="stage" className="catalog-stage" data-chapter-edition="">
      <main id="catalog" className="catalog-scroll" aria-label="공통 UI 카탈로그" inert={open || lifeOpen || reading}>
        <div id="catalog-top"><PanelHeader title="공통 UI 카탈로그" density="compact" /></div>
        <nav className="catalog-nav" aria-label="카탈로그 목차">
          {sections.map(([id, title]) =>
            <TextButton key={id} data-section={id} onClick={() => { location.hash = id; }}>{title}</TextButton>)}
        </nav>
        <p>최근 조작 <output id="catalog-result">{result}</output></p>

        <section id="actions" aria-labelledby="actions-title" className="catalog-section">
          <h2 id="actions-title">버튼</h2>
          <div data-specimen="ActionRow">
            <ActionRow data-specimen="ActionButton">
              <ActionButton data-check="secondary" onClick={() => setResult('닫기')}>닫기</ActionButton>
              <ActionButton variant="primary" data-check="primary" onClick={() => setResult('확인')}>확인</ActionButton>
            </ActionRow>
            <ActionRow className="catalog-row">
              <ActionButton variant="sell" data-check="disabled" disabled>매도</ActionButton>
              <ActionButton variant="buy" data-check="buy" onClick={() => setResult('매수')}>매수</ActionButton>
            </ActionRow>
          </div>
          <div className="catalog-controls">
            <TextButton data-specimen="TextButton" data-check="text" onClick={() => setResult('이용 안내')}>이용 안내</TextButton>
            <BackButton data-specimen="BackButton" data-check="back" label="목록으로" showLabel onClick={() => setResult('목록으로')} />
            <IconButton data-specimen="IconButton" data-check="icon" icon="gear" label="설정" placement="hud" iconOn={hudPressed}
              aria-pressed={hudPressed} onClick={() => setHudPressed(!hudPressed)} />
          </div>
          <div className="catalog-scene">
            <div className="catalog-scene-frame">
              <SceneActionButton data-specimen="SceneActionButton" data-check="scene" onClick={() => setResult('잠자기')}>잠자기</SceneActionButton>
            </div>
          </div>
        </section>

        <section id="selection" aria-labelledby="selection-title" className="catalog-section">
          <h2 id="selection-title">선택</h2>
          <TabBar className="chapter-more-tabs" data-specimen="TabBar" aria-label="증권">
            {['종목', '내 주식', '주문'].map((name, index) =>
              <TabButton data-specimen={index === 0 ? 'TabButton' : undefined} key={name} id={`sample-tab-${index}`}
                aria-controls={`sample-panel-${index}`} disabled={index === 2} selected={tab === name} onClick={() => setTab(name)}>{name}</TabButton>)}
          </TabBar>
          {['종목', '내 주식', '주문'].map((name, index) =>
            <div key={name} id={`sample-panel-${index}`} role="tabpanel" aria-labelledby={`sample-tab-${index}`} hidden={name !== tab}>{name}</div>)}
          <div role="group" aria-label="종목 필터" className="ui-filter-group" data-specimen="CompactFilterButton">
            {['보유', '관심', '전체'].map(name =>
              <CompactFilterButton key={name} selected={filter === name} onClick={() => setFilter(name)}>{name}</CompactFilterButton>)}
          </div>
          <DisclosureButton data-specimen="DisclosureButton" data-check="disclosure" aria-controls="catalog-disclosure"
            expanded={expanded} onClick={() => setExpanded(!expanded)}>종목 정보</DisclosureButton>
          <p id="catalog-disclosure" hidden={!expanded}>보유 수량 12주</p>
          <div data-check="summary-details">
            <SummaryDetails label="주식" summary={<span className="summary-values"><span>평가 금액 1,240,000원</span><span>+12,000원</span></span>}>
              <p>보유 종목 2개</p>
            </SummaryDetails>
          </div>
          <div data-check="summary-details-line">
            <SummaryDetails oneLine label="이번 달" summary="생활 지출 -820,000원"><p>월세 -500,000원</p></SummaryDetails>
          </div>
        </section>

        <section id="panels" aria-labelledby="panels-title" className="catalog-section">
          <h2 id="panels-title">패널</h2>
          <Panel data-specimen="Panel">
            <div data-specimen="PanelHeader">
              <PanelHeader title="뉴스" icon="news" onClose={() => setResult('뉴스 닫기')} />
            </div>
            <div data-specimen="EmptyState">
              <EmptyState icon="chart" title="보유 종목 없음" action={{ label: '종목 보기', onClick: () => setResult('종목 보기') }} />
            </div>
          </Panel>
          <div className="catalog-controls" data-specimen="StatusBadge">
            <StatusBadge label="소문" />
            <StatusBadge label="공식 발표" />
            <StatusBadge label="생활" />
            <StatusBadge label="신용" />
            <StatusBadge label="친구" />
            <StatusBadge label="공지" />
          </div>
          <ActionRow>
            <ActionButton data-check="open-dialog" onClick={event => openConfirmation(event.currentTarget, 'ready')}>나가기 확인</ActionButton>
            <ActionButton data-check="open-error" onClick={event => openConfirmation(event.currentTarget, 'failed')}>저장 실패</ActionButton>
          </ActionRow>
          <ActionRow>
            <ActionButton data-check="open-legacy" onClick={event => openConfirmation(event.currentTarget, 'legacy')}>로그아웃 확인</ActionButton>
            <ActionButton ref={lifeTrigger} data-check="open-life" onClick={() => setLifeChoice('offer')}>생활 카드 열기</ActionButton>
          </ActionRow>
          <ActionRow>
            <ActionButton data-check="read-result" onClick={() => setReading(true)}>선택 결과 보기</ActionButton>
            <ActionButton data-check="open-full-version" onClick={() => setFullVersion(true)}>전체 버전 창</ActionButton>
          </ActionRow>
          <div className="test-entry" data-specimen="ActionLink">
            <ActionLink className="tb" href="#catalog-top">목차로</ActionLink>
          </div>
        </section>

        <section id="registry" aria-labelledby="registry-title" className="catalog-section">
          <h2 id="registry-title">행동 등록</h2>
          {actions.map(action => (
            <article key={action.id} data-action={action.id}>
              <h3>{action.title}</h3>
              <p><code>{action.component} · src/ui/{action.source}</code></p>
              <dl>
                <dt>진입 경로</dt>
                {Object.entries(action.routes).map(([route, file]) => <dd key={route}>{route} · <code>{file}</code></dd>)}
                <dt>검수 상태</dt>
                <dd>{action.states.join(' · ')}</dd>
                <dt>허용 차이</dt>
                {action.differences.map(difference => <dd key={difference}>{difference}</dd>)}
              </dl>
            </article>
          ))}
        </section>
      </main>
      {open && (confirmation === 'legacy' ?
        <ConfirmationDialog data-specimen="ConfirmationDialog" legacy still idPrefix="catalog-logout"
          title="로그아웃할까요?" description="이 기기의 기록은 남아요."
          cancel={{ label: '그만두기', onClick: dismissConfirmation }}
          confirm={{ label: '로그아웃', onClick: () => {
            setResult('로그아웃');
            dismissConfirmation();
          } }} />
        : <ConfirmationDialog data-specimen="ConfirmationDialog" placement="stage" idPrefix="catalog-exit"
          title="게임에서 나가시겠어요?" description="진행을 저장하고 로비로 돌아가요."
          feedback={confirmation === 'failed' && <p className="t9" role="alert">기록을 저장할 수 없어요. 다시 시도해 주세요.</p>}
          busy={saving} focus={saving ? 'dialog' : confirmation === 'failed' ? 'confirm' : 'cancel'}
          cancel={{ label: '계속하기', onClick: dismissConfirmation }}
          confirm={{ label: '로비로 나가기', onClick: () => setConfirmation('saving') }} />)}
      {reading && <PlaceResult text="배는 든든하다. 내일 점심은 김밥이다." cash={-28000} onClose={() => setReading(false)} />}
      {fullVersion && (
        <div className="catalog-full-version">
          <FullVersionDialog mode="store" price="₩2,900"
            onBuy={() => setResult('구매')} onRestore={() => setResult('구매 복원')}
            onRetry={() => setResult('다시 시도')} onLater={() => setFullVersion(false)} />
        </div>
      )}
      {lifeOpen && (
        <LifeChoiceDialog title={walk ? '같이 걸을까' : '약속'} description={walk ? '공원에서 함께 걷기로 했다.' : '산책할 시간이 있을까?'}
          hasArt={false} focusableContent focusKey={lifeChoice} still
          onDismiss={() => walk ? setLifeChoice('offer') : closeLifeChoice()}
          actions={<LifeChoiceActions choices={walk ? [
            { key: 'walk', label: '같이 걷는다', variant: 'primary', onClick: () => {
              setResult('같이 걷는다');
              closeLifeChoice();
            } },
            { key: 'previous', label: '이전', onClick: () => setLifeChoice('offer') },
          ] : [
            { key: 'park', label: '산책을 제안한다', minutes: 30, onClick: () => setLifeChoice('walk') },
            { key: 'tea', label: '차를 마신다', disabled: true, onClick: () => setResult('차를 마신다') },
          ]} />} />
      )}
    </div>
  );
}

createRoot(document.getElementById('catalog-root')!).render(<Catalog />);
