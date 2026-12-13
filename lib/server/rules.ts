// 학생이 보낸 저장 요청을 서버가 검사해서 "믿을 수 있는 값"으로 바꾸는 규칙 (순수 함수, 테스트 가능)
// - 상태값·제출 시각·체크리스트 판정·진행도·배지는 서버가 정한다 (학생이 마음대로 못 바꿈)
// - 수강반·번호는 아예 받지 않는다
import { TRACKED } from '../actions';
import { CHECKLIST_ITEMS, judge } from '../checklist';
import { calcProgress, earnedNow } from '../progress';
import { emptyData } from '../store/empty';
import { FIELDS, LEVELS, OUTPUTS, WIZARD_STEPS, type Answer, type AiStep, type BadgeCode, type Revision, type StudentData } from '../types';
import type { ProjectRow, StudentState } from './repo/types';

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const arr = <T extends string>(v: unknown, allowed: readonly T[], max = 10): T[] =>
  Array.isArray(v) ? ([...new Set(v.filter((x) => (allowed as readonly string[]).includes(x)))].slice(0, max) as T[]) : [];
const AI_STEPS: AiStep[] = ['question', 'data', 'method', 'checklist'];
const TRACKED_FIELDS = Object.values(TRACKED).flat() as string[];

export function applyClientSave(old: StudentState, raw: unknown, now = new Date().toISOString()) {
  const c = (raw && typeof raw === 'object' ? raw : {}) as Partial<StudentData>;
  const cp = (c.project ?? {}) as Partial<StudentData['project']>;
  const ci = (c.interests ?? {}) as Partial<StudentData['interests']>;
  const o = old.project;

  const interests = {
    fields: arr(ci.fields, FIELDS, 2),
    outputs: arr(ci.outputs, OUTPUTS, 2),
    level: (LEVELS as readonly string[]).includes(ci.level as string) ? (ci.level as StudentData['interests']['level']) : null,
  };

  const answers: Partial<Record<string, Answer>> = {};
  const ca = (cp.checklistAnswers ?? {}) as Record<string, unknown>;
  for (const i of CHECKLIST_ITEMS) if (['yes', 'unsure', 'no'].includes(ca[i.code] as string)) answers[i.code] = ca[i.code] as Answer;

  // 판정은 학생이 [판정하기]를 눌렀을 때만 생기므로 "판정 있음" 여부만 받고 결과는 서버가 다시 계산
  const judged = cp.checklistResult != null && CHECKLIST_ITEMS.every((i) => answers[i.code]);
  const verdict = judged ? judge(answers) : null;

  const project: ProjectRow = {
    ...o,
    topicId: typeof cp.topicId === 'string' ? cp.topicId.slice(0, 20) : null,
    title: str(cp.title, 60),
    question: str(cp.question, 200),
    questionHint: str(cp.questionHint, 200),
    dataSource: str(cp.dataSource, 200),
    dataUrl: str(cp.dataUrl, 300),
    dataColumns: str(cp.dataColumns, 300),
    method: str(cp.method, 400),
    tools: str(cp.tools, 200),
    outputDesc: str(cp.outputDesc, 300),
    motivation: str(cp.motivation, 400),
    weeklyPlan: Array.isArray(cp.weeklyPlan) ? cp.weeklyPlan.slice(0, 20).map((w) => str(w, 80)) : [],
    aiUsedSteps: arr(cp.aiUsedSteps, AI_STEPS),
    wizardDone: arr(cp.wizardDone, WIZARD_STEPS),
    checklistScore: verdict?.score ?? null,
    checklistResult: verdict?.result ?? null,
    checklistStale: !!cp.checklistStale && !!verdict,
    needHelp: !!cp.needHelp,
    committed: typeof c.committed === 'object' && c.committed ? Object.fromEntries(Object.entries(c.committed).filter(([k]) => TRACKED_FIELDS.includes(k)).map(([k, v]) => [k, str(v, 2000)])) : o.committed,
    recSeed: Number.isInteger(c.recSeed) ? (c.recSeed as number) : o.recSeed,
    recPage: Number.isInteger(c.recPage) ? Math.max(0, Math.min(50, c.recPage as number)) : o.recPage,
    lastPath: typeof c.lastPath === 'string' && /^\/[a-z/]*$/.test(c.lastPath) ? c.lastPath.slice(0, 40) : o.lastPath,
    updatedAt: now,
  };

  // 상태값 (PRD 11.1) — 서버가 정한다
  const passed = project.checklistResult === 'green' || project.checklistResult === 'yellow';
  const wantsSubmit = !!cp.submittedAt && cp.submittedAt !== o.submittedAt; // 학생이 [제출]을 눌렀다
  let status = o.status;
  let statusBeforeRevision = o.statusBeforeRevision;
  let submittedAt = o.submittedAt;
  let resolveComments = false;
  if (status === 'not_started' && interests.level) status = 'drafting';
  if (wantsSubmit && passed && project.motivation.trim()) {
    if (status === 'drafting') status = 'submitted';
    else if (status === 'revision_requested') {
      status = statusBeforeRevision ?? 'submitted';
      statusBeforeRevision = null;
      resolveComments = true;
    }
    submittedAt = now;
  }
  project.status = status;
  project.statusBeforeRevision = statusBeforeRevision;
  project.submittedAt = submittedAt;

  // 수정 이력: 새로 생긴 것만, 정해진 항목만
  const clientRevs = Array.isArray(c.revisions) ? c.revisions : [];
  const newRevisions: Revision[] = clientRevs
    .slice(old.revisions.length, old.revisions.length + 30)
    .filter((r): r is Revision => !!r && TRACKED_FIELDS.includes(r.field) && ['step', 'submit', 'resubmit'].includes(r.reason))
    .map((r) => ({ field: r.field, oldValue: str(r.oldValue, 2000), newValue: str(r.newValue, 2000), reason: r.reason, createdAt: now }));

  // 진행도와 배지도 서버가 계산
  const view: StudentData = { ...emptyData(), interests, project: { ...project, checklistAnswers: answers } };
  project.progress = calcProgress(view);
  const newBadges: Partial<Record<BadgeCode, string>> = {};
  for (const b of earnedNow(view)) if (!old.badges[b]) newBadges[b] = now;

  return { interests, project, checklistAnswers: answers, newRevisions, newBadges, resolveComments };
}
