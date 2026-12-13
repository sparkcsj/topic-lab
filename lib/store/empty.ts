import type { Project, StudentData } from '../types';

export function emptyProject(): Project {
  return {
    topicId: null,
    title: '',
    question: '',
    questionHint: '',
    dataSource: '',
    dataUrl: '',
    dataColumns: '',
    method: '',
    tools: '',
    outputDesc: '',
    motivation: '',
    weeklyPlan: [],
    aiUsedSteps: [],
    wizardDone: [],
    status: 'not_started',
    checklistAnswers: {},
    checklistScore: null,
    checklistResult: null,
    checklistStale: false,
    submittedAt: null,
    updatedAt: new Date().toISOString(),
    needHelp: false,
  };
}

export function emptyData(): StudentData {
  return {
    version: 1,
    profile: null,
    interests: { fields: [], outputs: [], level: null },
    project: emptyProject(),
    revisions: [],
    committed: {},
    badges: {},
    recSeed: Math.floor(Math.random() * 1e9),
    recPage: 0,
    lastPath: '/home',
    teacherComments: [],
  };
}

// 저장된 값이 예전 모양이거나 일부가 빠져 있어도 안전하게 채운다
export function normalize(raw: unknown): StudentData {
  const base = emptyData();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<StudentData>;
  return {
    ...base,
    ...r,
    version: 1,
    interests: { ...base.interests, ...(r.interests ?? {}) },
    project: { ...base.project, ...(r.project ?? {}) },
    revisions: Array.isArray(r.revisions) ? r.revisions : [],
    committed: r.committed ?? {},
    badges: r.badges ?? {},
    teacherComments: Array.isArray(r.teacherComments) ? r.teacherComments : [],
  };
}
