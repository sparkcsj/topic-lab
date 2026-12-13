// T-09 설정: 수강반 관리, 학기 정보
import { fail, json, readJson, requireTeacher } from '@/lib/server/http';
import { makeJoinCode } from '@/lib/server/joinCode';
import { DuplicateError, repo } from '@/lib/server/repo';
import { SUBJECTS, type Subject } from '@/lib/types';

export async function GET() {
  const t = await requireTeacher();
  if (t instanceof Response) return t;
  const r = repo();
  const [classes, term] = await Promise.all([r.listClasses(), r.getTerm()]);
  return json({ classes, term });
}

async function withNewCode<T>(fn: (code: string) => Promise<T>): Promise<T> {
  for (let i = 0; i < 5; i++) {
    try {
      return await fn(makeJoinCode());
    } catch (e) {
      if (!(e instanceof DuplicateError)) throw e;
    }
  }
  throw new Error('참여 코드를 만들지 못했습니다. 다시 시도해 주세요.');
}

export async function POST(req: Request) {
  const t = await requireTeacher();
  if (t instanceof Response) return t;
  const b = await readJson<{ action?: string; id?: string; name?: string; subject?: string; open?: boolean; weeks?: number }>(req);
  const r = repo();
  switch (b?.action) {
    case 'create': {
      const name = String(b.name ?? '').trim().slice(0, 30);
      if (!name) return fail('수강반 이름을 적어 주세요.');
      if (!SUBJECTS.includes(b.subject as Subject)) return fail('과목을 골라 주세요.');
      const c = await withNewCode((joinCode) => r.createClass({ name, subject: b.subject as Subject, joinCode, joinOpen: true }));
      return json({ class: c });
    }
    case 'rename': {
      const name = String(b.name ?? '').trim().slice(0, 30);
      if (!b.id || !name) return fail('이름을 적어 주세요.');
      await r.updateClass(b.id, { name });
      return json({ ok: true });
    }
    case 'regen':
      if (!b.id) return fail('수강반을 골라 주세요.');
      await withNewCode((joinCode) => r.updateClass(b.id!, { joinCode }));
      return json({ ok: true });
    case 'toggle':
      if (!b.id) return fail('수강반을 골라 주세요.');
      await r.updateClass(b.id, { joinOpen: !!b.open });
      return json({ ok: true });
    case 'term': {
      const weeks = Number(b.weeks);
      if (!Number.isInteger(weeks) || weeks < 1 || weeks > 20) return fail('제작 기간은 1~20주로 적어 주세요.');
      const name = String(b.name ?? '').trim().slice(0, 30) || '이번 학기';
      return json({ term: await r.saveTerm({ name, weeks }) });
    }
    default:
      return fail('알 수 없는 요청입니다.');
  }
}
