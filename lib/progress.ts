// PRD 11.2 진행도, 11.3 배지
import type { BadgeCode, StudentData } from './types';

export const BADGES: { code: BadgeCode; name: string; icon: string; condition: string; stage: 1 | 2 | 3 }[] = [
  { code: 'explorer', icon: '🧭', name: '탐색가', condition: '관심사 입력 + 주제 선택', stage: 1 },
  { code: 'validator', icon: '✅', name: '검증관', condition: '체크리스트 🟢 또는 🟡', stage: 1 },
  { code: 'designer', icon: '📐', name: '설계자', condition: '계획서 제출', stage: 1 },
  { code: 'helper', icon: '🤝', name: '피드백 도우미', condition: '친구 피드백 3개 작성', stage: 2 },
  { code: 'sharer', icon: '🌟', name: '공유왕', condition: '갤러리 공개 + 받은 좋아요 5개', stage: 2 },
  { code: 'recorder', icon: '📓', name: '꾸준한 기록가', condition: '진행 기록 5회', stage: 2 },
  { code: 'finisher', icon: '🏆', name: '완성', condition: '최종 제출', stage: 3 },
];

export function hasTopic(d: StudentData) {
  return d.project.title.trim() !== '';
}

export function checklistPassed(d: StudentData) {
  return d.project.checklistResult === 'green' || d.project.checklistResult === 'yellow';
}

export function calcProgress(d: StudentData): number {
  const p = d.project;
  if (p.status === 'completed') return 100;
  let v = 0;
  if (d.interests.level && hasTopic(d)) v = 15;
  if (v === 15 && p.wizardDone.includes('question')) v = 25;
  if (v === 25 && p.wizardDone.includes('data')) v = 35;
  if (v === 35 && p.wizardDone.includes('method')) v = 45;
  if (v === 45 && checklistPassed(d)) v = 55;
  if (p.submittedAt) v = Math.max(v, 65);
  return v; // 진행 기록(+5)은 2단계에서 추가
}

// 지금 조건을 만족하는 배지 (한 번 받은 배지는 사라지지 않음)
export function earnedNow(d: StudentData): BadgeCode[] {
  const out: BadgeCode[] = [];
  if (d.interests.level && hasTopic(d)) out.push('explorer');
  if (checklistPassed(d)) out.push('validator');
  if (d.project.submittedAt) out.push('designer');
  return out;
}

// 다음에 할 단계 (홈의 현재 단계 표시와 [이어서 하기] 기본값)
export function nextStep(d: StudentData): { label: string; path: string } {
  const p = d.project;
  if (!d.interests.level) return { label: '관심사 입력', path: '/interests' };
  if (!hasTopic(d)) return { label: '주제 추천', path: '/recommend' };
  if (!p.wizardDone.includes('question')) return { label: '마법사 ① 탐구 질문', path: '/wizard/question' };
  if (!p.wizardDone.includes('data')) return { label: '마법사 ② 데이터', path: '/wizard/data' };
  if (!p.wizardDone.includes('method')) return { label: '마법사 ③ 분석 방법', path: '/wizard/method' };
  if (!checklistPassed(d)) return { label: '검증 체크리스트', path: '/checklist' };
  if (!p.submittedAt) return { label: '계획서 작성·제출', path: '/plan' };
  return { label: '계획서 제출 완료', path: '/plan' };
}
