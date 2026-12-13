import 'server-only';
// 실제 DB 저장소: Supabase(PostgreSQL). service_role 키로 서버에서만 접근한다 (PRD 12.2).
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '../env';
import type { Answer, BadgeCode, Project, Revision, Status, TeacherComment } from '../../types';
import { DuplicateError, type ClassRow, type ProjectRow, type Repo, type StudentRow, type StudentState, type Term } from './types';

let client: SupabaseClient | null = null;
function sb(): SupabaseClient {
  if (!client) client = createClient(env.supabaseUrl, env.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

type Row = Record<string, unknown>;

function check<T>(res: { data: T; error: { code?: string; message: string } | null }): T {
  if (res.error) {
    if (res.error.code === '23505') throw new DuplicateError(res.error.message);
    throw new Error('DB 오류: ' + res.error.message);
  }
  return res.data;
}

const toClass = (r: Row): ClassRow => ({
  id: r.id as string,
  name: r.name as string,
  subject: r.subject as ClassRow['subject'],
  joinCode: r.join_code as string,
  joinOpen: r.join_open as boolean,
  createdAt: r.created_at as string,
});
const toStudent = (r: Row): StudentRow => ({
  id: r.id as string,
  googleHash: (r.google_hash as string) ?? null,
  classId: r.class_id as string,
  number: r.number as number,
  nickname: r.nickname as string,
  consentedAt: (r.consented_at as string) ?? null,
  createdAt: r.created_at as string,
});

const PROJECT_COLS: [keyof ProjectRow, string][] = [
  ['topicId', 'topic_id'],
  ['title', 'title'],
  ['question', 'question'],
  ['questionHint', 'question_hint'],
  ['motivation', 'motivation'],
  ['dataSource', 'data_source'],
  ['dataUrl', 'data_url'],
  ['dataColumns', 'data_columns'],
  ['method', 'method'],
  ['tools', 'tools'],
  ['outputDesc', 'output_desc'],
  ['weeklyPlan', 'weekly_plan'],
  ['aiUsedSteps', 'ai_used_steps'],
  ['wizardDone', 'wizard_done'],
  ['status', 'status'],
  ['statusBeforeRevision', 'status_before_revision'],
  ['progress', 'progress'],
  ['checklistScore', 'checklist_score'],
  ['checklistResult', 'checklist_result'],
  ['checklistStale', 'checklist_stale'],
  ['submittedAt', 'submitted_at'],
  ['updatedAt', 'updated_at'],
  ['needHelp', 'need_help'],
  ['committed', 'committed'],
  ['recSeed', 'rec_seed'],
  ['recPage', 'rec_page'],
  ['lastPath', 'last_path'],
];
const toProject = (r: Row): ProjectRow => {
  const p = { id: r.id } as Record<string, unknown>;
  for (const [k, col] of PROJECT_COLS) p[k] = r[col];
  return p as ProjectRow;
};
const fromProject = (p: ProjectRow): Row => {
  const r: Row = {};
  for (const [k, col] of PROJECT_COLS) r[col] = (p as Record<string, unknown>)[k];
  return r;
};

async function projectId(studentId: string): Promise<string> {
  const found = check(await sb().from('projects').select('id').eq('student_id', studentId).maybeSingle());
  if (found) return (found as Row).id as string;
  const made = check(await sb().from('projects').insert({ student_id: studentId, rec_seed: Math.floor(Math.random() * 1e9) }).select('id').single());
  return (made as Row).id as string;
}

export const supabaseRepo: Repo = {
  async getTerm() {
    const r = check(await sb().from('terms').select('*').eq('is_current', true).order('created_at', { ascending: false }).limit(1).maybeSingle()) as Row | null;
    if (r) return { id: r.id as string, name: r.name as string, weeks: r.weeks as number };
    const made = check(await sb().from('terms').insert({ name: '첫 학기', weeks: 8 }).select('*').single()) as Row;
    return { id: made.id as string, name: made.name as string, weeks: made.weeks as number };
  },
  async saveTerm(patch) {
    const t = await this.getTerm();
    const r = check(await sb().from('terms').update(patch).eq('id', t.id).select('*').single()) as Row;
    return { id: r.id as string, name: r.name as string, weeks: r.weeks as number } as Term;
  },
  async listClasses() {
    return (check(await sb().from('classes').select('*').order('created_at')) as Row[]).map(toClass);
  },
  async getClass(id) {
    const r = check(await sb().from('classes').select('*').eq('id', id).maybeSingle()) as Row | null;
    return r ? toClass(r) : null;
  },
  async getClassByCode(code) {
    const r = check(await sb().from('classes').select('*').eq('join_code', code).maybeSingle()) as Row | null;
    return r ? toClass(r) : null;
  },
  async createClass(c) {
    const t = await this.getTerm();
    const r = check(await sb().from('classes').insert({ term_id: t.id, name: c.name, subject: c.subject, join_code: c.joinCode, join_open: c.joinOpen }).select('*').single()) as Row;
    return toClass(r);
  },
  async updateClass(id, patch) {
    const row: Row = {};
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.subject !== undefined) row.subject = patch.subject;
    if (patch.joinCode !== undefined) row.join_code = patch.joinCode;
    if (patch.joinOpen !== undefined) row.join_open = patch.joinOpen;
    check(await sb().from('classes').update(row).eq('id', id));
  },
  async getStudent(id) {
    const r = check(await sb().from('students').select('*').eq('id', id).maybeSingle()) as Row | null;
    return r ? toStudent(r) : null;
  },
  async getStudentByHash(hash) {
    const r = check(await sb().from('students').select('*').eq('google_hash', hash).maybeSingle()) as Row | null;
    return r ? toStudent(r) : null;
  },
  async getStudentByNumber(classId, number) {
    const r = check(await sb().from('students').select('*').eq('class_id', classId).eq('number', number).maybeSingle()) as Row | null;
    return r ? toStudent(r) : null;
  },
  async createStudent(s) {
    const r = check(
      await sb()
        .from('students')
        .insert({ google_hash: s.googleHash, class_id: s.classId, number: s.number, nickname: s.nickname, consented_at: s.consentedAt })
        .select('*')
        .single(),
    ) as Row;
    return toStudent(r);
  },
  async updateStudent(id, patch) {
    const row: Row = {};
    if (patch.googleHash !== undefined) row.google_hash = patch.googleHash;
    if (patch.classId !== undefined) row.class_id = patch.classId;
    if (patch.number !== undefined) row.number = patch.number;
    if (patch.nickname !== undefined) row.nickname = patch.nickname;
    if (patch.consentedAt !== undefined) row.consented_at = patch.consentedAt;
    check(await sb().from('students').update(row).eq('id', id));
  },
  async loadState(studentId) {
    const pid = await projectId(studentId);
    const [proj, intr, ans, revs, bdg, cmts] = await Promise.all([
      sb().from('projects').select('*').eq('id', pid).single(),
      sb().from('interests').select('*').eq('student_id', studentId).maybeSingle(),
      sb().from('checklist_answers').select('item_code, answer').eq('project_id', pid),
      sb().from('revisions').select('*').eq('project_id', pid).order('created_at'),
      sb().from('badges').select('badge_code, earned_at').eq('student_id', studentId),
      sb().from('teacher_comments').select('*').eq('project_id', pid).order('created_at'),
    ]);
    const i = check(intr) as Row | null;
    const state: StudentState = {
      project: toProject(check(proj) as Row),
      interests: { fields: (i?.fields as never) ?? [], outputs: (i?.outputs as never) ?? [], level: (i?.level as never) ?? null },
      checklistAnswers: Object.fromEntries((check(ans) as Row[]).map((r) => [r.item_code as string, r.answer as Answer])),
      revisions: (check(revs) as Row[]).map(
        (r): Revision => ({ field: r.field as string, oldValue: r.old_value as string, newValue: r.new_value as string, reason: r.reason as Revision['reason'], createdAt: r.created_at as string }),
      ),
      badges: Object.fromEntries((check(bdg) as Row[]).map((r) => [r.badge_code as BadgeCode, r.earned_at as string])),
      comments: (check(cmts) as Row[]).map(
        (r): TeacherComment => ({ id: r.id as string, comment: r.comment as string, createdAt: r.created_at as string, resolvedAt: (r.resolved_at as string) ?? null }),
      ),
    };
    return state;
  },
  async saveState(studentId, x) {
    const pid = await projectId(studentId);
    check(await sb().from('projects').update(fromProject(x.project)).eq('id', pid));
    check(
      await sb()
        .from('interests')
        .upsert({ student_id: studentId, fields: x.interests.fields, outputs: x.interests.outputs, level: x.interests.level, updated_at: new Date().toISOString() }),
    );
    const answers = Object.entries(x.checklistAnswers).filter(([, a]) => a);
    if (answers.length) check(await sb().from('checklist_answers').upsert(answers.map(([item_code, answer]) => ({ project_id: pid, item_code, answer }))));
    if (x.newRevisions.length)
      check(
        await sb()
          .from('revisions')
          .insert(x.newRevisions.map((r) => ({ project_id: pid, field: r.field, old_value: r.oldValue, new_value: r.newValue, reason: r.reason, created_at: r.createdAt }))),
      );
    const badges = Object.entries(x.newBadges);
    if (badges.length)
      check(
        await sb()
          .from('badges')
          .upsert(badges.map(([badge_code, earned_at]) => ({ student_id: studentId, badge_code, earned_at })), { onConflict: 'student_id,badge_code', ignoreDuplicates: true }),
      );
    if (x.resolveComments) check(await sb().from('teacher_comments').update({ resolved_at: new Date().toISOString() }).eq('project_id', pid).is('resolved_at', null));
  },
  async setProjectStatus(studentId, status: Status, statusBeforeRevision) {
    const pid = await projectId(studentId);
    check(await sb().from('projects').update({ status, status_before_revision: statusBeforeRevision, updated_at: new Date().toISOString() }).eq('id', pid));
  },
  async addComment(studentId, comment) {
    const pid = await projectId(studentId);
    check(await sb().from('teacher_comments').insert({ project_id: pid, comment }));
  },
  async classOverview(classId) {
    const rows = check(
      await sb()
        .from('students')
        .select('*, projects(title, status, progress, checklist_result, checklist_score, checklist_stale, updated_at, need_help, topic_id)')
        .eq('class_id', classId)
        .order('number'),
    ) as Row[];
    return rows.map((r) => {
      const raw = r.projects as Row | Row[] | null;
      const p = (Array.isArray(raw) ? raw[0] : raw) ?? {};
      return {
        student: toStudent(r),
        project: {
          title: (p.title as string) ?? '',
          status: ((p.status as Project['status']) ?? 'not_started') as Project['status'],
          progress: (p.progress as number) ?? 0,
          checklistResult: (p.checklist_result as Project['checklistResult']) ?? null,
          checklistScore: (p.checklist_score as number) ?? null,
          checklistStale: (p.checklist_stale as boolean) ?? false,
          updatedAt: (p.updated_at as string) ?? (r.created_at as string),
          needHelp: (p.need_help as boolean) ?? false,
          topicId: (p.topic_id as string) ?? null,
        },
      };
    });
  },
  async topicPopularity(classId) {
    const rows = check(await sb().from('projects').select('topic_id, students!inner(class_id)').eq('students.class_id', classId).not('topic_id', 'is', null)) as Row[];
    const out: Record<string, number> = {};
    for (const r of rows) out[r.topic_id as string] = (out[r.topic_id as string] ?? 0) + 1;
    return out;
  },
};
