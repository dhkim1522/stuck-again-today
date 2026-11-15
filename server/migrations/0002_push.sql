-- 닫아 둔 동안의 알림 (V3-5, server/src/push.ts). 시각은 모두 ms.

-- 기기마다 브라우저 푸시 구독. 붙인 로그인(세션)이 지워지면(로그아웃·비밀번호 다시 정하기) 함께 지워진다
CREATE TABLE push_subs (
  endpoint TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session TEXT REFERENCES sessions(token) ON DELETE CASCADE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX push_subs_user ON push_subs(user_id);
CREATE INDEX push_subs_session ON push_subs(session);

-- 사람마다 앞으로 보낼 알림 계획(게임이 미리 계산해 올림)과 오늘(한국 날짜) 보낸 수
CREATE TABLE push_plans (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  items TEXT NOT NULL,              -- [{key, at, kind, body}] JSON
  done TEXT NOT NULL DEFAULT '[]',  -- 처리한 이름표 JSON
  kst_date TEXT NOT NULL DEFAULT '',
  sent INTEGER NOT NULL DEFAULT 0,
  news INTEGER NOT NULL DEFAULT 0,
  quiet INTEGER NOT NULL DEFAULT 0, -- 밤에 못 보낸 것 수
  next_due INTEGER,                 -- 다음에 볼 때 (기기가 없으면 NULL)
  updated_at INTEGER NOT NULL
);
CREATE INDEX push_plans_due ON push_plans(next_due);
