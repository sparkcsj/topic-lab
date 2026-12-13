// PRD 8장 검증 체크리스트와 판정 규칙
import type { Answer, ChecklistResult } from './types';

export type Target = 'data' | 'method' | 'plan' | 'data-or-method';

export const CHECKLIST_ITEMS: { code: string; group: 'A' | 'B'; text: string; help: string; target: Target }[] = [
  { code: 'A1', group: 'A', text: '사용할 데이터의 출처(사이트 이름, 링크)를 정확히 적었다.', help: '마법사 ② 데이터 단계에서 사이트 이름과 링크를 적어 보세요.', target: 'data' },
  { code: 'A2', group: 'A', text: '그 데이터를 실제로 열어 보거나 내려받아 보았다.', help: '공공데이터포털이나 KOSIS에서 검색해 보고 파일을 한 번 열어 보세요.', target: 'data' },
  { code: 'A3', group: 'A', text: '탐구 질문에 답하는 데 필요한 항목(열)이 데이터에 들어 있다.', help: '파일을 열어 열 이름을 보고, 질문에 필요한 항목이 있는지 확인해 보세요.', target: 'data' },
  { code: 'A4', group: 'A', text: '데이터 양이 분석하기에 충분하다 (대략 수십 행 이상).', help: '기간이나 지역 범위를 넓히면 데이터가 늘어날 수 있어요.', target: 'data' },
  { code: 'A5', group: 'A', text: '데이터에 개인정보가 없거나, 있더라도 사용해도 되는 데이터다.', help: '이름·연락처가 들어 있는 데이터는 쓰지 말고, 공개 통계나 익명 설문으로 바꿔 보세요.', target: 'data' },
  { code: 'B1', group: 'B', text: '사용할 도구(엑셀, 파이썬 등)를 지금 다룰 수 있거나 수업 중 배울 수 있다.', help: '지금 쓸 수 있는 도구로 바꾸거나, 코딩 없는 도구(구글 시트, Orange)를 찾아보세요.', target: 'method' },
  { code: 'B2', group: 'B', text: '분석 방법이 내 역량 수준에 맞다.', help: '평균 비교, 그래프 그리기처럼 더 쉬운 방법부터 시작해 보세요.', target: 'method' },
  { code: 'B3', group: 'B', text: '결과물 형태(보고서, 시각화, 웹앱, AI 모델)를 기간 안에 만들 수 있다.', help: '결과물을 한 단계 쉬운 형태(예: 웹앱 → 시각화)로 바꿔 보세요.', target: 'method' },
  { code: 'B4', group: 'B', text: '주차별로 무엇을 할지 머릿속에 대략 계획이 있다 (계획서에 적을 수 있다).', help: '계획서 화면의 주차별 계획 칸에 미리 적어 보세요.', target: 'plan' },
  { code: 'B5', group: 'B', text: '막혔을 때 대신 쓸 수 있는 방법(다른 데이터, 더 쉬운 분석)이 있다.', help: '대신 쓸 데이터나 더 쉬운 분석 방법을 하나 적어 두세요.', target: 'data-or-method' },
];

export const ANSWER_POINTS: Record<Answer, number> = { yes: 2, unsure: 1, no: 0 };
export const ANSWER_LABEL: Record<Answer, string> = { yes: '예', unsure: '잘 모르겠음', no: '아니오' };

export const RESULT_LABEL: Record<ChecklistResult, string> = {
  green: '🟢 통과',
  yellow: '🟡 주의',
  red: '🔴 다시 설계',
};

export function isComplete(answers: Partial<Record<string, Answer>>) {
  return CHECKLIST_ITEMS.every((i) => answers[i.code]);
}

export function judge(answers: Partial<Record<string, Answer>>): { score: number; result: ChecklistResult } {
  const score = CHECKLIST_ITEMS.reduce((sum, i) => sum + (answers[i.code] ? ANSWER_POINTS[answers[i.code]!] : 0), 0);
  const keyYes = answers.A2 === 'yes' && answers.A3 === 'yes';
  let result: ChecklistResult;
  if (score <= 10) result = 'red';
  else if (score >= 16 && keyYes) result = 'green';
  else result = 'yellow';
  return { score, result };
}

export function noItems(answers: Partial<Record<string, Answer>>) {
  return CHECKLIST_ITEMS.filter((i) => answers[i.code] === 'no');
}
