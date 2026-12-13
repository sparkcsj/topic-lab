import 'server-only';
// 연습용 저장소: 서버 메모리에만 저장 (DEMO_MODE=true). 서버를 끄면 사라진다.
import { randomUUID } from 'node:crypto';
import { emptyProject } from '../../store/empty';
import type { BadgeCode, TeacherComment } from '../../types';
import { DuplicateError, type ClassRow, type ProjectRow, type Repo, type StudentRow, type StudentState, type Term } from './types';

type Db = {
  term: Term;
  classes: ClassRow[];
  students: StudentRow[];
  states: Map<string, StudentState>;
};

const g = globalThis as unknown as { __jjMemDb?: Db };
const now = () => new Date().toISOString();

function db(): Db {
  if (!g.__jjMemDb) {
    g.__jjMemDb = {
      term: { id: 't1', name: '첫 학기', weeks: 8 },
      classes: [{ id: randomUUID(), name: '테스트반', subject: '데이터과학', joinCode: 'TEST01', joinOpen: true, createdAt: now() }],
      students: [],
      states: new Map(),
    };
  }
  return g.__jjMemDb;
}

export function newProjectRow(): ProjectRow {
  const p = emptyProject();
  const { checklistAnswers: _omit, ...rest } = p;
  void _omit;
  return { ...rest, id: randomUUID(), statusBeforeRevision: null, progress: 0, committed: {}, recSeed: Math.floor(Math.random() * 1e9), recPage: 0, lastPath: '/home' };
}

const clone = <T,>(v: T): T => structuredClone(v);

export const memoryRepo: Repo = {
  async getTerm() {
    return clone(db().term);
  },
  async saveTerm(patch) {
    db().term = { ...db().term, ...patch };
    return clone(db().term);
  },
  async listClasses() {
    return clone(db().classes);
  },
  async getClass(id) {
    return clone(db().classes.find((c) => c.id === id) ?? null);
  },
  async getClassByCode(code) {
    return clone(db().classes.find((c) => c.joinCode === code) ?? null);
  },
  async createClass(c) {
    if (db().classes.some((x) => x.joinCode === c.joinCode)) throw new DuplicateError('join_code');
    const row = { ...c, id: randomUUID(), createdAt: now() };
    db().classes.push(row);
    return clone(row);
  },
  async updateClass(id, patch) {
    if (patch.joinCode && db().classes.some((x) => x.joinCode === patch.joinCode && x.id !== id)) throw new DuplicateError('join_code');
    const c = db().classes.find((x) => x.id === id);
    if (c) Object.assign(c, patch);
  },
  async getStudent(id) {
    return clone(db().students.find((s) => s.id === id) ?? null);
  },
  async getStudentByHash(hash) {
    return clone(db().students.find((s) => s.googleHash === hash) ?? null);
  },
  async getStudentByNumber(classId, number) {
    return clone(db().students.find((s) => s.classId === classId && s.number === number) ?? null);
  },
  async createStudent(s) {
    if (db().students.some((x) => x.classId === s.classId && x.number === s.number)) throw new DuplicateError('number');
    if (s.googleHash && db().students.some((x) => x.googleHash === s.googleHash)) throw new DuplicateError('hash');
    const row = { ...s, id: randomUUID(), createdAt: now() };
    db().students.push(row);
    return clone(row);
  },
  async updateStudent(id, patch) {
    const st = db().students.find((x) => x.id === id);
    if (!st) return;
    const next = { ...st, ...patch };
    if (db().students.some((x) => x.id !== id && x.classId === next.classId && x.number === next.number)) throw new DuplicateError('number');
    if (next.googleHash && db().students.some((x) => x.id !== id && x.googleHash === next.googleHash)) throw new DuplicateError('hash');
    Object.assign(st, patch);
  },
  async loadState(studentId) {
    let s = db().states.get(studentId);
    if (!s) {
      s = { interests: { fields: [], outputs: [], level: null }, project: newProjectRow(), checklistAnswers: {}, revisions: [], badges: {}, comments: [] };
      db().states.set(studentId, s);
    }
    return clone(s);
  },
  async saveState(studentId, x) {
    const s = await this.loadState(studentId);
    const badges = { ...s.badges };
    for (const [k, v] of Object.entries(x.newBadges)) if (!badges[k as BadgeCode]) badges[k as BadgeCode] = v;
    const comments: TeacherComment[] = x.resolveComments ? s.comments.map((c) => (c.resolvedAt ? c : { ...c, resolvedAt: now() })) : s.comments;
    db().states.set(studentId, {
      interests: clone(x.interests),
      project: clone(x.project),
      checklistAnswers: clone(x.checklistAnswers),
      revisions: [...s.revisions, ...clone(x.newRevisions)],
      badges,
      comments,
    });
  },
  async setProjectStatus(studentId, status, statusBeforeRevision) {
    const s = await this.loadState(studentId);
    s.project.status = status;
    s.project.statusBeforeRevision = statusBeforeRevision;
    s.project.updatedAt = now();
    db().states.set(studentId, s);
  },
  async addComment(studentId, comment) {
    const s = await this.loadState(studentId);
    s.comments.push({ id: randomUUID(), comment, createdAt: now(), resolvedAt: null });
    db().states.set(studentId, s);
  },
  async classOverview(classId) {
    const list = db().students.filter((s) => s.classId === classId);
    return Promise.all(
      list.map(async (student) => {
        const st = await this.loadState(student.id);
        const p = st.project;
        return {
          student: clone(student),
          project: { title: p.title, status: p.status, progress: p.progress, checklistResult: p.checklistResult, checklistScore: p.checklistScore, checklistStale: p.checklistStale, updatedAt: p.updatedAt, needHelp: p.needHelp, topicId: p.topicId },
        };
      }),
    );
  },
  async topicPopularity(classId) {
    const out: Record<string, number> = {};
    for (const s of db().students.filter((x) => x.classId === classId)) {
      const t = db().states.get(s.id)?.project.topicId;
      if (t) out[t] = (out[t] ?? 0) + 1;
    }
    return out;
  },
};

// 테스트용: 메모리 비우기
export function resetMemoryDb() {
  g.__jjMemDb = undefined;
}
