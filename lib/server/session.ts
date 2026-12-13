import 'server-only';
import { createHmac } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import { cookies } from 'next/headers';
import { env } from './env';

// 쿠키에는 역할과 학생 id만 (가입 전에는 구글 식별값 해시만). 이메일·이름은 넣지 않는다.
export type Session =
  | { role: 'teacher' }
  | { role: 'student'; sid: string }
  | { role: 'pending'; h: string }; // 구글 확인은 끝났지만 아직 가입 전

const COOKIE = 'jj_session';
const MAX_AGE = 60 * 60 * 3; // 3시간

const key = () => new TextEncoder().encode(env.sessionSecret);

export async function setSession(s: Session) {
  const token = await new SignJWT({ ...s }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && !env.demo,
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !env.sessionSecret) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ['HS256'] });
    if (payload.role === 'teacher') return { role: 'teacher' };
    if (payload.role === 'student' && typeof payload.sid === 'string') return { role: 'student', sid: payload.sid };
    if (payload.role === 'pending' && typeof payload.h === 'string') return { role: 'pending', h: payload.h };
    return null;
  } catch {
    return null;
  }
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

// 구글 고유 번호(sub) → 복원할 수 없는 해시 (PRD 7.2-5)
export function hashGoogleId(sub: string, secret = env.idHashSecret): string {
  return createHmac('sha256', secret).update(sub).digest('hex');
}
