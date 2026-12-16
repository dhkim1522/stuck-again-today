import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { TIME } from '../data/time.ts';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import type { GameWorld } from '../engine/player.ts';
import { useBackStep } from './backstep.ts';
import { won } from './format.ts';
import { MINUTE_INTERVALS, stockChartData, type ChartBar, type ChartInterval } from './stockChartData.ts';
import { candlePrices, chartColumns, chartPriceScale } from './stockChartScale.ts';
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
const fullDate = (date: string) => date.replaceAll('-', '/');
const barKey = (bar: ChartBar) => bar.date + ':' + bar.minute;

function pointText(bar: ChartBar, interval: ChartInterval) {
  const date = shortDate(bar.date);
  if (typeof interval === 'number') {
    const start = formatMinute(bar.minute);
    const end = formatMinute(bar.endMinute);
    return date + ' ' + (start === end ? start : start + '–' + end);
  }
  if (bar.date === bar.endDate) return date;
  const format = bar.date.slice(0, 4) === bar.endDate.slice(0, 4) ? shortDate : fullDate;
  return format(bar.date) + '–' + format(bar.endDate);
}

function rangeText(bars: ChartBar[], interval: ChartInterval) {
  const first = bars[0]!;
  const last = bars.at(-1)!;
  const dates = first.date.slice(0, 4) === last.endDate.slice(0, 4) ? shortDate : fullDate;
  const start = dates(first.date);
  const end = dates(last.endDate);
  if (typeof interval !== 'number') return start === end ? start : start + '–' + end;
  const from = start + ' ' + formatMinute(first.minute);
  const to = formatMinute(last.endMinute);
  if (bars.length === 1 && first.minute === last.endMinute) return from;
  return from + '–' + (first.date === last.endDate ? '' : end + ' ') + to;
}

function timeTicks(bars: ChartBar[], interval: ChartInterval) {
  const lastIndex = bars.length - 1;
  if (interval === 'd' || interval === 60) {
    return bars.flatMap((bar, index) => {
      const spaced = index % 5 === 0 && index <= lastIndex - 4;
      if (index !== 0 && index !== lastIndex && !spaced) return [];
      return [{ index, label: interval === 'd' ? shortDate(bar.date) : formatMinute(bar.endMinute) }];
    });
  }
  const intraday = typeof interval === 'number';
  const cadence = interval === 1 ? 5 : interval === 5 ? 30 : 60;
  const ticks = bars.flatMap((bar, index) => {
    const month = bar.date.slice(0, 7);
    if (intraday) return bar.endMinute % cadence === 0 ? [{ index, label: formatMinute(bar.endMinute) }] : [];
    const monthStarts = index === 0 || month !== bars[index - 1]!.date.slice(0, 7);
    return monthStarts ? [{ index, label: interval === 'm' ? month.replace('-', '/') : shortDate(bar.date) }] : [];
  });
  if (intraday && !ticks.length) ticks.push({ index: lastIndex, label: formatMinute(bars[lastIndex]!.endMinute) });
  return ticks;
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

function drawChart(
  canvas: HTMLCanvasElement,
  bars: ChartBar[],
  interval: ChartInterval,
  selected: number,
  events: Map<number, ChartEvent[]>,
  upToday: boolean,
) {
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
  ctx.font = '12px GameUI, sans-serif';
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
  const candles = bars.map(bar => candlePrices(bar, interval));
  const price = candles.at(-1)!.close;
  const spansDays = typeof interval === 'number' && bars[0]!.date !== bars.at(-1)!.date;
  const top = spansDays ? 23 : 12;
  const bottom = height - (events.size ? 39 : 24);
  const { low, high, ticks } = chartPriceScale(candles, price, bottom - top);
  const axisWidth = Math.ceil(ctx.measureText(won(high)).width) + 14;
  const edge = width - axisWidth;
  const left = 8;
  const columns = chartColumns(left, edge - 3, bars.length, interval);
  const { spacing, center: x } = columns;
  const y = (value: number) => bottom - (value - low) / (high - low) * (bottom - top);

  function line(fromX: number, fromY: number, toX: number, toY: number) {
    ctx!.beginPath();
    ctx!.moveTo(fromX, fromY);
    ctx!.lineTo(toX, toY);
    ctx!.stroke();
  }

  function labels(items: { column: number; label: string }[], row: number, color: string) {
    ctx!.textAlign = 'center';
    ctx!.fillStyle = color;
    let bound = edge;
    for (const { column, label } of [...items].reverse()) {
      const half = ctx!.measureText(label).width / 2;
      const center = Math.min(edge - half, Math.max(left + half, column));
      if (center + half > bound) continue;
      ctx!.fillText(label, center, row);
      bound = center - half - 8;
    }
  }

  const priceY = y(price);
  ctx.textAlign = 'right';
  ctx.lineWidth = 1;
  for (const tick of ticks) {
    const row = y(tick);
    ctx.strokeStyle = axis;
    ctx.globalAlpha = 0.65;
    line(left, row, edge, row);
    ctx.globalAlpha = 1;
    ctx.fillStyle = sub;
    ctx.fillText(won(tick), width - 7, row);
  }
  ctx.strokeStyle = axis;
  line(edge, top, edge, bottom);

  if (typeof interval === 'number') {
    const dates = [{ column: x(0), label: shortDate(bars[0]!.date) }];
    for (let index = 1; index < bars.length; index++) {
      const bar = bars[index]!;
      const newDay = bar.date !== bars[index - 1]!.date;
      if (!newDay && bar.minute !== TIME.regularOpen + 1 && bar.minute !== TIME.regularClose + 1) continue;
      const boundary = x(index) - spacing / 2;
      ctx.strokeStyle = newDay ? sun : sub;
      ctx.globalAlpha = newDay ? 0.65 : 0.4;
      ctx.setLineDash(newDay ? [2, 3] : [1, 4]);
      line(boundary, top, boundary, bottom);
      if (newDay) dates.push({ column: boundary, label: shortDate(bar.date) });
    }
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    if (spansDays) labels(dates, 11, sun);
  }
  const axisTicks = timeTicks(bars, interval).map(({ index, label }) => ({ column: x(index), label }));
  labels(axisTicks, height - 10, sub);

  ctx.strokeStyle = movement;
  ctx.globalAlpha = 0.75;
  ctx.setLineDash([4, 3]);
  line(left, priceY, edge, priceY);
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  const bodyWidth = Math.min(8, spacing * 0.66);
  candles.forEach((bar, index) => {
    const column = x(index);
    const open = y(bar.open);
    const close = y(bar.close);
    const color = bar.close > bar.open ? up : bar.close < bar.open ? down : sub;
    ctx.fillStyle = ctx.strokeStyle = color;
    if (bar.singlePrice) {
      ctx.beginPath();
      ctx.arc(column, close, 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (interval !== 1 && bar.high > bar.low) line(column, y(bar.high), column, y(bar.low));
    const bodyHeight = Math.max(2, Math.abs(open - close));
    const bodyTop = (open + close - bodyHeight) / 2;
    if (bars[index]!.partial && bodyWidth >= 4 && bodyHeight >= 4) {
      ctx.fillStyle = panel;
      ctx.fillRect(column - bodyWidth / 2, bodyTop, bodyWidth, bodyHeight);
      ctx.strokeRect(column - bodyWidth / 2, bodyTop, bodyWidth, bodyHeight);
    } else {
      ctx.fillRect(column - bodyWidth / 2, bodyTop, bodyWidth, bodyHeight);
    }
  });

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
      ctx.fillText(EVENT_ICONS[kind], Math.min(edge - 5, Math.max(6, column)), bottom + 8);
    }
  }

  if (selected >= 0) {
    const column = x(selected);
    const row = y(bars[selected]!.close);
    ctx.strokeStyle = sub;
    ctx.setLineDash([2, 3]);
    line(column, top, column, bottom);
    if (row !== priceY) line(left, row, edge, row);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(column, row, 3, 0, Math.PI * 2);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  return columns;
}

function ChartPlot({ name, bars, interval, events, upToday, delisted }: {
  name: string;
  bars: ChartBar[];
  interval: ChartInterval;
  events: ChartEvent[];
  upToday: boolean;
  delisted?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const plot = useRef<ReturnType<typeof drawChart>>(null);
  const [selection, setSelection] = useState<string | null>(null);
  const lastIndex = bars.length - 1;
  const selectedIndex = selection === 'latest' ? lastIndex : bars.findIndex(bar => barKey(bar) === selection);
  const last = bars[lastIndex];
  const bar = selectedIndex < 0 ? last : bars[selectedIndex];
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

  const select = (index: number) => setSelection(index === lastIndex ? 'latest' : barKey(bars[index]!));
  const readAt = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!plot.current) return false;
    const rect = event.currentTarget.getBoundingClientRect();
    const pointer = (event.clientX - rect.left) * event.currentTarget.clientWidth / rect.width;
    const index = plot.current.indexAt(pointer);
    if (index < 0) return false;
    select(index);
    return true;
  };

  const onKey = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const position = selectedIndex < 0 ? lastIndex : selectedIndex;
    let next: number;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowDown': next = Math.max(0, position - 1); break;
      case 'ArrowRight':
      case 'ArrowUp': next = Math.min(lastIndex, position + 1); break;
      case 'Home': next = 0; break;
      case 'End': next = lastIndex; break;
      case 'Escape': setSelection(null); event.stopPropagation(); return;
      default: return;
    }
    event.preventDefault();
    select(next);
  };
  const values: { label: string; spoken?: string; price: number }[] = !bar ? [] : interval === 1
    ? [
        ...(bar.previousClose !== undefined ? [{ label: '직전가', price: bar.previousClose }] : []),
        { label: bar === last ? (delisted ? '종가' : '현재가') : '선택가', price: bar.close },
      ]
    : [
        { label: '시', spoken: '시가', price: bar.open },
        { label: '고', spoken: '고가', price: bar.high },
        { label: '저', spoken: '저가', price: bar.low },
        { label: '종', spoken: '종가', price: bar.close },
      ];
  const spokenValues = values.map(({ label, spoken, price }) => (spoken ?? label) + ' ' + won(price) + '원').join(', ');
  const detail = bar?.partial ? '진행 중' : bar?.incomplete ? '일부 기간' : '';

  if (!bar || !last) return (
    <div className="stock-chart-plot">
      <p className="stock-chart-empty">표시할 시세가 아직 없어요.</p>
    </div>
  );

  return (
    <>
      <div className="stock-chart-plot">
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
          data-last-price={last.close}
          data-last-minute={last.endMinute}
          data-last-partial={last.partial}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            if (readAt(event)) event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) readAt(event); }}
          onKeyDown={onKey}
        />
      </div>
      <div className="stock-chart-point">
        <div className="stock-chart-point-time">
          <strong>{pointText(bar, interval)}</strong>
          {detail && <span className="stock-chart-status">{detail}</span>}
        </div>
        <div className="stock-chart-point-values">
          {values.map(({ label, price }) => (
            <span key={label}>{label} <b>{won(price)}{interval === 1 && '원'}</b></span>
          ))}
        </div>
      </div>
      {snap.length > 0 && (
        <div className="stock-chart-point-events" id={detailId}>{snap.map(event => event.text).join(' · ')}</div>
      )}
      <div className="stock-chart-summary">
        <span className="stock-chart-range">{rangeText(bars, interval)} · {bars.length}개</span>
        {shownKinds.length > 0 && (
          <div className="stock-chart-legend">
            {shownKinds.map(kind => <span key={kind} data-kind={kind}>{EVENT_ICONS[kind]} {EVENT_LABELS[kind]}</span>)}
          </div>
        )}
      </div>
    </>
  );
}

/** 주식 본문에서만 필요한 만큼 스크롤한다. */
function revealChartControl(control: HTMLElement) {
  const scroll = control.closest<HTMLElement>('.stock-detail-scroll');
  if (!scroll) return;
  const viewport = scroll.getBoundingClientRect();
  const bounds = control.getBoundingClientRect();
  const scale = viewport.height / scroll.offsetHeight;
  if (viewport.height <= 0 || !scale) return;
  const over = bounds.bottom - viewport.bottom;
  const under = bounds.top - viewport.top;
  if (over > 0) scroll.scrollTop += Math.ceil(over / scale);
  else if (under < 0) scroll.scrollTop += Math.floor(under / scale);
}

export function StockChart({ name, id, t, world, events, upToday, delisted, covered }: {
  name: string;
  id: string;
  t: GameTime;
  world: GameWorld;
  events: ChartEvent[];
  upToday: boolean;
  delisted?: boolean;
  covered: boolean;
}) {
  const [interval, setInterval] = useState<ChartInterval>(1);
  const [minuteInterval, setMinuteInterval] = useState<(typeof MINUTE_INTERVALS)[number]>(1);
  const [expanded, setExpanded] = useState(false);
  const expansionId = useId();
  const minuteOptions = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const activeOption = useRef<HTMLButtonElement>(null);
  const intraday = typeof interval === 'number';
  const title = intraday ? interval + '분봉'
    : DAY_INTERVALS.find(([value]) => value === interval)?.[1] + '봉';
  const bars = stockChartData(id, interval, t, world);
  const closePicker = () => {
    setExpanded(false);
    if (trigger.current) {
      trigger.current.focus({ preventScroll: true });
      revealChartControl(trigger.current);
    }
  };
  const isMinuteControl = (target: Node) => trigger.current?.contains(target) || minuteOptions.current?.contains(target);
  useBackStep(expanded && !covered, 3, closePicker);

  useEffect(() => {
    if (covered) setExpanded(false);
  }, [covered]);

  useLayoutEffect(() => {
    if (!expanded || !activeOption.current || !minuteOptions.current) return;
    activeOption.current.focus({ preventScroll: true });
    const options = minuteOptions.current;
    const active = activeOption.current;
    revealChartControl(options);
    revealChartControl(active);
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return;
    const outside = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !isMinuteControl(event.target)) setExpanded(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [expanded]);

  return (
    <section className="stock-chart" aria-label="시세 차트">
      <div className="stock-chart-caption">
        <h2>{title}</h2>
        <span>게임 시각 <time>{formatMinute(t.minute)}</time></span>
      </div>
      <ChartPlot key={interval} name={name} bars={bars} interval={interval} events={intraday ? events : []} upToday={upToday} delisted={delisted} />
      <div className="stock-chart-periods" role="group" aria-label="차트 간격"
        onBlur={event => {
          if (expanded && event.relatedTarget && !isMinuteControl(event.relatedTarget)) setExpanded(false);
        }}
        onKeyDown={event => {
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
          aria-label={`${minuteInterval}분, 분봉 간격`}
          aria-expanded={expanded}
          aria-controls={expansionId}
          data-current={intraday}
          onClick={() => setExpanded(!expanded)}
        >
          {minuteInterval}분 <span className="stock-chart-chevron" aria-hidden="true" />
        </button>
        <div ref={minuteOptions} className="stock-chart-options" id={expansionId} hidden={!expanded} role="group" aria-label="분봉 간격">
          {MINUTE_INTERVALS.map(minute => (
            <button
              key={minute}
              ref={minute === minuteInterval ? activeOption : undefined}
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
