// PRD 5장 주제 추천 규칙 (AI 없음, 규칙 기반)
import { LEVELS, type Field, type Level, type Output, type Subject, type Topic } from './types';

export type RecInput = {
  subject: Subject; // 수강반 과목
  fields: Field[];
  outputs: Output[];
  level: Level;
};

export type ScoredTopic = {
  topic: Topic;
  score: number;
  outsideInterest: boolean; // "관심 계열 밖이지만 해 볼 만한 주제" 라벨
};

export type RecResult = {
  list: ScoredTopic[]; // 보여 줄 순서대로 전부 (5개씩 끊어서 보여 줌)
  fewResults: boolean; // 3개 미만 → [내 주제 직접 입력]을 크게
  noCodeTip: boolean; // 엑셀 + 웹앱/AI 안내
};

export const PAGE_SIZE = 5;
const levelIndex = (l: Level) => LEVELS.indexOf(l);

// 5.1 후보: 과목이 같거나 공통, 역량이 같거나 낮음
export function candidates(topics: Topic[], subject: Subject, level: Level): Topic[] {
  return topics.filter(
    (t) => !t.isHidden && (t.subject === subject || t.subject === '공통') && levelIndex(t.level) <= levelIndex(level),
  );
}

// 5.2 점수
export function scoreTopic(t: Topic, input: RecInput, popularity: Record<string, number> = {}): number {
  let s = 0;
  if (t.fields.some((f) => input.fields.includes(f))) s += 3;
  if (t.outputs.some((o) => input.outputs.includes(o))) s += 2;
  const gap = levelIndex(input.level) - levelIndex(t.level);
  if (gap === 0) s += 2;
  else if (gap === 1) s += 1;
  if ((popularity[t.id] ?? 0) >= 3) s -= 1; // 같은 수강반에서 3명 이상 (로컬 모드에서는 빈 값)
  return s;
}

// 시드가 있는 난수: 같은 학생에게는 동점 순서가 매번 같게
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sortByScore(items: ScoredTopic[], rand: () => number): ScoredTopic[] {
  return items
    .map((it) => ({ it, r: rand() }))
    .sort((a, b) => b.it.score - a.it.score || a.r - b.r)
    .map((x) => x.it);
}

// 5.3 결과
export function recommend(
  topics: Topic[],
  input: RecInput,
  opts: { seed?: number; popularity?: Record<string, number> } = {},
): RecResult {
  const rand = seededRandom(opts.seed ?? 1);
  const scored = candidates(topics, input.subject, input.level).map((topic) => ({
    topic,
    score: scoreTopic(topic, input, opts.popularity),
    outsideInterest: false,
  }));
  const main = sortByScore(
    scored.filter((s) => s.score >= 3),
    rand,
  );
  let list = main;
  if (main.length < 3) {
    const extra = sortByScore(
      scored.filter((s) => s.score < 3 && s.score >= 0),
      rand,
    ).map((s) => ({ ...s, outsideInterest: true }));
    list = [...main, ...extra];
  }
  return {
    list,
    fewResults: list.length < 3,
    noCodeTip: input.level === '엑셀' && input.outputs.some((o) => o === '웹앱' || o === 'AI'),
  };
}

export function page(list: ScoredTopic[], pageIndex: number) {
  const start = pageIndex * PAGE_SIZE;
  return { items: list.slice(start, start + PAGE_SIZE), hasMore: list.length > start + PAGE_SIZE };
}
