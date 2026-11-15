// 이벤트 한 컷: 단톡방 (소문 단계의 그림). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 밤, 이불 속에서 본 폰. 증권가 단톡방에 "깜짝 실적"이라는 글이 올라오고 "출처는?" 하는 사이 사람들이 몰려든다.
// 구도 (ART_RULES.md "물건 사건" + 1인칭): 폰을 가운데에 크게, 왼손이 아래에서 받친다. 가장 밝은 곳은 폰 화면. 뒤는 폰 불빛에 물든 이불 주름.
// 같은 틀에 글만 바꿔 다른 소문에도 쓴다: chatRoom({ title, members, lines }). lines의 줄은 [쪽('l' 남 / 'r' 나 / 'sys' 안내), 글, 이름].
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#22263e';
  const FONT = '700 8.5px "Noto Sans KR", sans-serif';

  function chatRoom(opts) {
    return function setup(canvases, dpr) {
      const W = 358, H = 240;
      const back = new Painter(canvases.back, W, H, dpr, 401 + opts.seed);
      back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
      const P = new Painter(canvases.front, W, H, dpr, 402 + opts.seed);
      const fine = { amp: 0.7, seg: 4 };
      const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
      const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
      const PX = 172;   // 폰의 가운데

      // ── 이불 속: 남색 이불이 화면을 채우고, 가장자리는 칠하지 않은 종이 ──
      const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
      P.wash(blob, null, { a: 0.93, amp: 3, seg: 9, blooms: 2, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(PX, 120, 40, PX, 120, 260); g.addColorStop(0, '#4c5a9c'); g.addColorStop(0.5, '#2a3068'); g.addColorStop(1, '#141634'); return g; } });
      // 이불의 체크 무늬와 주름
      for (let y = 20; y < 236; y += 34) P.wash(smooth([[6, y], [120, y + 6], [240, y - 4], [352, y + 3], [352, y + 15], [240, y + 8], [120, y + 18], [6, y + 12]], true, 5), '#6a78c0', { a: 0.22, amp: 1.5, seg: 6, gran: 0.05 });
      for (let x = 30; x < 350; x += 46) P.wash(smooth([[x, 6], [x + 4, 120], [x - 3, 234], [x + 9, 234], [x + 16, 120], [x + 12, 6]], true, 5), '#6a78c0', { a: 0.16, amp: 1.5, seg: 6, gran: 0.05 });
      for (const l of [[[6, 60], [60, 90], [84, 150], [60, 232]], [[352, 30], [300, 70], [292, 140], [320, 230]], [[200, 8], [230, 20], [260, 14]], [[40, 8], [70, 26], [96, 22]]]) line(smooth(l, false, 6), { c: '#0e1030', w: 1, a: 0.5 });
      // 베개 모서리 (왼쪽 위)
      const pillow = smooth([[4, 4], [120, 4], [116, 22], [84, 44], [40, 56], [4, 60]], true, 5);
      P.base(pillow, '#f1ebdc', 0.8); P.wash(pillow, '#c8c0d8', { a: 0.4, amp: 1.5, blooms: 1 }); line(smooth([[120, 4], [116, 22], [84, 44], [40, 56], [4, 60]], false, 5), { w: 1 });
      for (const l of [[[30, 14], [50, 30], [58, 46]], [[70, 8], [82, 26]]]) line(smooth(l, false, 5), { w: 0.5, a: 0.5 });

      // ── 폰에서 번지는 빛 ──
      P.wash(El(PX, 120, 104, 116, 30), '#c8e4ff', { a: 0.34, mode: 'screen', amp: 3, edge: 0, gran: 0 });

      // ── 폰을 받친 왼손: 뒤로 감은 손가락 (오른쪽 가장자리) ──
      for (const y of [120, 140, 160]) { const fgr = smooth([[PX + 42, y - 7], [PX + 58, y - 6], [PX + 63, y], [PX + 58, y + 7], [PX + 42, y + 7]], true, 4); P.base(fgr, '#f2c8a4', 0.3); P.wash(fgr, '#d89a78', { a: 0.3, amp: 0.4 }); P.ink(fgr, { w: 0.9, closed: true }); }

      // ── 폰 ──
      const phone = smooth([[PX - 48, 10], [PX + 48, 10], [PX + 52, 14], [PX + 52, 214], [PX + 48, 218], [PX - 48, 218], [PX - 52, 214], [PX - 52, 14]], true, 3);
      P.base(phone, '#1c1e34', 0.5);
      const sx = PX - 46, sy = 18, sw = 92, sh = 192;
      P.base(R(sx, sy, sw, sh), '#b8c8dc', 0.4);
      // 머리: 방 이름과 사람 수
      P.base(R(sx, sy, sw, 20), '#eef2f8', 0.3); line([[sx, sy + 20], [sx + sw, sy + 20]], { c: '#9aa6c0', w: 0.6, gap: 0 });
      P.ink([[sx + 9, sy + 6], [sx + 5, sy + 10], [sx + 9, sy + 14]], { c: INK, w: 1.2, gap: 0 });
      const g = P.ctx; g.font = '700 9px "Noto Sans KR", sans-serif';
      P.text(opts.title, sx + 14, sy + 13.5, '700 9px "Noto Sans KR", sans-serif', INK, { a: 0.95 });
      const countX = sx + 14 + g.measureText(opts.title).width + 4;
      // 대화: 긴 글은 두 줄로 접는다
      g.font = FONT;
      const maxW = sw - 34;
      const wrap = (txt) => { const out = []; let cur = ''; for (const w of txt.split(' ')) { const tryS = cur ? cur + ' ' + w : w; if (g.measureText(tryS).width <= maxW || !cur) cur = tryS; else { out.push(cur); cur = w; } } if (cur) out.push(cur); return out; };
      let y = sy + 26; const ava = ['#f08a50', '#5ab08a', '#8a7ad0', '#d8a040', '#5a9ad8'];
      const bubbles = [];
      opts.lines.forEach((ln, i) => {
        const [side, txt, name] = ln;
        if (side === 'sys') {
          g.font = '700 7px "Noto Sans KR", sans-serif'; const w = g.measureText(txt).width + 12; g.font = FONT;
          P.base(smooth(R(sx + sw / 2 - w / 2, y, w, 11), true, 2), '#8a98b4', 0.2);
          P.text(txt, sx + sw / 2, y + 8, '700 7px "Noto Sans KR", sans-serif', '#ffffff', { mode: 'source-over', a: 0.95, align: 'center' });
          y += 15; return;
        }
        const rows = wrap(txt), tw = Math.max(...rows.map((r) => g.measureText(r).width)), bw = tw + 10, bh = 3 + rows.length * 10;
        if (side === 'l') {
          P.base(El(sx + 10, y + 7, 5.5, 5.5, 14), ava[i % ava.length], 0.2);
          if (name) { P.text(name, sx + 19, y + 3, '500 6px "Noto Sans KR", sans-serif', '#3c4868', { a: 0.9 }); y += 4; }
          const b = smooth(R(sx + 19, y, bw, bh), true, 2);
          P.base(b, '#ffffff', 0.3); rows.forEach((r, k) => P.text(r, sx + 24, y + 9.5 + k * 10, FONT, INK, { a: 0.95 }));
          bubbles.push([sx + 19 + bw + 3, y + bh - 3]);
        } else {
          const b = smooth(R(sx + sw - 6 - bw, y, bw, bh), true, 2);
          P.base(b, '#ffe45c', 0.3); rows.forEach((r, k) => P.text(r, sx + sw - 11, y + 9.5 + k * 10, FONT, INK, { a: 0.95, align: 'right' }));
          bubbles.push([sx + sw - 9 - bw, y + bh - 3, 'r']);
        }
        y += bh + 3;
      });
      const typingY = y;
      // 입력 칸
      P.base(R(sx, sy + sh - 18, sw, 18), '#eef2f8', 0.3); line([[sx, sy + sh - 18], [sx + sw, sy + sh - 18]], { c: '#9aa6c0', w: 0.6, gap: 0 });
      P.ink([[sx + 7, sy + sh - 9], [sx + 13, sy + sh - 9]], { c: '#6a7898', w: 1.2, gap: 0 }); P.ink([[sx + 10, sy + sh - 12], [sx + 10, sy + sh - 6]], { c: '#6a7898', w: 1.2, gap: 0 });
      P.base(smooth(R(sx + 18, sy + sh - 15, 52, 12), true, 2), '#ffffff', 0.2);
      P.base(El(sx + sw - 11, sy + sh - 9, 6.5, 6.5, 14), '#ffe45c', 0.2); P.ink([[sx + sw - 14, sy + sh - 9], [sx + sw - 8, sy + sh - 9]], { c: INK, w: 1.2, gap: 0 }); P.ink([[sx + sw - 10.5, sy + sh - 11.6], [sx + sw - 8, sy + sh - 9], [sx + sw - 10.5, sy + sh - 6.4]], { c: INK, w: 1.2, gap: 0 });
      P.wash([[sx + 10, sy], [sx + 22, sy], [sx - 4, sy + sh], [sx - 16, sy + sh]], '#ffffff', { a: 0.16, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });   // 유리의 반짝임
      P.ink(phone, { c: '#05061a', w: 1.5, closed: true }); P.inkRect(sx, sy, sw, sh, { c: '#05061a', w: 0.8 });

      // ── 폰 앞의 엄지와 손바닥, 잠옷 소매 (왼손이라 엄지는 왼쪽에서) ──
      const palm = smooth([[PX + 52, 160], [PX + 64, 170], [PX + 66, 196], [PX + 52, 222], [PX + 20, 240], [PX - 50, 240], [PX - 56, 220], [PX - 52, 214], [PX + 52, 214]], true, 4);
      P.base(palm, '#f6d2b0', 0.4); P.wash(smooth([[PX + 64, 180], [PX + 52, 222], [PX + 20, 240], [PX - 10, 240], [PX + 30, 222], [PX + 52, 200]], true, 4), '#d89a78', { a: 0.4, amp: 0.5 }); P.ink(palm, { w: 1, closed: true });
      const thumb = smooth([[PX - 44, 214], [PX - 56, 200], [PX - 50, 184], [PX - 32, 178], [PX - 18, 184], [PX - 22, 194], [PX - 36, 198], [PX - 34, 216]], true, 5);
      P.base(thumb, '#f8d8b8', 0.3); P.wash(smooth([[PX - 44, 214], [PX - 34, 216], [PX - 36, 198], [PX - 46, 202]], true, 3), '#d89a78', { a: 0.3, amp: 0.4 }); P.ink(thumb, { w: 1, closed: true });
      P.base(smooth([[PX - 32, 180], [PX - 22, 184], [PX - 25, 191], [PX - 34, 188]], true, 3), '#fdeee0', 0.2); P.ink(smooth([[PX - 32, 180], [PX - 22, 184], [PX - 25, 191], [PX - 34, 188]], true, 3), { w: 0.6, closed: true, a: 0.7 });
      const cuff = [[PX - 58, 234], [PX + 30, 236], [PX + 34, 246], [PX - 62, 246]];
      P.base(cuff, '#cfe0f0', 0.6); for (let x = PX - 54; x < PX + 30; x += 9) line([[x, 235], [x - 1, 246]], { c: '#6a8ab8', w: 1.4, gap: 0, a: 0.8 }); line(cuff.concat([cuff[0]]), { w: 1 });

      // ── 움직이는 것 ──
      const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
      canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
      canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
      cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
      root.WC.paperTexture(canvases.paper, W, H, dpr, 31 + opts.seed);
      const won = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
      return function frame(t) {
        fg.clearRect(0, 0, W, H);
        // 사람 수가 계속 는다
        fg.textAlign = 'left'; fg.textBaseline = 'alphabetic'; fg.font = '500 7.5px "Noto Sans KR", sans-serif'; fg.fillStyle = '#5a6a90';
        fg.fillText(won(opts.members + Math.floor((t % 30) * 11)), countX, sy + 13.5);
        // 누군가 입력 중: 점 셋이 차례로
        if (typingY < sy + sh - 40) {
          fg.fillStyle = '#ffffff'; fg.beginPath(); fg.ellipse(sx + 32, typingY + 7, 13, 7, 0, 0, 7); fg.fill();
          fg.fillStyle = ava[opts.lines.length % ava.length]; fg.beginPath(); fg.arc(sx + 10, typingY + 7, 5.5, 0, 7); fg.fill();
          for (let k = 0; k < 3; k++) { const on = Math.floor(t * 3) % 3 === k; fg.fillStyle = on ? INK : '#9aa6c0'; fg.beginPath(); fg.arc(sx + 26 + k * 6, typingY + 7 - (on ? 1.5 : 0), 1.6, 0, 7); fg.fill(); }
        }
        // 안 읽은 사람 수가 줄어든다 (내 말 옆)
        fg.font = '700 6px "Noto Sans KR", sans-serif'; fg.fillStyle = '#f0b040';
        bubbles.forEach(([x, by, side], i) => { const n = Math.max(1, 999 - Math.floor(((t * 37 + i * 211) % 1400))); fg.textAlign = side ? 'right' : 'left'; fg.fillText(String(n), x + (side ? -1 : 0), by); });
        // 새 글 알림 점이 깜빡인다
        if (Math.floor(t * 2) & 1) { fg.fillStyle = '#ff5a4a'; fg.beginPath(); fg.arc(sx + sw - 4, sy + 4, 2.4, 0, 7); fg.fill(); }
        // 이불 밖의 빛이 숨처럼 오르내린다
        fg.globalAlpha = 0.05 + 0.04 * Math.sin(t * 1.3); fg.fillStyle = '#c8e4ff'; fg.beginPath(); fg.ellipse(PX, 120, 120, 130, 0, 0, 7); fg.fill();
        fg.globalAlpha = 1;
      };
    };
  }

  root.WCScenes = root.WCScenes || {};
  // 실적 소문: 증권가 단톡방
  root.WCScenes.earningsRumor = { w: 358, h: 240, setup: chatRoom({ seed: 1, title: '증권가 소식통', members: 1204, lines: [
    ['l', '거기 이번 분기 깜짝 실적이래', '제보자'],
    ['l', '출처는?', '잠만보'],
    ['l', '아는 형이 거기 다님', '제보자'],
    ['r', 'ㄹㅇ?'],
    ['sys', '삭제된 메시지입니다'],
    ['l', '나 방금 풀매수함', '물린개미'],
  ] }) };
  // 큰손 매수설: "그분이 담았다더라"
  root.WCScenes.celebRumor = { w: 358, h: 240, setup: chatRoom({ seed: 2, title: '슈퍼개미 따라잡기', members: 3421, lines: [
    ['l', '그분이 담았다더라', '귀동냥'],
    ['l', '그분 누구', '잠만보'],
    ['l', '그분 몰라? 그분', '귀동냥'],
    ['r', '저도 알아요 그분'],
    ['l', '거래량 벌써 열 배', '물린개미'],
    ['sys', '그분 님이 나갔습니다'],
  ] }) };
  // 인수합병설: 회계사들이 드나든다
  root.WCScenes.maRumor = { w: 358, h: 240, setup: chatRoom({ seed: 3, title: '우리회사 익명방', members: 318, lines: [
    ['l', '7층 회의실에 회계사들 또 옴', '익명1'],
    ['l', '한 달째인데 뭐임', '익명2'],
    ['l', '회사 팔린다는 말 있던데', '익명3'],
    ['r', '얼마에요?'],
    ['sys', '방장이 공지를 지웠습니다'],
    ['l', '우리 잘리는 거 아님?', '익명2'],
  ] }) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
