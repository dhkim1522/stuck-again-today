import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const calls: string[] = [];
const fs = {
  rmdir: vi.fn(async (o: unknown) => { calls.push('rmdir'); void o; }),
  writeFile: vi.fn(async (o: { path: string }) => { calls.push('write'); return { uri: `file:///cache/${o.path}` }; }),
};
const share = vi.fn(async (o: unknown) => { calls.push('share'); void o; });
vi.mock('@capacitor/filesystem', () => ({ Filesystem: fs, Directory: { Cache: 'CACHE' } }));
vi.mock('@capacitor/share', () => ({ Share: { share } }));

// 보내기만 보므로 shareCard.ts가 불러오는 그림 모듈(문서에 스크립트를 붙인다)은 비운다
vi.mock('./pixel.ts', () => ({ paintPixelScene() {}, preparePixelDesign() {}, PXScenes: {} }));
vi.mock('./watercolor.ts', () => ({ loadEventImage() {}, loadLegacyScene() {} }));
vi.mock('./cardPhoto.ts', () => ({ cardPhoto() {} }));
const N = await import('./nativeShare.ts');
const S = await import('./shareCard.ts');

const png = (name: string) => new File([new Uint8Array([137, 80, 78, 71])], name, { type: 'image/png' });
const asApp = () => vi.stubGlobal('Capacitor', { isNativePlatform: () => true });

beforeEach(() => {
  calls.length = 0;
  vi.clearAllMocks();
});
afterEach(() => vi.unstubAllGlobals());

describe('앱에서 카드 보내기', () => {
  it('앱인지는 앱이 심어 둔 Capacitor로만 본다', () => {
    expect(N.isNativeApp()).toBe(false);
    vi.stubGlobal('Capacitor', { isNativePlatform: () => false });
    expect(N.isNativeApp()).toBe(false);
    asApp();
    expect(N.isNativeApp()).toBe(true);
  });

  it('공유 창을 닫거나 iOS에서 고른 동작이 끝나지 못한 오류만 취소로 본다', () => {
    expect(N.isShareCancel(new Error('Share canceled'))).toBe(true);
    expect(N.isShareCancel({ message: 'Share canceled' })).toBe(true);
    expect(N.isShareCancel(new Error('Error sharing item'))).toBe(true);
    expect(N.isShareCancel(new Error("Can't share while sharing is in progress"))).toBe(false);
    expect(N.isShareCancel(undefined)).toBe(false);
  });

  it('캐시 파일 이름은 영문 PNG로 맞춘다 (안드로이드가 확장자로 그림 종류를 안다)', () => {
    expect(N.shareFileName('stuck-2026-12-07.png')).toBe('stuck-2026-12-07.png');
    expect(N.shareFileName('내 주식 인생.png')).toBe('stuck-again-today.png');
  });

  it('그림을 base64로 바꾼다', async () => {
    expect(await N.fileToBase64(png('a.png'))).toBe(btoa(String.fromCharCode(137, 80, 78, 71)));
  });

  it('캐시 폴더를 비우고 한 장만 쓴 뒤 그 파일을 공유 창에 넘긴다', async () => {
    expect(await N.shareNative(png('내 주식 인생.png'), '오늘도 물렸다')).toBe('shared');
    expect(calls).toEqual(['rmdir', 'write', 'share']);
    expect(fs.rmdir).toHaveBeenCalledWith({ path: N.SHARE_DIR, directory: 'CACHE', recursive: true });
    expect(fs.writeFile).toHaveBeenCalledWith({ path: `${N.SHARE_DIR}/stuck-again-today.png`, data: btoa(String.fromCharCode(137, 80, 78, 71)), directory: 'CACHE', recursive: true });
    expect(share).toHaveBeenCalledWith({ title: '오늘도 물렸다', files: [`file:///cache/${N.SHARE_DIR}/stuck-again-today.png`] });
  });

  it('비울 폴더가 없어도 이어서 보낸다', async () => {
    fs.rmdir.mockRejectedValueOnce(new Error('Folder does not exist.'));
    expect(await N.shareNative(png('a.png'), 't')).toBe('shared');
    expect(share).toHaveBeenCalledOnce();
  });

  it('닫으면 cancelled, 다른 실패는 던진다', async () => {
    share.mockRejectedValueOnce(new Error('Share canceled'));
    expect(await N.shareNative(png('a.png'), 't')).toBe('cancelled');
    share.mockRejectedValueOnce(new Error('Error sharing item'));
    expect(await N.shareNative(png('a.png'), 't')).toBe('cancelled');
    share.mockRejectedValueOnce(new Error("Can't share while sharing is in progress"));
    await expect(N.shareNative(png('a.png'), 't')).rejects.toThrow('in progress');
    fs.writeFile.mockRejectedValueOnce(new Error('No space left'));
    await expect(N.shareNative(png('a.png'), 't')).rejects.toThrow('No space left');
  });

  it('앱이면 카드 버튼이 공유로 보이고 앱 공유 창으로 보낸다', async () => {
    asApp();
    expect(S.canShareFiles()).toBe(true);
    expect(await S.sendCard(png('stuck-2026-12-07.png'))).toBe('shared');
    expect(share).toHaveBeenCalledOnce();
  });

  it('웹은 예전처럼 앱 공유 창을 쓰지 않는다', async () => {
    expect(S.canShareFiles()).toBe(false);
    const click = vi.fn();
    const a = { click, remove: vi.fn() } as Record<string, unknown>;
    vi.stubGlobal('document', { createElement: () => a, body: { appendChild: vi.fn() } });
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} }));
    expect(await S.sendCard(png('stuck-2026-12-07.png'))).toBe('saved');
    expect(click).toHaveBeenCalledOnce();
    expect(a.download).toBe('stuck-2026-12-07.png');
    expect(share).not.toHaveBeenCalled();
  });
});
