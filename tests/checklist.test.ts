import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge } from '../lib/checklist';
import type { Answer } from '../lib/types';

const all = (a: Answer) => Object.fromEntries(['A1', 'A2', 'A3', 'A4', 'A5', 'B1', 'B2', 'B3', 'B4', 'B5'].map((c) => [c, a]));

test('모두 예 → 20점 통과', () => assert.deepEqual(judge(all('yes')), { score: 20, result: 'green' }));
test('모두 잘 모르겠음 → 10점 다시 설계', () => assert.deepEqual(judge(all('unsure')), { score: 10, result: 'red' }));
test('16점 이상이지만 A2가 예가 아님 → 주의', () => assert.equal(judge({ ...all('yes'), A2: 'unsure' }).result, 'yellow'));
test('11~15점 → 주의', () => assert.equal(judge({ ...all('yes'), A1: 'no', B1: 'no', B2: 'no' }).result, 'yellow'));
test('11점 → 주의, 10점 → 다시 설계', () => {
  const eleven = { ...all('unsure'), A1: 'yes' as Answer };
  assert.deepEqual(judge(eleven), { score: 11, result: 'yellow' });
});
