// PRD 6.3 제미나이 프롬프트 템플릿
// ⚠️ 수강반·번호·닉네임은 절대 넣지 않는다. 이 함수들은 프로젝트 내용과 과목만 받는다.
import { LEVEL_LABEL, type AiStep, type Interests, type Project, type Subject } from '../types';

export type PromptInput = {
  subject: Subject;
  interests: Interests;
  project: Pick<Project, 'title' | 'question' | 'dataSource' | 'dataColumns' | 'method'>;
  weeks: number;
};

const or = (v: string, fallback = '(아직 안 정함)') => (v && v.trim() ? v.trim() : fallback);

export function buildPrompt(step: AiStep, x: PromptInput): string {
  const fields = or(x.interests.fields.join(', '));
  const outputs = or(x.interests.outputs.join(', '));
  const level = x.interests.level ? LEVEL_LABEL[x.interests.level] : '(아직 안 정함)';
  const p = x.project;
  switch (step) {
    case 'question':
      return `나는 고등학교 ${x.subject} 수업에서 개인 데이터 프로젝트를 준비하는 학생이야.
관심 계열: ${fields}, 만들고 싶은 결과물: ${outputs}, 내 수준: ${level}
현재 주제: ${or(p.title)}
내가 쓴 탐구 질문: "${or(p.question)}"

1. 이 질문이 데이터로 답할 수 있는 질문인지 평가해 줘.
2. 더 구체적이고 측정 가능하게 바꾼 질문을 3개 제안해 줘.
3. 각 질문에 필요한 데이터 항목을 알려 줘.
답을 바로 정해 주지 말고, 내가 고를 수 있게 선택지로 보여 줘.`;
    case 'data':
      return `나는 고등학생이고 "${or(p.question)}"을 데이터로 탐구하려고 해.
내가 생각한 데이터: ${or(p.dataSource)} / 주요 항목: ${or(p.dataColumns)}

1. 이 질문에 쓸 수 있는 한국 공공데이터(공공데이터포털, KOSIS, 기상자료개방포털 등)나 공개 데이터셋을 추천해 줘.
2. 각 데이터의 장단점과 내려받는 방법을 알려 줘.
3. 데이터가 없을 때 직접 수집(익명 설문, 관찰 등)하는 방법도 알려 줘.
실제로 존재하는지 확실하지 않은 데이터는 "확인 필요"라고 표시해 줘.`;
    case 'method':
      return `탐구 질문: "${or(p.question)}"
사용할 데이터: ${or(p.dataSource)}
만들고 싶은 결과물: ${outputs}, 내 수준: ${level}, 기간: 약 ${x.weeks}주

1. 내 수준에서 할 수 있는 분석 방법을 단계별로 알려 줘.
2. 사용할 도구(엑셀, 구글 시트, 파이썬 라이브러리, 코딩 없는 AI 도구 등)를 추천해 줘.
3. 주차별 일정표를 만들어 줘.
너무 어려운 방법은 빼고, 학기 안에 끝낼 수 있게 해 줘.`;
    case 'checklist':
      return `내 프로젝트 계획을 점검해 줘.
탐구 질문: "${or(p.question)}" / 데이터: ${or(p.dataSource)} / 분석: ${or(p.method)} / 결과물: ${outputs} / 수준: ${level}
1. 데이터를 실제로 구할 수 있을지
2. 한 학기 안에 내 수준으로 끝낼 수 있을지
각각 위험 요소와 해결 방법을 알려 줘.`;
  }
}
