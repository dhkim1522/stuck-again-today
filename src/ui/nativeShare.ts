// 앱(Capacitor) 안에서 카드 그림을 보낸다. 웹뷰는 navigator.share도 <a download>도 안 되므로
// 그림을 앱 캐시에 파일로 쓰고 기기 공유 창(카톡·사진 저장 등)에 넘긴다.
// 웹에서는 플러그인을 불러오지 않는다: 앱인지는 앱이 심어 두는 window.Capacitor로만 보고, 플러그인은 앱일 때 동적으로 불러온다.
// 캐시에는 마지막 한 장만 둔다. 보낸 직후 지우면 받는 앱이 아직 읽는 중일 수 있어 다음 보낼 때 지운다.

/** 공유 파일을 두는 앱 캐시 안 폴더. 보낼 때마다 비우고 한 장만 쓴다 */
export const SHARE_DIR = 'share-card';

type NativeGlobal = { Capacitor?: { isNativePlatform?: () => boolean } };

/** 지금 앱(안드로이드·iOS 웹뷰) 안에서 돌고 있나 */
export function isNativeApp(): boolean {
  try {
    return (globalThis as NativeGlobal).Capacitor?.isNativePlatform?.() === true;
  } catch {
    return false;
  }
}

/** File → base64 (Filesystem.writeFile이 받는 꼴) */
export async function fileToBase64(file: Blob): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** 캐시에 쓸 파일 이름. 안드로이드는 이름의 확장자로 그림 종류를 알아내는데 한글 이름이면 놓쳐서 영문 이름으로 바꾼다 */
export function shareFileName(name: string): string {
  return /^[\w.-]+\.png$/i.test(name) ? name : 'stuck-again-today.png';
}

/**
 * 공유 창이 열린 뒤 보내지 않고 끝났나. 카드는 멀쩡하므로 실패로 보이지 않게 한다.
 * "Share canceled"는 창을 닫음(안드로이드·iOS), "Error sharing item"은 iOS에서 고른 동작이 끝나지 못함(사진 권한 거절 등)
 */
export function isShareCancel(e: unknown): boolean {
  const msg = String((e as { message?: unknown })?.message ?? e ?? '');
  return /^(share cancell?ed|error sharing item)$/i.test(msg.trim());
}

/** 앱 공유 창으로 보낸다. 닫거나 권한을 거절하면 'cancelled', 그 밖의 실패는 그대로 던진다(버튼이 「다시 시도」로) */
export async function shareNative(file: File, title: string): Promise<'shared' | 'cancelled'> {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const data = await fileToBase64(file);
  await Filesystem.rmdir({ path: SHARE_DIR, directory: Directory.Cache, recursive: true }).catch(() => {});
  const { uri } = await Filesystem.writeFile({ path: `${SHARE_DIR}/${shareFileName(file.name)}`, data, directory: Directory.Cache, recursive: true });
  try {
    await Share.share({ title, files: [uri] });
    return 'shared';
  } catch (e) {
    if (isShareCancel(e)) return 'cancelled';
    throw e;
  }
}
