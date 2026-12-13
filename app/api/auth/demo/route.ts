// 연습 모드 전용 가짜 로그인 (DEMO_MODE=true 이고 Vercel이 아닐 때만). 실제 배포에서는 404.
import { createHash } from 'node:crypto';
import { env } from '@/lib/server/env';
import { fail, json, readJson } from '@/lib/server/http';
import { repo } from '@/lib/server/repo';
import { setSession } from '@/lib/server/session';

export async function POST(req: Request) {
  if (!env.demo) return fail('Not found', 404);
  const body = await readJson<{ as?: string }>(req);
  const who = String(body?.as ?? '').slice(0, 20);
  if (who === 'teacher') {
    await setSession({ role: 'teacher' });
    return json({ next: '/teacher' });
  }
  if (!/^[a-z0-9-]{1,20}$/.test(who)) return fail('연습 계정 이름이 올바르지 않습니다.');
  const h = createHash('sha256').update('demo:' + who).digest('hex');
  const student = await repo().getStudentByHash(h);
  if (student) {
    await setSession({ role: 'student', sid: student.id });
    return json({ next: '/home' });
  }
  await setSession({ role: 'pending', h });
  return json({ next: '/join' });
}
