import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// 화면은 아직 만들지 않는다(기획서 10장 5단계). 지금은 엔진만 있다.
function App() {
  return <p>오늘도 물렸다: 엔진 작업 중</p>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
