-- 오늘도 물렸다 서버 (D1, SQLite). 시각은 모두 ms.

-- 계정. 아이디(login_id)는 로그인용이라 남에게 보이지 않고, 친구에게는 닉네임이 보인다(겹쳐도 됨).
-- 간단 가입 전(초대 링크로 들어온 손님)에는 login_id·pass가 비어 있다.
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  login_id TEXT UNIQUE COLLATE NOCASE,
  nickname TEXT,
  pass TEXT,
  recovery TEXT,
  code TEXT NOT NULL UNIQUE,
  color INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  -- 결과 올리기 빠르기 검사의 기준 (거래일 번호, 그때 서버 시각)
  pace_day INTEGER,
  pace_at INTEGER,
  -- 로그인·복구를 틀린 횟수와 마지막으로 틀린 때
  fails INTEGER NOT NULL DEFAULT 0,
  fail_at INTEGER
);

CREATE TABLE sessions (
  token TEXT PRIMARY KEY, -- 토큰의 SHA-256
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  last_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

-- 게임 저장 (기기를 바꿔도 이어 하기)
CREATE TABLE saves (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data TEXT NOT NULL,
  rev INTEGER NOT NULL,
  saved_at INTEGER NOT NULL
);

CREATE TABLE passkeys (
  id TEXT PRIMARY KEY, -- 키 id (base64url)
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  alg INTEGER NOT NULL,
  jwk TEXT NOT NULL,
  sign_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  last_at INTEGER
);
CREATE INDEX passkeys_user ON passkeys(user_id);

-- 패스키 문제 (한 번 쓰면 지운다)
CREATE TABLE challenges (
  challenge TEXT PRIMARY KEY,
  kind TEXT NOT NULL, -- 'reg' | 'auth'
  user_id INTEGER,
  expires_at INTEGER NOT NULL
);

-- 친구 (서로 한 줄씩)
CREATE TABLE friends (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, friend_id)
);

-- 내 지금 상태 한 장 (사람마다 최신 하나). 현금·총자산은 없다
CREATE TABLE snapshots (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  held INTEGER NOT NULL,      -- 주식 평가 금액 (원)
  total_rate REAL NOT NULL,   -- 누적 수익률
  holdings TEXT NOT NULL,     -- [{stock, rate}] JSON
  date TEXT NOT NULL,         -- 기준 게임 날짜
  minute INTEGER NOT NULL,    -- 기준 게임 시각 (분)
  saved_at INTEGER NOT NULL   -- 서버가 받은 때
);

-- 즉석 복권 (한국 날짜마다 다섯 장까지)
CREATE TABLE tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kst_date TEXT NOT NULL,
  prize INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  claimed_at INTEGER
);
CREATE INDEX tickets_user_date ON tickets(user_id, kst_date);

-- 초대 링크로 시작 (초대받은 사람마다 한 번)
CREATE TABLE joins (
  invitee_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  inviter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stock TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX joins_inviter ON joins(inviter_id);

-- 받을 선물 (친구가 시작해서 받은 주식 1주)
CREATE TABLE rewards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, -- 'join'
  role TEXT NOT NULL, -- 'inviter' | 'invitee'
  stock TEXT NOT NULL,
  qty INTEGER NOT NULL,
  other_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  claimed_at INTEGER
);
CREATE INDEX rewards_user ON rewards(user_id, claimed_at);
