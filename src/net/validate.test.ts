import { describe, expect, it } from 'vitest';
import { checkLoginId, checkNickname, checkPassword, checkPasswordConfirm, FIELD_TEXT, fieldTextOf, normalizeLoginId, normalizeNickname } from './validate.ts';

describe('간단 가입 검사 (기획서 7장 계정)', () => {
  it('아이디: 4~16자 영문 소문자·숫자·밑줄, 영문으로 시작', () => {
    for (const ok of ['dong', 'donghyun_92', 'a234', 'abcdefghijklmnop']) expect(checkLoginId(ok)).toBeNull();
    for (const bad of ['abc', 'abcdefghijklmnopq', '1abc', '_abc', 'ab-cd', '동현이다', 'ab cd', '']) expect(checkLoginId(bad)).toBe(FIELD_TEXT.loginId);
  });

  it('아이디는 대소문자 구분 없이 하나: 소문자로 다듬는다', () => {
    expect(normalizeLoginId('  DongHyun ')).toBe('donghyun');
    expect(checkLoginId('DongHyun')).toBeNull();
  });

  it('닉네임: 2~10자 한글·영문·숫자, 앞뒤 공백은 지우고 가운데 공백은 안 됨', () => {
    for (const ok of ['동현', '은빈2', 'Kim', '가나다라마바사아자차', '  동현  ']) expect(checkNickname(ok)).toBeNull();
    for (const bad of ['동', '가나다라마바사아자차카', '동 현', '동현!', 'ㄱㄴ', '']) expect(checkNickname(bad)).toBe(FIELD_TEXT.nickname);
    expect(normalizeNickname('  동현 ')).toBe('동현');
  });

  it('비밀번호: 8~64자, 영문과 숫자 모두, 아이디와 같으면 안 됨', () => {
    expect(checkPassword('abcd1234', 'dong')).toBeNull();
    expect(checkPassword('abc123', 'dong')).toBe(FIELD_TEXT.password);
    expect(checkPassword('abcdefgh', 'dong')).toBe(FIELD_TEXT.password);
    expect(checkPassword('12345678', 'dong')).toBe(FIELD_TEXT.password);
    expect(checkPassword(`a1${'x'.repeat(63)}`, 'dong')).toBe(FIELD_TEXT.password);
    expect(checkPassword('donghyun1', 'DongHyun1')).toBe(FIELD_TEXT.passwordSameAsId);
    expect(checkPasswordConfirm('abcd1234', 'abcd1235')).toBe(FIELD_TEXT.passwordConfirm);
    expect(checkPasswordConfirm('abcd1234', 'abcd1234')).toBeNull();
  });

  it('칸 아래 글은 기획서 문구', () => {
    expect(FIELD_TEXT.loginId).toBe('영문자로 시작하는 4~16자. 영문자·숫자·밑줄을 쓸 수 있어요.');
    expect(FIELD_TEXT.loginIdTaken).toBe('이미 있는 아이디');
    expect(FIELD_TEXT.nickname).toBe('2~10자 한글·영문·숫자');
    expect(FIELD_TEXT.password).toBe('영문자와 숫자를 모두 넣어 8~64자로 입력해 주세요.');
    expect(FIELD_TEXT.passwordConfirm).toBe('비밀번호가 달라요');
    expect(fieldTextOf('login-id-taken')).toBe('이미 있는 아이디');
    expect(fieldTextOf('wrong-login')).toBeNull();
  });
});
