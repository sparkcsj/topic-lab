import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseTopic, editProject, finishWizardStep, saveInterests, submitPlan, syncBadges } from '../lib/actions';
import { buildPrompt } from '../lib/ai/prompts';
import { calcProgress } from '../lib/progress';
import { emptyData } from '../lib/store/empty';
import type { Topic } from '../lib/types';

const topic: Topic = { id: 'D01', title: '기온 상승과 열대야 일수', subject: '데이터과학', fields: ['자연·의약'], outputs: ['시각화'], level: '기초', sampleQuestion: '열대야는 늘었는가?', dataSources: '기상자료개방포털', searchWords: '', dataColumns: '', isHidden: false };

test('관심사 → 주제 → 마법사 → 제출 흐름', () => {
  let d = emptyData();
  d.profile = { className: '테스트반', subject: '데이터과학', number: 7, nickname: '별빛', consentedAt: '' };
  d = saveInterests(d, { fields: ['자연·의약'], outputs: ['시각화'], level: '기초' });
  assert.equal(d.project.status, 'drafting');
  d = chooseTopic(d, 'as-is', topic);
  assert.equal(d.project.question, '열대야는 늘었는가?');
  assert.equal(d.project.dataSource, '기상자료개방포털');
  assert.equal(calcProgress(d), 15);
  assert.ok(syncBadges(d).newBadges.includes('explorer'));

  d = finishWizardStep(d, 'question');
  assert.equal(d.revisions.length, 2); // 주제명, 탐구 질문 최초 기록
  d = finishWizardStep(d, 'question');
  assert.equal(d.revisions.length, 2, '바뀐 게 없으면 이력 없음');
  d = editProject(d, { question: '서울의 열대야 일수는 30년 동안 늘었는가?' });
  assert.equal(d.revisions.length, 2, '자동 저장 때는 이력 없음');
  d = finishWizardStep(d, 'question');
  assert.equal(d.revisions.length, 3);
  assert.equal(calcProgress(d), 25);

  d = finishWizardStep(finishWizardStep(d, 'data'), 'method');
  d = { ...d, project: { ...d.project, checklistResult: 'yellow', checklistScore: 14 } };
  assert.equal(calcProgress(d), 55);
  d = editProject(d, { method: '연도별 평균 비교' });
  assert.equal(d.project.checklistStale, true);
  d = submitPlan(d);
  assert.equal(d.project.status, 'submitted');
  assert.equal(calcProgress(d), 65);
  assert.ok(d.revisions.some((r) => r.reason === 'submit'));
});

test('조금 바꿔서 시작: 주제명만, 질문은 회색 예시', () => {
  const d = chooseTopic(emptyData(), 'tweak', topic);
  assert.equal(d.project.title, topic.title);
  assert.equal(d.project.question, '');
  assert.equal(d.project.questionHint, topic.sampleQuestion);
});

test('프롬프트에 수강반·번호·닉네임이 들어가지 않는다', () => {
  const nick = '별빛닉네임';
  for (const step of ['question', 'data', 'method', 'checklist'] as const) {
    const text = buildPrompt(step, {
      subject: '데이터과학',
      interests: { fields: ['공학'], outputs: ['AI'], level: '심화' },
      project: { title: '주제', question: '질문', dataSource: '데이터', dataColumns: '열', method: '방법' },
      weeks: 8,
    });
    assert.ok(!text.includes(nick) && !text.includes('테스트반') && !text.includes('번호'));
    assert.ok(!text.includes('{'), `${step}: 치환 안 된 빈칸이 없다`);
  }
});
