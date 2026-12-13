import 'server-only';
import { getSession, type Session } from './session';

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export const fail = (message: string, status = 400) => json({ error: message }, status);

export async function requireStudent(): Promise<{ sid: string } | Response> {
  const s = await getSession();
  if (s?.role === 'student') return { sid: s.sid };
  if (s?.role === 'pending') return fail('가입이 필요합니다.', 403);
  return fail('로그인이 필요합니다.', 401);
}

export async function requireTeacher(): Promise<true | Response> {
  const s: Session | null = await getSession();
  return s?.role === 'teacher' ? true : fail('교사만 쓸 수 있습니다.', 403);
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}
