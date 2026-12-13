import 'server-only';
import { normalize } from '../store/empty';
import type { StudentData } from '../types';
import type { ClassRow, StudentRow, StudentState } from './repo/types';

// DB 기록 → 화면이 쓰는 StudentData
export function toStudentData(student: StudentRow, cls: ClassRow, s: StudentState): StudentData {
  const { statusBeforeRevision: _a, progress: _b, id: _c, committed, recSeed, recPage, lastPath, ...project } = s.project;
  void _a;
  void _b;
  void _c;
  return normalize({
    version: 1,
    profile: { className: cls.name, subject: cls.subject, number: student.number, nickname: student.nickname, consentedAt: student.consentedAt ?? '' },
    interests: s.interests,
    project: { ...project, checklistAnswers: s.checklistAnswers },
    revisions: s.revisions,
    committed,
    badges: s.badges,
    recSeed,
    recPage,
    lastPath,
    teacherComments: s.comments,
  });
}
