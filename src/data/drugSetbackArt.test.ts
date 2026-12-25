import { describe, expect, it } from 'vitest';
import { eventImageUrl } from '../ui/watercolor.ts';
import { EVENT_ART, eventArtFor } from './eventArt.ts';
import { EVENTS } from './events.ts';
import * as series from './lifeMarketSeriesEvents.ts';

// 약병(drugVial)을 대표 그림으로 쓰는 의약품 소식은 주가가 내리는 단계마다 같은 저녁 연구실(drugSetback)을 보여 준다.
// 사건 창, 주말 요약, 결산 카드가 모두 eventArtFor(template, stage)로 고르므로 여기서 한 번에 확인한다.
interface Stage { impact?: number; shock?: number; impactOverride?: { target?: number } }
const seriesTemplates = [
  series.PREVIOUS_LIFE_MARKET_SERIES_EVENTS, series.PACED_LIFE_MARKET_SERIES_EVENTS, series.FUNDING_LIFE_MARKET_SERIES_EVENTS,
  series.HEATWAVE_LIFE_MARKET_SERIES_EVENTS, series.LIFE_MARKET_SERIES_EVENTS, series.RECOVERY_LIFE_MARKET_SERIES_EVENTS,
].flatMap((markets) => markets.flatMap((m) => [...m.templates]));
const drugTemplates = [...EVENTS, ...seriesTemplates]
  .filter((e) => EVENT_ART[e.id]?.scene === 'drugVial');
const falls = (s: Stage) => (s.impactOverride?.target ?? 0) < 0 || (s.impact ?? 0) < 0 || (s.shock ?? 0) < 0;

describe('의약품 소식이 내리는 날의 그림', () => {
  it('그림 파일이 있다', () => {
    expect(eventImageUrl('drugSetback')).toBeTruthy();
    expect(drugTemplates.map((e) => e.id)).toEqual(expect.arrayContaining(['clinical', 'drug-approval', 'hairloss-trial', 'stemcell-approval', 'gene-export', 'saga-cure', 'clinical-safety-review']));
  });

  it.each(drugTemplates.map((e, i) => [`${e.id} ${i}`, e] as const))('%s: 내리는 단계만 저녁 연구실', (_, template) => {
    for (const [stage, body] of Object.entries(template.stages as Record<string, Stage>)) {
      const scene = eventArtFor(template.id, stage)?.scene;
      if (falls(body)) expect(scene, stage).toBe('drugSetback');
      else expect(scene, stage).not.toBe('drugSetback');
    }
  });
});
