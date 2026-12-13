// T-02 학생 상세 + 보완요청 + 학생 관리
import { hasBannedWord } from '@/lib/banned';
import { fail, json, readJson, requireTeacher } from '@/lib/server/http';
import { DuplicateError, repo } from '@/lib/server/repo';
import { toStudentData } from '@/lib/server/student';

export async function GET(req: Request) {
  const t = await requireTeacher();
  if (t instanceof Response) return t;
  const id = new URL(req.url).searchParams.get('id') ?? '';
  const r = repo();
  const student = await r.getStudent(id);
  if (!student) return fail('학생을 찾을 수 없습니다.', 404);
  const [cls, state, classes, term] = await Promise.all([r.getClass(student.classId), r.loadState(id), r.listClasses(), r.getTerm()]);
  if (!cls) return fail('수강반을 찾을 수 없습니다.', 404);
  return json({
    student: { id: student.id, number: student.number, nickname: student.nickname, classId: student.classId, joined: student.googleHash !== null },
    data: toStudentData(student, cls, state),
    classes,
    weeks: term.weeks,
  });
}

export async function POST(req: Request) {
  const t = await requireTeacher();
  if (t instanceof Response) return t;
  const b = await readJson<{ id?: string; action?: string; comment?: string; classId?: string; number?: number; nickname?: string }>(req);
  const r = repo();
  const student = b?.id ? await r.getStudent(b.id) : null;
  if (!b || !student) return fail('학생을 찾을 수 없습니다.', 404);
  const state = await r.loadState(student.id);
  const status = state.project.status;

  switch (b.action) {
    case 'comment': {
      const comment = String(b.comment ?? '').trim().slice(0, 500);
      if (!comment) return fail('코멘트를 적어 주세요.');
      await r.addComment(student.id, comment);
      // 제출·제작 중일 때만 보완요청 상태로 (작성 중이면 코멘트만 남김)
      if (status === 'submitted' || status === 'in_progress') await r.setProjectStatus(student.id, 'revision_requested', status);
      return json({ ok: true });
    }
    case 'reopen':
      await r.setProjectStatus(student.id, 'drafting', null);
      return json({ ok: true });
    case 'update': {
      const patch: { classId?: string; number?: number; nickname?: string } = {};
      if (b.classId && b.classId !== student.classId) {
        if (!(await r.getClass(b.classId))) return fail('수강반을 찾을 수 없습니다.');
        patch.classId = b.classId;
      }
      if (b.number !== undefined) {
        const n = Number(b.number);
        if (!Number.isInteger(n) || n < 1 || n > 40) return fail('번호는 1~40입니다.');
        patch.number = n;
      }
      if (b.nickname !== undefined) {
        const nick = String(b.nickname).trim();
        if (nick.length < 2 || nick.length > 10 || hasBannedWord(nick)) return fail('닉네임은 2~10자, 금칙어 없이 적어 주세요.');
        patch.nickname = nick;
      }
      try {
        await r.updateStudent(student.id, patch);
      } catch (e) {
        if (e instanceof DuplicateError) return fail('그 수강반에 같은 번호가 이미 있습니다.', 409);
        throw e;
      }
      return json({ ok: true });
    }
    case 'reset':
      // 가입 초기화: 구글 계정 연결만 끊는다. 기록은 남고, 같은 번호로 다시 가입하면 이어받는다.
      await r.updateStudent(student.id, { googleHash: null });
      return json({ ok: true });
    default:
      return fail('알 수 없는 요청입니다.');
  }
}
