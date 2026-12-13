import { env } from '@/lib/server/env';
import { json } from '@/lib/server/http';
import { getSession } from '@/lib/server/session';

// 지금 로그인 상태 (역할만). 화면이 어디로 갈지 정할 때 쓴다.
export async function GET() {
  const s = await getSession();
  return json({ role: s?.role ?? null, demo: env.demo, clientId: env.googleClientId, hd: env.allowedDomains[0] ?? '' });
}
