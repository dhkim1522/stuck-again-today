import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GuideNote } from '../../../../src/ui/GuideNote';
import { SceneClock } from '../../../../src/ui/SceneClock';
import { ActionButton } from '../../../../src/ui/UiChrome';
import { Icon } from '../../../../src/ui/art';
import { won } from '../../../../src/ui/format';

const params = new URLSearchParams(location.search);
const caption = params.get('option') !== '2';
const scene = (name: string) => '../../../../src/assets/redesign/scenes/' + name + '.png';
const cases = {
  a: { place:'고깃집', time:'19:30', image:'../../../../art-inbox/cards2/placeRestaurant.png',
    lines:['배는 든든하다.', '내일 점심은 김밥이다.'], cost:28000, back:scene('homeNight') },
  b: { place:'병원', time:'10:30', image:'../../../../art-inbox/cards2/placeClinic.png',
    lines:['약 먹을 정도는 아니라고 한다.', '석 달 뒤에 또 오라고 한다.'], cost:0, back:scene('dayOffice') },
  c: { place:'회사', time:'12:40', image:scene('dayOffice'),
    lines:['맛있게 먹고 있다고 했다.', '엄마는 다음 달 것도', '벌써 담갔다고 했다.'], cost:0, back:scene('dayOffice') },
};
const key = params.get('case');
const item = cases[key === 'b' || key === 'c' ? key : 'a'];
const text = item.lines.join(' ');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function fit() {
  const scale = Math.min(1, innerWidth / 390);
  return { transform:'scale(' + scale + ')', height: Math.min(844, innerHeight / scale) };
}

function Preview() {
  const [size, setSize] = useState(fit);
  const [phase, setPhase] = useState('enter');
  const closed = phase === 'closed';
  const close = () => setPhase(reduced.matches ? 'closed' : 'leaving');
  useEffect(() => {
    const resize = () => setSize(fit());
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  useEffect(() => {
    if (phase === 'leaving') {
      const id = setTimeout(() => setPhase('closed'), 180);
      return () => clearTimeout(id);
    }
  }, [phase]);
  const place = closed ? (item === cases.a ? '집' : '회사') : item.place;
  return <main id="stage" className={reduced.matches ? 'reduce-motion' : ''} style={size}>
    <img id="scene" src={closed ? item.back : item.image} alt={place}
      onLoad={() => requestAnimationFrame(() => setPhase(p => p === 'enter' ? 'read' : p))}/>
    <div className="hud"><SceneClock time={item.time} place={place}/></div>
    {!closed && phase !== 'enter' && <div className={'reading ' + phase} onClick={close}>
      {caption ?
        <ActionButton variant="bare" className="opening" aria-label={text + ' 결과 닫기'}>
          <span className="cap px6 t11" style={{ bottom:'6%', textAlign:'left' }}>
            {item.lines.map(line => <span className="ln on" key={line}>{line}</span>)}
            <span className="cue"><Icon name="chevron-down" size={20}/></span>
          </span>
        </ActionButton> :
        <GuideNote placement="scene" line={{ id:'result', text }} onClose={close} closeLabel="결과 닫기"/>}
      {item.cost > 0 && <span className="receipt reduce-motion" style={caption ?
        { bottom:'calc(6% + 116px)', left:16 } : { top:176, right:16 }}>
        <strong className="choice-amount">-{won(item.cost)}원</strong>
      </span>}
    </div>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<Preview/>);
