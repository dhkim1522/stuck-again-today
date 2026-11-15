// 서버와 이야기하는 작은 모듈 (V3: 계정·이어 하기·친구와 지금 상태 한 장·초대 복권). 화면 연결은 src/ui에서.
// 서버 코드는 server/, 길과 규칙은 server/src/index.ts, 수치는 server/src/rules.ts.

export * from './api.ts';
export { clockSkew, getToken, loggedIn, memoryStore, NetError, serverNow, setDevNow, setTokenStore, syncServerTime, type TokenStore } from './client.ts';
export { hasServer, serverUrl, setServerUrl } from './config.ts';
export { browserDevice, loginWithPasskey, passkeyAvailable, registerPasskey, type PasskeyDevice } from './passkey.ts';
export { sameSnapshot, snapshotOf } from './snapshot.ts';
export * from './validate.ts';
export type * from './types.ts';
