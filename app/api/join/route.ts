// S-02 첫 가입: 참여 코드 + 번호 + 닉네임
import { hasBannedWord } from '@/lib/banned';
import { fail, json, readJson } from '@/lib/server/http';
import { DuplicateError, repo } from '@/lib/server/repo';
import { getSession, setSession } from '@/lib/server/session';

const normCode = (v: unknown) => String(v ?? '').trim().toUpperCase().slice(0, 6);

// 참여 코드 → 수강반 이름 (가입 전 확인용)
export async function GET(req: Request) {
  const s = await getSession();
  if (s?.role !== 'pending') return fail('먼저 학교 계정으로 로그인해 주세요.', 401);
  const cls = await repo().getClassByCode(normCode(new URL(req.url).searchParams.get('code')));
  if (!cls) return fail('참여 코드를 찾을 수 없어요. 칠판의 코드를 다시 확인해 주세요.', 404);
  if (!cls.joinOpen) return fail('이 수강반은 가입이 마감되었어요. 선생님께 말씀하세요.', 403);
  return json({ className: cls.name, subject: cls.subject });
}

export async function POST(req: Request) {
  const s = await getSession();
  if (s?.role !== 'pending') return fail('먼저 학교 계정으로 로그인해 주세요.', 401);
  const b = await readJson<{ code?: string; number?: number; nickname?: string; agree?: boolean }>(req);
  if (!b?.agree) return fail('개인정보 안내를 확인해 주세요.');
  const cls = await repo().getClassByCode(normCode(b.code));
  if (!cls) return fail('참여 코드를 찾을 수 없어요.', 404);
  if (!cls.joinOpen) return fail('이 수강반은 가입이 마감되었어요. 선생님께 말씀하세요.', 403);
  const number = Number(b.number);
  if (!Number.isInteger(number) || number < 1 || number > 40) return fail('번호는 1부터 40 사이 숫자로 적어 주세요.');
  const nickname = String(b.nickname ?? '').trim();
  if (nickname.length < 2 || nickname.length > 10) return fail('닉네임은 2~10자로 적어 주세요.');
  if (hasBannedWord(nickname)) return fail('닉네임에 쓸 수 없는 말이 들어 있어요.');

  const r = repo();
  const existing = await r.getStudentByNumber(cls.id, number);
  try {
    let id: string;
    if (existing && existing.googleHash === null) {
      // 교사가 [가입 초기화]한 번호: 기존 기록을 이어받는다 (계정이 바뀐 경우)
      await r.updateStudent(existing.id, { googleHash: s.h, nickname, consentedAt: new Date().toISOString() });
      id = existing.id;
    } else if (existing) {
      return fail('이미 가입된 번호입니다. 선생님께 말씀하세요.', 409);
    } else {
      id = (await r.createStudent({ googleHash: s.h, classId: cls.id, number, nickname, consentedAt: new Date().toISOString() })).id;
    }
    await setSession({ role: 'student', sid: id });
    return json({ next: '/home' });
  } catch (e) {
    if (e instanceof DuplicateError) return fail('이미 가입된 번호이거나 이미 가입한 계정입니다. 선생님께 말씀하세요.', 409);
    throw e;
  }
}
