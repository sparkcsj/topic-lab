// 학생 기록을 바꾸는 규칙 모음 (상태값, 수정 이력, 배지). 저장 방식과 무관한 순수 함수.
import { sourcesForTopic } from './dataGuide';
import { earnedNow } from './progress';
import type { Project, RevisionReason, StudentData, Topic, WizardStep } from './types';

// 수정 이력을 남길 항목 (S-07: [다음], 제출, 재제출 때 직전 값과 다를 때만)
export const TRACKED: Record<WizardStep | 'plan', (keyof Project)[]> = {
  question: ['title', 'question'],
  data: ['dataSource', 'dataUrl', 'dataColumns'],
  method: ['method', 'tools', 'outputDesc'],
  plan: ['motivation', 'weeklyPlan'],
};

export const FIELD_LABEL: Partial<Record<keyof Project, string>> = {
  title: '주제명',
  question: '탐구 질문',
  dataSource: '데이터 출처',
  dataUrl: '데이터 링크',
  dataColumns: '주요 항목',
  method: '분석 방법',
  tools: '사용 도구',
  outputDesc: '결과물 설명',
  motivation: '선정 동기',
  weeklyPlan: '주차별 계획',
};

const asText = (v: unknown) => (Array.isArray(v) ? v.map((x, i) => `${i + 1}주: ${x}`).filter((x) => !/: $/.test(x)).join('\n') : String(v ?? ''));

export function commitRevisions(d: StudentData, keys: (keyof Project)[], reason: RevisionReason): StudentData {
  const now = new Date().toISOString();
  const revisions = [...d.revisions];
  const committed = { ...d.committed };
  for (const k of keys) {
    const value = asText(d.project[k]);
    const prev = committed[k] ?? '';
    if (value !== prev) {
      revisions.push({ field: k, oldValue: prev, newValue: value, reason, createdAt: now });
      committed[k] = value;
    }
  }
  return { ...d, revisions, committed };
}

// 배지: 새로 조건을 만족한 배지만 시각을 기록
export function syncBadges(d: StudentData): { data: StudentData; newBadges: string[] } {
  const badges = { ...d.badges };
  const newBadges: string[] = [];
  for (const code of earnedNow(d)) {
    if (!badges[code]) {
      badges[code] = new Date().toISOString();
      newBadges.push(code);
    }
  }
  return { data: newBadges.length ? { ...d, badges } : d, newBadges };
}

export function saveInterests(d: StudentData, interests: StudentData['interests']): StudentData {
  const status = d.project.status === 'not_started' ? 'drafting' : d.project.status;
  return { ...d, interests, project: { ...d.project, status } };
}

export type StartMode = 'as-is' | 'tweak' | 'own';

// S-06 버튼 동작
export function chooseTopic(d: StudentData, mode: StartMode, topic?: Topic, ownTitle = ''): StudentData {
  const p = d.project;
  const next: Project = {
    ...p,
    topicId: mode === 'own' ? null : (topic?.id ?? null),
    title: mode === 'own' ? ownTitle.trim() : (topic?.title ?? ''),
    question: mode === 'as-is' ? (topic?.sampleQuestion ?? '') : '',
    questionHint: mode === 'own' ? '' : (topic?.sampleQuestion ?? ''),
    dataSource: mode === 'as-is' ? (topic?.dataSources ?? '') : '',
    dataUrl: mode === 'as-is' && topic ? (sourcesForTopic(topic, '')[0]?.url ?? '') : '',
    dataColumns: mode === 'as-is' ? (topic?.dataColumns ?? '') : '',
    method: '',
    tools: '',
    outputDesc: '',
    wizardDone: [],
    checklistStale: p.checklistResult !== null,
    needHelp: false,
    status: p.status === 'not_started' ? 'drafting' : p.status,
    updatedAt: new Date().toISOString(),
  };
  return { ...d, project: next };
}

export function hasWizardContent(p: Project) {
  return [p.question, p.dataSource, p.dataUrl, p.dataColumns, p.method, p.tools, p.outputDesc].some((v) => v.trim() !== '');
}

// 마법사 내용 수정: 체크리스트 판정 뒤에 바뀌면 "다시 점검" 표시
export function editProject(d: StudentData, patch: Partial<Project>): StudentData {
  const p = d.project;
  const wizardKeys = [...TRACKED.question, ...TRACKED.data, ...TRACKED.method] as string[];
  const touchesWizard = Object.keys(patch).some((k) => wizardKeys.includes(k) && (patch as Record<string, unknown>)[k] !== (p as Record<string, unknown>)[k]);
  return {
    ...d,
    project: {
      ...p,
      ...patch,
      checklistStale: p.checklistStale || (touchesWizard && p.checklistResult !== null),
      updatedAt: new Date().toISOString(),
    },
  };
}

export function finishWizardStep(d: StudentData, step: WizardStep): StudentData {
  const withRev = commitRevisions(d, TRACKED[step], 'step');
  const done = withRev.project.wizardDone.includes(step) ? withRev.project.wizardDone : [...withRev.project.wizardDone, step];
  return { ...withRev, project: { ...withRev.project, wizardDone: done } };
}

export function submitPlan(d: StudentData): StudentData {
  const resubmit = d.project.submittedAt !== null;
  const keys = [...TRACKED.question, ...TRACKED.data, ...TRACKED.method, ...TRACKED.plan];
  const withRev = commitRevisions(d, keys, resubmit ? 'resubmit' : 'submit');
  const p = withRev.project;
  // 11.1: 작성 중 → 제출. 제출·제작 중에 다시 내면 상태 유지
  const status = p.status === 'drafting' || p.status === 'not_started' ? 'submitted' : p.status;
  return { ...withRev, project: { ...p, status, submittedAt: new Date().toISOString() } };
}
