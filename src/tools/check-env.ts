// 배포용 두 판(공개 판·사용자 테스트 판)을 빌드하기 전에 서버 주소가 정해져 있는지 본다.
// 서버 주소가 없으면 게임이 가짜 친구 자료(src/ui/socialLocal.ts)로 돌아 버리므로, 배포 판은 주소 없이 빌드하지 않는다.
// 사용: npx tsx src/tools/check-env.ts <public|testing>   (npm run build:public / build:test가 먼저 부른다)
// 주소는 이 폴더의 .env.public.local / .env.testing.local(저장소에 올리지 않음)이나 환경 변수 VITE_SERVER_URL.

import { loadEnv } from 'vite';

const mode = process.argv[2] ?? '';
const SERVER = { public: 'stuck-again-today-api', testing: 'stuck-again-today-api-test' }[mode];
if (!SERVER) {
  console.error(`판 이름은 public 또는 testing: ${mode}`);
  process.exit(1);
}
const env = loadEnv(mode, process.cwd(), 'VITE_');
const url = process.env.VITE_SERVER_URL ?? env.VITE_SERVER_URL;
if (!url || !/^https:\/\//.test(url)) {
  console.error(
    [
      `서버 주소(VITE_SERVER_URL)가 없다. ${mode} 판은 서버 없이 빌드하지 않는다.`,
      `서버를 올린 뒤(server 폴더에서 npx wrangler deploy${mode === 'testing' ? ' --env test' : ''}) 나온 주소를 적는다:`,
      `  .env.${mode}.local 파일에  VITE_SERVER_URL=https://${SERVER}.<계정>.workers.dev`,
    ].join('\n'),
  );
  process.exit(1);
}
console.log(`${mode} 판 서버: ${url}`);
