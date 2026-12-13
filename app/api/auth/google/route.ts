// PRD 7.2 학교 구글 로그인: ID 토큰 확인 → 학교 도메인 확인 → 교사/학생 구분
// 이메일과 이름은 이 함수 안에서 비교만 하고 DB·로그·쿠키에 남기지 않는다.
import { OAuth2Client } from 'google-auth-library';
import { env, missingEnv } from '@/lib/server/env';
import { fail, json, readJson } from '@/lib/server/http';
import { repo } from '@/lib/server/repo';
import { hashGoogleId, setSession } from '@/lib/server/session';

const oauth = new OAuth2Client();

export async function POST(req: Request) {
  const miss = missingEnv();
  if (miss.length) return fail(`서버 설정값이 빠졌습니다: ${miss.join(', ')}`, 500);
  const body = await readJson<{ credential?: string }>(req);
  if (!body?.credential) return fail('로그인 정보가 없습니다.');

  let payload;
  try {
    const ticket = await oauth.verifyIdToken({ idToken: body.credential, audience: env.googleClientId });
    payload = ticket.getPayload();
  } catch {
    return fail('구글 로그인 확인에 실패했습니다. 다시 로그인해 주세요.', 401);
  }
  if (!payload?.sub || payload.email_verified !== true) return fail('확인된 구글 계정이 아닙니다.', 401);
  const hd = (payload.hd ?? '').toLowerCase();
  if (!hd || !env.allowedDomains.includes(hd)) return fail('학교 계정으로 다시 로그인해 주세요.', 403);

  const email = (payload.email ?? '').toLowerCase();
  if (env.teacherEmails.includes(email)) {
    await setSession({ role: 'teacher' });
    return json({ next: '/teacher' });
  }

  const h = hashGoogleId(payload.sub);
  const student = await repo().getStudentByHash(h);
  if (student) {
    await setSession({ role: 'student', sid: student.id });
    return json({ next: '/home' });
  }
  await setSession({ role: 'pending', h });
  return json({ next: '/join' });
}
