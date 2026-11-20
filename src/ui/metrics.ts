// 지표 (V1 친구 공개, 사용자 결정 2026-11-14): "다음 날·7일 뒤에 다시 들어왔나"를 PostHog로 본다.
// 열쇠는 VITE_POSTHOG_KEY(.env.local, 저장소에 올리지 않음). 열쇠가 없거나 화면 확인 주소(#1410 등)면 아무것도 보내지 않는다.
// 보내는 것: 브라우저마다 붙는 이름 없는 번호, 무엇을 했는지(열기·시작·매매·결산·잠자기·결산 카드 보내기/저장), 게임 날짜.
// 보내지 않는 것: 플레이어 이름, 돈 금액, 종목.

import { chapterEdition } from '../edition.ts';
import { devMode } from './game.ts';

const KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
const HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) ?? 'https://us.i.posthog.com';
const on = !!KEY && !devMode && !chapterEdition;

type Capture = (event: string, props?: Record<string, unknown>) => void;
let capture: Capture | null = null;
const waiting: [string, Record<string, unknown> | undefined][] = [];

// 열쇠가 있을 때만 불러온다 (빌드 때 열쇠가 없으면 이 덩어리가 게임 파일에서 빠진다)
if (import.meta.env.VITE_POSTHOG_KEY && on) {
  void import('posthog-js').then(({ default: ph }) => {
    ph.init(KEY!, {
      api_host: HOST,
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      persistence: 'localStorage',
    });
    capture = (e, p) => ph.capture(e, p);
    for (const [e, p] of waiting.splice(0)) capture(e, p);
  });
}

export function track(event: 'open' | 'start' | 'trade' | 'settle' | 'sleep' | 'work' | 'card' | 'logout' | 'speed' | 'ff' | 'firstday-skip' | 'firstday-done', props?: Record<string, unknown>): void {
  if (!on) return;
  if (capture) capture(event, props);
  else waiting.push([event, props]);
}
