// 간단 가입의 검사 규칙. 게임 화면(칸 아래 짧은 글)과 서버(server/src/index.ts)가 이 파일 하나를 같이 쓴다.
// 규칙과 글은 기획서 7장 "V3 세부 기획 > 계정"(사용자 결정, 2026-11-15).

import type { ErrorCode } from './types.ts';

export const LOGIN_ID = { min: 4, max: 16 };
export const NICKNAME = { min: 2, max: 10 };
export const PASSWORD = { min: 8, max: 64 };

/** 칸 아래에 띄우는 짧은 글 */
export const FIELD_TEXT = {
  loginId: '영문자로 시작하는 4~16자. 영문자·숫자·밑줄을 쓸 수 있어요.',
  loginIdTaken: '이미 있는 아이디',
  nickname: '2~10자 한글·영문·숫자',
  password: '영문자와 숫자를 모두 넣어 8~64자로 입력해 주세요.',
  passwordSameAsId: '아이디와 다르게',
  passwordConfirm: '비밀번호가 달라요',
} as const;

/** 아이디 다듬기: 앞뒤 공백을 지우고 소문자로 (대소문자 구분 없이 하나뿐) */
export const normalizeLoginId = (s: string): string => s.trim().toLowerCase();

/** 닉네임 다듬기: 앞뒤 공백을 지운다 */
export const normalizeNickname = (s: string): string => s.normalize('NFC').trim();

/** 아이디: 4~16자, 영문 소문자·숫자·밑줄, 영문으로 시작. 맞으면 null, 아니면 칸 아래 글 */
export function checkLoginId(raw: string): string | null {
  const s = normalizeLoginId(raw);
  return /^[a-z][a-z0-9_]*$/.test(s) && s.length >= LOGIN_ID.min && s.length <= LOGIN_ID.max ? null : FIELD_TEXT.loginId;
}

/** 닉네임: 2~10자, 한글·영문·숫자 (가운데 공백 안 됨, 겹쳐도 됨) */
export function checkNickname(raw: string): string | null {
  const s = normalizeNickname(raw);
  const len = [...s].length;
  return /^[가-힣A-Za-z0-9]+$/.test(s) && len >= NICKNAME.min && len <= NICKNAME.max ? null : FIELD_TEXT.nickname;
}

/** 비밀번호: 8~64자, 영문과 숫자를 모두, 아이디와 같으면 안 됨 */
export function checkPassword(pw: string, loginId: string): string | null {
  if (pw.length < PASSWORD.min || pw.length > PASSWORD.max || !/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return FIELD_TEXT.password;
  if (pw.toLowerCase() === normalizeLoginId(loginId)) return FIELD_TEXT.passwordSameAsId;
  return null;
}

/** 비밀번호 확인 칸 */
export const checkPasswordConfirm = (pw: string, again: string): string | null => (pw === again ? null : FIELD_TEXT.passwordConfirm);

/** 친구에게 보내는 메시지 한 개의 글자 수 (기획서 7장 "친구 화면": 짧은 자유 글) */
export const MESSAGE_MAX = 40;

/** 글자 수 (이모지 같은 두 칸 글자도 한 자로) */
export const charCount = (s: string): number => [...s].length;

/**
 * 메시지 다듬기: 앞뒤 공백을 지운다. 1~40자, 줄바꿈·제어 문자가 없어야 한다.
 * 맞으면 다듬은 글, 아니면 null (서버가 다시 본다)
 */
export function cleanMessage(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const s = raw.normalize('NFC').trim();
  const n = charCount(s);
  if (n < 1 || n > MESSAGE_MAX) return null;
  if (/[\p{Cc}\p{Zl}\p{Zp}]/u.test(s)) return null;
  return s;
}

/** 서버 오류 → 칸 아래 글 (가입·로그인 칸에서 쓰는 것만. 나머지는 null) */
export function fieldTextOf(code: ErrorCode): string | null {
  switch (code) {
    case 'bad-login-id':
      return FIELD_TEXT.loginId;
    case 'login-id-taken':
      return FIELD_TEXT.loginIdTaken;
    case 'bad-nickname':
      return FIELD_TEXT.nickname;
    case 'bad-password':
      return FIELD_TEXT.password;
    case 'password-same-as-id':
      return FIELD_TEXT.passwordSameAsId;
    default:
      return null;
  }
}
