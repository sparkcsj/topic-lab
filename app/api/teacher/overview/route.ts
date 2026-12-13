// T-01 현황표
import { fail, json, requireTeacher } from '@/lib/server/http';
import { repo } from '@/lib/server/repo';

export async function GET(req: Request) {
  const t = await requireTeacher();
  if (t instanceof Response) return t;
  const classId = new URL(req.url).searchParams.get('classId');
  if (!classId) return fail('수강반을 골라 주세요.');
  const rows = await repo().classOverview(classId);
  // 구글 해시는 화면에 보내지 않는다. 가입 상태만.
  return json({
    rows: rows.map(({ student, project }) => ({
      id: student.id,
      number: student.number,
      nickname: student.nickname,
      joined: student.googleHash !== null,
      ...project,
    })),
  });
}
