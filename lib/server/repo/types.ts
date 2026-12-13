// 저장소(DB) 인터페이스. supabase.ts = 실제 DB, memory.ts = 연습용(서버 메모리)
import type { Answer, BadgeCode, Interests, Project, Revision, Status, Subject, TeacherComment } from '../../types';

export type Term = { id: string; name: string; weeks: number };
export type ClassRow = { id: string; name: string; subject: Subject; joinCode: string; joinOpen: boolean; createdAt: string };
export type StudentRow = {
  id: string;
  googleHash: string | null;
  classId: string;
  number: number;
  nickname: string;
  consentedAt: string | null;
  createdAt: string;
};

// 프로젝트 + 이어 하기용 값 + 서버만 쓰는 값
export type ProjectRow = Omit<Project, 'checklistAnswers'> & {
  id: string;
  statusBeforeRevision: Status | null;
  progress: number;
  committed: Record<string, string>;
  recSeed: number;
  recPage: number;
  lastPath: string;
};

export type StudentState = {
  interests: Interests;
  project: ProjectRow;
  checklistAnswers: Partial<Record<string, Answer>>;
  revisions: Revision[];
  badges: Partial<Record<BadgeCode, string>>;
  comments: TeacherComment[];
};

export type Overview = {
  student: StudentRow;
  project: Pick<ProjectRow, 'title' | 'status' | 'progress' | 'checklistResult' | 'checklistScore' | 'checklistStale' | 'updatedAt' | 'needHelp' | 'topicId'>;
};

export class DuplicateError extends Error {}

export interface Repo {
  // 학기
  getTerm(): Promise<Term>;
  saveTerm(patch: Partial<Omit<Term, 'id'>>): Promise<Term>;
  // 수강반
  listClasses(): Promise<ClassRow[]>;
  getClass(id: string): Promise<ClassRow | null>;
  getClassByCode(code: string): Promise<ClassRow | null>;
  createClass(c: Omit<ClassRow, 'id' | 'createdAt'>): Promise<ClassRow>; // joinCode 중복이면 DuplicateError
  updateClass(id: string, patch: Partial<Omit<ClassRow, 'id' | 'createdAt'>>): Promise<void>;
  // 학생
  getStudent(id: string): Promise<StudentRow | null>;
  getStudentByHash(hash: string): Promise<StudentRow | null>;
  getStudentByNumber(classId: string, number: number): Promise<StudentRow | null>;
  createStudent(s: Omit<StudentRow, 'id' | 'createdAt'>): Promise<StudentRow>; // (수강반, 번호) 중복이면 DuplicateError
  updateStudent(id: string, patch: Partial<Omit<StudentRow, 'id' | 'createdAt'>>): Promise<void>; // 중복이면 DuplicateError
  // 학생 기록
  loadState(studentId: string): Promise<StudentState>; // 없으면 빈 기록을 만들어 돌려준다
  saveState(
    studentId: string,
    s: { interests: Interests; project: ProjectRow; checklistAnswers: Partial<Record<string, Answer>>; newRevisions: Revision[]; newBadges: Partial<Record<BadgeCode, string>>; resolveComments: boolean },
  ): Promise<void>;
  setProjectStatus(studentId: string, status: Status, statusBeforeRevision: Status | null): Promise<void>;
  addComment(studentId: string, comment: string): Promise<void>;
  // 교사 현황
  classOverview(classId: string): Promise<Overview[]>;
  topicPopularity(classId: string): Promise<Record<string, number>>;
}
