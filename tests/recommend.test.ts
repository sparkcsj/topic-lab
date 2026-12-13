// 실행: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from '../lib/csv';
import { toTopics } from '../lib/bank';
import { candidates, page, PAGE_SIZE, recommend, scoreTopic } from '../lib/recommend';
import type { Topic } from '../lib/types';

const errors: string[] = [];
const topics = toTopics(parseCsv(readFileSync(join(__dirname, '../data/topic_bank.csv'), 'utf-8')), errors);

test('주제 은행 CSV에 오류가 없고 76개다', () => {
  assert.deepEqual(errors, []);
  assert.equal(topics.length, 76);
});

test('PRD 5.4 표의 후보 수가 나온다', () => {
  const expected = {
    정보: { 엑셀: 17, 기초: 30, 심화: 34 },
    데이터과학: { 엑셀: 20, 기초: 37, 심화: 46 },
  } as const;
  for (const subject of ['정보', '데이터과학'] as const) {
    for (const level of ['엑셀', '기초', '심화'] as const) {
      const n = candidates(topics, subject, level).length;
      assert.equal(n, expected[subject][level], `${subject}·${level}: ${n}개`);
      assert.ok(n >= 15, `${subject}·${level} 후보가 15개 이상`);
    }
  }
});

test('역량보다 어려운 주제와 다른 과목 주제는 후보가 아니다', () => {
  for (const t of candidates(topics, '정보', '엑셀')) {
    assert.equal(t.level, '엑셀');
    assert.ok(t.subject === '정보' || t.subject === '공통');
  }
});

test('점수 계산 (5.2)', () => {
  const t: Topic = { id: 'X', title: 'x', subject: '공통', fields: ['공학'], outputs: ['웹앱'], level: '기초', sampleQuestion: '', dataSources: '', searchWords: '', dataColumns: '', isHidden: false };
  const input = { subject: '정보' as const, fields: ['공학' as const], outputs: ['웹앱' as const], level: '기초' as const };
  assert.equal(scoreTopic(t, input), 3 + 2 + 2);
  assert.equal(scoreTopic(t, { ...input, level: '심화' }), 3 + 2 + 1);
  assert.equal(scoreTopic({ ...t, level: '엑셀' }, { ...input, level: '심화' }), 3 + 2);
  assert.equal(scoreTopic(t, input, { X: 3 }), 6);
});

test('완료 확인: 데이터과학 + 엑셀에서 한 화면에 12개가 나온다', () => {
  const r = recommend(topics, { subject: '데이터과학', fields: ['자연·의약'], outputs: ['시각화'], level: '엑셀' });
  assert.equal(PAGE_SIZE, 12);
  assert.equal(page(r.list, 0).items.length, 12);
});

test('3점 이상(관심 맞춤)이 먼저, 관심 계열 밖은 라벨을 달고 뒤에', () => {
  const r = recommend(topics, { subject: '정보', fields: ['공학'], outputs: ['웹앱'], level: '기초' });
  assert.equal(r.list[0].outsideInterest, false);
  assert.ok(r.list.every((s) => s.outsideInterest === s.score < 3));
  // 첫 화면에서는 관심 맞춤 주제가 라벨 붙은 주제보다 앞에 온다
  const first = page(r.list, 0).items;
  const i = first.findIndex((s) => s.outsideInterest);
  assert.ok(i === -1 || first.slice(i).every((s) => s.outsideInterest));
  assert.equal(r.list.length, candidates(topics, '정보', '기초').length, '후보를 모두 볼 수 있다');
  assert.equal(new Set(r.list.map((s) => s.topic.id)).size, r.list.length, '같은 주제가 두 번 나오지 않는다');
});

test('다양성: 한 화면에 같은 계열(첫 계열)이 3개를 넘지 않는다', () => {
  for (const subject of ['정보', '데이터과학'] as const)
    for (const level of ['엑셀', '기초', '심화'] as const) {
      const r = recommend(topics, { subject, fields: ['자연·의약'], outputs: ['시각화'], level });
      const first = page(r.list, 0).items;
      const count: Record<string, number> = {};
      for (const s of first) count[s.topic.fields[0]] = (count[s.topic.fields[0]] ?? 0) + 1;
      assert.ok(Object.values(count).every((n) => n <= 3), `${subject}·${level}: ${JSON.stringify(count)}`);
    }
});

test('관심 맞춤이 적으면 관심 계열 밖 주제로 넓히고 라벨을 단다', () => {
  const few: Topic[] = topics.slice(0, 10).map((t) => ({ ...t, subject: '정보', level: '엑셀', fields: ['교육'], outputs: ['보고서'] }));
  few[0] = { ...few[0], fields: ['예체능'], outputs: ['AI'] };
  const r = recommend(few, { subject: '정보', fields: ['예체능'], outputs: ['AI'], level: '엑셀' });
  assert.equal(r.list[0].outsideInterest, false);
  assert.ok(r.list.slice(1).every((s) => s.outsideInterest));
  assert.equal(r.list.length, 10);
});

test('같은 시드면 같은 순서', () => {
  const input = { subject: '데이터과학' as const, fields: ['경영·경제' as const], outputs: ['보고서' as const], level: '기초' as const };
  const a = recommend(topics, input, { seed: 42 }).list.map((s) => s.topic.id);
  const b = recommend(topics, input, { seed: 42 }).list.map((s) => s.topic.id);
  assert.deepEqual(a, b);
});

test('엑셀 + 웹앱/AI이면 코딩 없는 방법 안내', () => {
  assert.equal(recommend(topics, { subject: '정보', fields: ['공학'], outputs: ['AI'], level: '엑셀' }).noCodeTip, true);
  assert.equal(recommend(topics, { subject: '정보', fields: ['공학'], outputs: ['AI'], level: '기초' }).noCodeTip, false);
});
