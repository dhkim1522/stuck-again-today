// 오늘도 물렸다 서버 (Cloudflare Workers + D1). 계정·이어 하기·패스키, 친구와 지금 상태 한 장, 초대 복권, 친구 시작 선물.
// 길은 모두 /api/... 아래. 게임 화면은 따로(Cloudflare Pages)라 CORS로 부른다.

import type { ErrorCode } from '../../src/net/types.ts';
import { CORS, errorResponse, fail, HttpError, json, nowOf, type Ctx, type Env, type Handler, type RegisterRoute } from './http.ts';
import { runPushes } from './push.ts';
import { registerAccountRoutes, registerPasskeyRoutes } from './routes/account.ts';
import { registerFriendRoutes } from './routes/friends.ts';
import { registerPushRoutes } from './routes/push.ts';
import { registerSaveRoutes, registerSnapshotRoutes } from './routes/records.ts';
import { registerRewardRoutes } from './routes/rewards.ts';
import { registerVerifiedLives } from './routes/verifiedLives.ts';
import { kst } from './time.ts';

const routes: [string, RegExp, Handler][] = [];
const on: RegisterRoute = (method, path, h) => routes.push([method, new RegExp(`^${path.replace(/:(\w+)/g, '([^/]+)')}$`), h]);

on('GET', '/api/time', async (c) => json(kst(c.now)));
registerAccountRoutes(on);
registerSaveRoutes(on);
registerPasskeyRoutes(on);
registerFriendRoutes(on);
registerSnapshotRoutes(on);
registerRewardRoutes(on);
registerVerifiedLives(on);
registerPushRoutes(on);

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(req.url);
    const c: Ctx = { req, env, db: env.DB, now: nowOf(req, env), url };
    try {
      for (const [method, re, h] of routes) {
        if (method !== req.method) continue;
        const m = url.pathname.match(re);
        if (m) return await h(c, m.slice(1).map(decodeURIComponent));
      }
      if (url.pathname === '/' || url.pathname === '/api') return json({ ok: true, name: 'stuck-again-today' });
      return fail(404, 'not-found');
    } catch (e) {
      if (e instanceof HttpError) return errorResponse(e);
      console.error(e);
      return errorResponse(new HttpError(500, 'server' as ErrorCode));
    }
  },
  // 닫아 둔 동안의 알림: 1분마다 때가 된 것을 보낸다 (wrangler.toml [triggers])
  async scheduled(_ctl: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      runPushes(env, Date.now()).then(
        (r) => void (r.users && console.log('push', JSON.stringify(r))),
        (e) => console.error('push', e),
      ),
    );
  },
} satisfies ExportedHandler<Env>;
