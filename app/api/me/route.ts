// 학생 자기 기록 읽기·저장. 언제나 세션의 학생 id로만 조회한다 (요청 본문의 id는 믿지 않는다).
import { hasBannedWord } from '@/lib/banned';
import { fail, json, readJson, requireStudent } from '@/lib/server/http';
import { repo } from '@/lib/server/repo';
import { applyClientSave } from '@/lib/server/rules';
import { clearSession } from '@/lib/server/session';
import { toStudentData } from '@/lib/server/student';

async function load(sid: string) {
  const r = repo();
  const student = await r.getStudent(sid);
  if (!student || !student.googleHash) return null; // 가입 초기화됨
  const cls = await r.getClass(student.classId);
  if (!cls) return null;
  const [state, term, popularity] = await Promise.all([r.loadState(sid), r.getTerm(), r.topicPopularity(cls.id)]);
  // 자기 주제는 인원에서 뺀다
  if (state.project.topicId && popularity[state.project.topicId]) popularity[state.project.topicId]--;
  return { student, data: toStudentData(student, cls, state), settings: { weeks: term.weeks, popularity }, state };
}

export async function GET() {
  const who = await requireStudent();
  if (who instanceof Response) return who;
  const got = await load(who.sid);
  if (!got) {
    await clearSession();
    return fail('다시 로그인해 주세요.', 401);
  }
  return json({ data: got.data, settings: got.settings });
}

export async function PUT(req: Request) {
  const who = await requireStudent();
  if (who instanceof Response) return who;
  const body = await readJson<{ data?: unknown }>(req);
  if (!body?.data) return fail('저장할 내용이 없습니다.');
  const r = repo();
  const old = await r.getStudent(who.sid);
  if (!old || !old.googleHash) return fail('다시 로그인해 주세요.', 401);
  const state = await r.loadState(who.sid);
  const next = applyClientSave(state, body.data);
  await r.saveState(who.sid, next);

  // 닉네임은 학생이 바꿀 수 있다 (수강반·번호는 못 바꿈)
  const nick = String((body.data as { profile?: { nickname?: unknown } }).profile?.nickname ?? '').trim();
  if (nick && nick !== old.nickname && nick.length >= 2 && nick.length <= 10 && !hasBannedWord(nick)) await r.updateStudent(who.sid, { nickname: nick });

  const got = await load(who.sid);
  return json({ data: got?.data });
}
