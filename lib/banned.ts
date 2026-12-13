// 닉네임·피드백 금칙어 (2단계 T-08에서 교사가 편집). 지금은 기본 목록만.
const BANNED = ['시발', '씨발', 'ㅅㅂ', '병신', 'ㅂㅅ', '개새', '좆', '존나', '미친', '닥쳐', '꺼져', 'fuck', 'shit', '선생님', '관리자'];

export function hasBannedWord(text: string): boolean {
  const t = text.replace(/\s/g, '').toLowerCase();
  return BANNED.some((w) => t.includes(w));
}
