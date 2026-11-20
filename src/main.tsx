import { chapterEdition } from './edition.ts';
import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App.tsx';
import './ui/style.css';
import './ui/console-ui.css';

const Entry = chapterEdition ? lazy(() => import('./ui/ChapterApp.tsx')) : App;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense><Entry /></Suspense>
  </StrictMode>,
);

// 홈 화면에 설치할 수 있게 (V2-2). 배포판에서만, 막힌 곳(미리보기 틀 등)이면 조용히 넘어간다
if (!chapterEdition && import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
