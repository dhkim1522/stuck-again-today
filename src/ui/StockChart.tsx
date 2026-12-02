import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import type { GameWorld } from '../engine/player.ts';
import { useBackStep } from './backstep.ts';
import { won } from './format.ts';
import { MINUTE_INTERVALS, stockChartData, type ChartBar, type ChartInterval } from './stockChartData.ts';
import './stock-chart.css';

export interface ChartEvent {
  date: string;
  minute: number;
  kind: 'news' | 'buy' | 'sell';
  text: string;
}

const DAY_INTERVALS = [['d', '일'], ['w', '주'], ['m', '월']] as const;
const EVENT_ICONS = { news: '◆', buy: '▲', sell: '▼' };
const EVENT_LABELS = { news: '소식', buy: '매수', sell: '매도' };
const shortDate = (date: string) => date.slice(5).replace('-', '/');
const barKey = (bar: ChartBar) => bar.date + ':' + bar.minute;

function pointText(bar: ChartBar, interval: ChartInterval) {
  if (interval === 1) return formatMinute(bar.minute);
  if (typeof interval === 'number') {
    const start = formatMinute(bar.minute);
    const end = formatMinute(bar.endMinute);
    return start === end ? start : start + '–' + end;
  }
  return bar.date === bar.endDate ? shortDate(bar.date) : shortDate(bar.date) + '–' + shortDate(bar.endDate);
}

function axisText(bar: ChartBar, interval: ChartInterval) {
  if (typeof interval === 'number') return formatMinute(bar.minute);
  if (interval === 'm') return bar.date.slice(0, 7).replace('-', '/');
  return shortDate(bar.date);
}

function barEvents(bars: ChartBar[], events: ChartEvent[]) {
  const byBar = new Map<number, ChartEvent[]>();
  for (const event of events) {
    const index = bars.findIndex(bar =>
      (event.date > bar.date || (event.date === bar.date && event.minute >= bar.minute)) &&
      (event.date < bar.endDate || (event.date === bar.endDate && event.minute <= bar.endMinute)));
    if (index < 0) continue;
    const matches = byBar.get(index) ?? [];
    matches.push(event);
    byBar.set(index, matches);
  }
  return byBar;
}

function niceStep(span: number) {
  const unit = 10 ** Math.floor(Math.log10(Math.max(1, span / 3)));
  return Math.round(([1, 2, 2.5, 5, 10].find(value => value * unit >= span / 3) ?? 10) * unit);
}

interface Plot {
  timeLeft: number;
  timeRight: number;
}

function drawChart(
  canvas: HTMLCanvasElement,
  bars: ChartBar[],
  interval: ChartInterval,
  selected: number,
  events: Map<number, ChartEvent[]>,
  upToday: boolean,
): Plot | null {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height || !bars.length) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const scale = window.devicePixelRatio || 1;
  const pixelWidth = Math.round(width * scale);
  const pixelHeight = Math.round(height * scale);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.font = '13px GameUI, sans-serif';
  ctx.textBaseline = 'middle';

  const style = getComputedStyle(canvas);
  const ink = style.getPropertyValue('--ink').trim();
  const sub = style.getPropertyValue('--sub').trim();
  const up = style.getPropertyValue('--up').trim();
  const down = style.getPropertyValue('--down').trim();
  const sun = style.getPropertyValue('--sun').trim();
  const axis = style.getPropertyValue('--line').trim();
  const panel = style.getPropertyValue('--bg').trim();
  const movement = upToday ? up : down;
  const price = bars[bars.length - 1]!.close;
  const min = Math.min(...bars.map(bar => bar.low));
  const max = Math.max(...bars.map(bar => bar.high));
  const air = Math.max((max - min) * 0.12, max === min ? Math.ceil(max * 0.002) : 1);
  const step = niceStep(max - min + air * 2);
  const low = Math.max(0, Math.floor((min - air) / step) * step);
  const high = Math.ceil((max + air) / step) * step;
  const top = 14;
  const bottom = height - (events.size ? 43 : 28);
  const axisWidth = Math.ceil(ctx.measureText(won(high)).width) + 18;
  const edge = width - axisWidth;
  const left = 12;
  const right = edge - 9;
  const spacing = (right - left) / Math.max(1, interval === 1 ? bars.length - 1 : bars.length);
  const x = (index: number) => bars.length === 1 ? (left + right) / 2
    : left + (index + (interval === 1 ? 0 : 0.5)) * spacing;
  const y = (value: number) => bottom - (value - low) / (high - low) * (bottom - top);

  function line(fromX: number, fromY: number, toX: number, toY: number) {
    ctx!.beginPath();
    ctx!.moveTo(fromX, fromY);
    ctx!.lineTo(toX, toY);
    ctx!.stroke();
  }

  const priceY = y(price);
  ctx.textAlign = 'right';
  ctx.lineWidth = 1;
  for (let tick = low; tick <= high; tick += step) {
    const row = y(tick);
    ctx.strokeStyle = axis;
    ctx.globalAlpha = 0.42;
    line(0, row, edge, row);
    ctx.globalAlpha = 1;
    if (Math.abs(row - priceY) > 15) {
      ctx.fillStyle = sub;
      ctx.fillText(won(tick), width - 7, row);
    }
  }
  ctx.strokeStyle = axis;
  line(edge, 0, edge, bottom);

  const major = bars.length === 1 ? [0] : bars.length < 5
    ? [0, bars.length - 1] : [0, Math.floor((bars.length - 1) / 2), bars.length - 1];
  major.forEach((index, position) => {
    const point = x(index);
    ctx.strokeStyle = axis;
    ctx.globalAlpha = 0.33;
    line(point, top, point, bottom);
    ctx.globalAlpha = 1;
    ctx.fillStyle = sub;
    ctx.textAlign = position === 0 ? 'left' : position === major.length - 1 ? 'right' : 'center';
    ctx.fillText(axisText(bars[index]!, interval), point, height - 11);
  });

  if (interval === 1) {
    ctx.beginPath();
    bars.forEach((bar, index) => {
      const column = x(index);
      const row = y(bar.close);
      if (index === 0) ctx.moveTo(column, row);
      else ctx.lineTo(column, row);
    });
    ctx.lineTo(x(bars.length - 1), bottom);
    ctx.lineTo(x(0), bottom);
    ctx.closePath();
    const gradient = ctx.createLinearGradient(0, top, 0, bottom);
    gradient.addColorStop(0, movement + '33');
    gradient.addColorStop(1, movement + '00');
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.beginPath();
    bars.forEach((bar, index) => {
      if (index === 0) ctx.moveTo(x(index), y(bar.close));
      else ctx.lineTo(x(index), y(bar.close));
    });
    ctx.strokeStyle = movement;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x(bars.length - 1), priceY, 3, 0, Math.PI * 2);
    ctx.fillStyle = movement;
    ctx.fill();
  } else {
    const body = Math.max(2, Math.min(14, spacing * 0.66));
    bars.forEach((bar, index) => {
      const column = x(index);
      const rising = bar.close >= bar.open;
      ctx.fillStyle = ctx.strokeStyle = rising ? up : down;
      ctx.lineWidth = 1;
      line(column, y(bar.high), column, y(bar.low));
      const bodyY = y(Math.max(bar.open, bar.close));
      const bodyHeight = Math.max(2, Math.abs(y(bar.open) - y(bar.close)));
      if ((!rising || bar.partial) && body >= 5 && bodyHeight > 3) {
        ctx.fillStyle = panel;
        ctx.fillRect(column - body / 2, bodyY, body, bodyHeight);
        ctx.strokeRect(column - body / 2, bodyY, body, bodyHeight);
      } else {
        ctx.fillRect(column - body / 2, bodyY, body, bodyHeight);
      }
    });
  }

  ctx.lineWidth = 1;
  ctx.strokeStyle = movement;
  ctx.setLineDash([3, 3]);
  line(0, priceY, edge, priceY);
  ctx.setLineDash([]);
  ctx.fillStyle = movement;
  ctx.fillRect(edge, priceY - 9, axisWidth, 18);
  ctx.fillStyle = panel;
  ctx.textAlign = 'right';
  ctx.fillText(won(price), width - 7, priceY);

  ctx.textAlign = 'center';
  for (const [index, items] of events) {
    const kinds = [...new Set(items.map(item => item.kind))];
    for (const [offset, kind] of kinds.entries()) {
      ctx.fillStyle = kind === 'news' ? sun : kind === 'buy' ? up : down;
      const column = x(index) + (offset - (kinds.length - 1) / 2) * 9;
      ctx.fillText(EVENT_ICONS[kind], Math.min(edge - 5, Math.max(6, column)), bottom + 9);
    }
  }

  if (selected >= 0) {
    const column = x(selected);
    const row = y(bars[selected]!.close);
    ctx.strokeStyle = sub;
    ctx.setLineDash([2, 3]);
    line(column, top, column, bottom);
    line(0, row, edge, row);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(column, row, 3, 0, Math.PI * 2);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  return { timeLeft: x(0), timeRight: x(bars.length - 1) };
}

function ChartPlot({ name, bars, interval, events, upToday }: {
  name: string;
  bars: ChartBar[];
  interval: ChartInterval;
  events: ChartEvent[];
  upToday: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const plot = useRef<Plot | null>(null);
  const [selection, setSelection] = useState<string | null>(null);
  const selectedIndex = selection === null ? -1 : bars.findIndex(bar => barKey(bar) === selection);
  const bar = bars[selectedIndex < 0 ? bars.length - 1 : selectedIndex];
  const markers = barEvents(bars, events);
  const snap = selectedIndex < 0 ? [] : markers.get(selectedIndex) ?? [];
  const shownKinds = [...new Set([...markers.values()].flatMap(items => items.map(item => item.kind)))];
  const detailId = useId();

  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const redraw = () => { plot.current = drawChart(el, bars, interval, selectedIndex, markers, upToday); };
    redraw();
    const observer = new ResizeObserver(redraw);
    observer.observe(el);
    return () => observer.disconnect();
  }, [bars, interval, markers, selectedIndex, upToday]);

  const readAt = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!plot.current || !bars.length) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const pointer = (event.clientX - rect.left) * event.currentTarget.clientWidth / rect.width;
    const { timeLeft, timeRight } = plot.current;
    const position = timeLeft === timeRight ? 0 : (pointer - timeLeft) / (timeRight - timeLeft);
    const index = Math.max(0, Math.min(bars.length - 1, Math.round(position * (bars.length - 1))));
    setSelection(barKey(bars[index]!));
  };

  const onKey = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const position = selectedIndex < 0 ? bars.length - 1 : selectedIndex;
    let next: number;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowDown': next = Math.max(0, position - 1); break;
      case 'ArrowRight':
      case 'ArrowUp': next = Math.min(bars.length - 1, position + 1); break;
      case 'Home': next = 0; break;
      case 'End': next = bars.length - 1; break;
      case 'Escape': setSelection(null); event.stopPropagation(); return;
      default: return;
    }
    event.preventDefault();
    setSelection(barKey(bars[next]!));
  };
  const values = bar && (interval === 1
    ? won(bar.close) + '원'
    : '시 ' + won(bar.open) + ' · 고 ' + won(bar.high) + ' · 저 ' + won(bar.low) + ' · 종 ' + won(bar.close));
  const spokenValues = bar && (interval === 1 ? values
    : `시가 ${won(bar.open)}원, 고가 ${won(bar.high)}원, 저가 ${won(bar.low)}원, 종가 ${won(bar.close)}원`);
  const detail = bar?.partial ? '진행 중' : bar?.incomplete ? '일부 기간' : '';

  return (
    <div className="stock-chart-plot">
      {bar ? (
        <canvas
          ref={canvas}
          className="stock-chart-canvas"
          role="slider"
          tabIndex={0}
          aria-label={name + ' 주가 차트'}
          aria-describedby={snap.length ? detailId : undefined}
          aria-valuemin={1}
          aria-valuemax={bars.length}
          aria-valuenow={selectedIndex < 0 ? bars.length : selectedIndex + 1}
          aria-valuetext={[pointText(bar, interval), spokenValues, detail].filter(Boolean).join(' ')}
          data-last-price={bars[bars.length - 1]!.close}
          data-last-minute={bars[bars.length - 1]!.endMinute}
          data-last-partial={bars[bars.length - 1]!.partial}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            readAt(event);
          }}
          onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) readAt(event); }}
          onKeyDown={onKey}
        />
      ) : <p className="stock-chart-empty">표시할 시세가 아직 없어요.</p>}
      {bar && selectedIndex >= 0 && (
        <div className="stock-chart-point" id={detailId}>
          <strong>{pointText(bar, interval)}</strong>
          <span>{values}</span>
          {detail && <span className="sub">{detail}</span>}
          {snap.length > 0 && (
            <span className="stock-chart-point-events">{snap.map(event => event.text).join(' · ')}</span>
          )}
        </div>
      )}
      {shownKinds.length > 0 && (
        <div className="stock-chart-legend">
          {shownKinds.map(kind => <span key={kind} data-kind={kind}>{EVENT_ICONS[kind]} {EVENT_LABELS[kind]}</span>)}
        </div>
      )}
    </div>
  );
}

export function StockChart({ name, id, t, world, events, upToday, covered }: {
  name: string;
  id: string;
  t: GameTime;
  world: GameWorld;
  events: ChartEvent[];
  upToday: boolean;
  covered: boolean;
}) {
  const [interval, setInterval] = useState<ChartInterval>(1);
  const [minuteInterval, setMinuteInterval] = useState<(typeof MINUTE_INTERVALS)[number]>(1);
  const [expanded, setExpanded] = useState(false);
  const expansionId = useId();
  const minutePicker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const firstOption = useRef<HTMLButtonElement>(null);
  const intraday = typeof interval === 'number';
  const title = interval === 1 ? '최근 30분' : intraday ? interval + '분봉'
    : DAY_INTERVALS.find(([value]) => value === interval)?.[1] + '봉';
  const bars = stockChartData(id, interval, t, world);
  const running = bars.at(-1)?.partial;
  const closePicker = () => {
    setExpanded(false);
    trigger.current?.focus({ preventScroll: true });
  };
  useBackStep(expanded && !covered, 3, closePicker);

  useEffect(() => {
    if (covered) setExpanded(false);
  }, [covered]);

  useEffect(() => {
    if (!expanded) return;
    firstOption.current?.focus({ preventScroll: true });
    const outside = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !minutePicker.current?.contains(event.target)) setExpanded(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [expanded]);

  return (
    <section className="stock-chart" aria-label="시세 차트">
      <div className="stock-chart-caption">
        <h2>{title}{running && <span className="stock-chart-running">진행 중</span>}</h2>
        <span>게임 시각 <time>{formatMinute(t.minute)}</time></span>
      </div>
      <ChartPlot key={interval} name={name} bars={bars} interval={interval} events={intraday ? events : []} upToday={upToday} />
      <div className="stock-chart-periods" role="group" aria-label="차트 간격">
        <div
          ref={minutePicker}
          className="stock-chart-picker"
          onBlur={(event) => {
            if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || !expanded) return;
            event.preventDefault();
            event.stopPropagation();
            closePicker();
          }}
        >
          <button
            ref={trigger}
            type="button"
            className="stock-chart-minute"
            aria-expanded={expanded}
            aria-controls={expansionId}
            data-current={intraday}
            onClick={() => setExpanded(!expanded)}
          >
            {minuteInterval}분 <span className="stock-chart-chevron" aria-hidden="true" />
          </button>
          <div className="stock-chart-options" id={expansionId} hidden={!expanded} role="group" aria-label="분봉 간격">
            {MINUTE_INTERVALS.map(minute => (
              <button
                key={minute}
                ref={minute === minuteInterval ? firstOption : undefined}
                type="button"
                aria-pressed={interval === minute}
                onClick={() => {
                  setInterval(minute);
                  setMinuteInterval(minute);
                  closePicker();
                }}
              >{minute}분</button>
            ))}
          </div>
        </div>
        {DAY_INTERVALS.map(([period, label]) => (
          <button key={period} type="button" aria-pressed={interval === period} onClick={() => {
            setInterval(period);
            setExpanded(false);
          }}>{label}</button>
        ))}
      </div>
    </section>
  );
}
