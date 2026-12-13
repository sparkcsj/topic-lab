// 서버가 학생 저장 요청을 검사하는 규칙 (PRD 11.1 상태값, 12.2 접근 권한)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseTopic, finishWizardStep, saveInterests, submitPlan } from '../lib/actions';
import { applyClientSave } from '../lib/server/rules';
import type { StudentState } from '../lib/server/repo/types';
import { emptyData, emptyProject } from '../lib/store/empty';
import type { StudentData, Topic } from '../lib/types';

function emptyState(): StudentState {
  const { checklistAnswers: _x, ...p } = emptyProject();
  void _x;
  return {
    interests: { fields: [], outputs: [], level: null },
    project: { ...p, id: 'p1', statusBeforeRevision: null, progress: 0, committed: {}, recSeed: 1, recPage: 0, lastPath: '/home' },
    checklistAnswers: {},
    revisions: [],
    badges: {},
    comments: [],
  };
}
const yes = Object.fromEntries(['A1', 'A2', 'A3', 'A4', 'A5', 'B1', 'B2', 'B3', 'B4', 'B5'].map((c) => [c, 'yes' as const]));
const topic: Topic = { id: 'D01', title: '열대야', subject: '데이터과학', fields: ['자연·의약'], outputs: ['시각화'], level: '기초', sampleQuestion: 'q?', dataSources: 'kma', searchWords: '', dataColumns: '', isHidden: false };

function readyClient(): StudentData {
  let d = emptyData();
  d = saveInterests(d, { fields: ['자연·의약'], outputs: ['시각화'], level: '기초' });
  d = chooseTopic(d, 'as-is', topic);
  for (const s of ['question', 'data', 'method'] as const) d = finishWizardStep(d, s);
  d = { ...d, project: { ...d.project, checklistAnswers: yes, checklistResult: 'green', checklistScore: 20, motivation: '궁금해서', weeklyPlan: ['조사'] } };
  return d;
}

test('학생이 상태·판정·진행도를 마음대로 바꿀 수 없다', () => {
  const d = emptyData();
  const forged = { ...d, project: { ...d.project, status: 'completed', checklistResult: 'green', checklistScore: 20 } };
  const r = applyClientSave(emptyState(), forged);
  assert.equal(r.project.status, 'not_started');
  assert.equal(r.project.checklistResult, null, '답이 없으면 판정 없음');
  assert.equal(r.project.progress, 0);
});

test('판정은 서버가 답으로 다시 계산한다', () => {
  const d = readyClient();
  const forged = { ...d, project: { ...d.project, checklistAnswers: { ...yes, A2: 'no' as const }, checklistResult: 'green' as const, checklistScore: 20 } };
  const r = applyClientSave(emptyState(), forged);
  assert.equal(r.project.checklistResult, 'yellow');
  assert.equal(r.project.checklistScore, 18);
});

test('제출 → 보완요청 → 재제출이면 원래 상태로 돌아가고 코멘트가 해결된다', () => {
  let state = emptyState();
  const client = submitPlan(readyClient());
  let r = applyClientSave(state, client, '2026-12-13T01:00:00Z');
  assert.equal(r.project.status, 'submitted');
  assert.equal(r.project.progress, 65);
  assert.deepEqual(Object.keys(r.newBadges).sort(), ['designer', 'explorer', 'validator']);

  // 교사가 보완요청
  state = { ...state, project: { ...r.project, status: 'revision_requested', statusBeforeRevision: 'submitted' }, revisions: r.newRevisions };
  // 그냥 저장만 하면 그대로 보완요청
  r = applyClientSave(state, { ...client, project: { ...client.project, submittedAt: r.project.submittedAt } }, '2026-12-13T01:05:00Z');
  assert.equal(r.project.status, 'revision_requested');
  assert.equal(r.resolveComments, false);
  // 다시 제출
  const resub = submitPlan({ ...client, project: { ...client.project, motivation: '고쳤어요' } });
  r = applyClientSave(state, resub, '2026-12-13T01:10:00Z');
  assert.equal(r.project.status, 'submitted');
  assert.equal(r.resolveComments, true);
});

test('체크리스트를 통과하지 않으면 제출되지 않는다', () => {
  const d = readyClient();
  const red = submitPlan({ ...d, project: { ...d.project, checklistAnswers: Object.fromEntries(Object.keys(yes).map((k) => [k, 'no' as const])) } });
  const r = applyClientSave(emptyState(), red);
  assert.equal(r.project.status, 'drafting');
  assert.equal(r.project.submittedAt, null);
});

test('수정 이력은 새로 생긴 것만, 정해진 항목만 받는다', () => {
  const d = readyClient();
  const bad = { ...d, revisions: [...d.revisions, { field: 'status', oldValue: '', newValue: 'x', reason: 'step' as const, createdAt: '' }] };
  const r = applyClientSave(emptyState(), bad);
  assert.equal(r.newRevisions.length, d.revisions.length);
  assert.ok(r.newRevisions.every((x) => x.field !== 'status'));
});

test('글자 수 제한과 이상한 값 거르기', () => {
  const d = emptyData();
  const r = applyClientSave(emptyState(), { ...d, interests: { fields: ['공학', '해킹', '교육', '예체능'], outputs: ['AI'], level: '만렙' }, project: { ...d.project, title: 'x'.repeat(500) }, lastPath: 'https://evil.example' });
  assert.deepEqual(r.interests.fields, ['공학', '교육']);
  assert.equal(r.interests.level, null);
  assert.equal(r.project.title.length, 60);
  assert.equal(r.project.lastPath, '/home');
});
