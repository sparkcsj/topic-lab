// 설정값. 배포 환경변수(NEXT_PUBLIC_...)로 바꿀 수 있다.
// 예) .env.local 파일에 NEXT_PUBLIC_WEEKS=10

export const config = {
  // local = 로컬 모드(로그인·DB 없음, 1-A) / server = 정식 버전(학교 구글 로그인 + DB, 1-B)
  appMode: (process.env.NEXT_PUBLIC_APP_MODE === 'server' ? 'server' : 'local') as 'local' | 'server',
  // 제작 기간 주 수 (프롬프트의 {주수}, 주차별 계획 칸 수)
  weeks: Math.min(20, Math.max(1, Number(process.env.NEXT_PUBLIC_WEEKS ?? 8) || 8)),
  // 학생 계정으로 제미나이를 쓸 수 없으면 false → 복사 버튼 대신 "선생님께 질문하기"
  geminiEnabled: (process.env.NEXT_PUBLIC_GEMINI_ENABLED ?? 'true') !== 'false',
  // AI 연결 방식: copy(프롬프트 복사, 기본) / api(추후)
  aiMode: (process.env.NEXT_PUBLIC_AI_MODE ?? 'copy') as 'copy' | 'api',
  // 개인정보 안내에 들어갈 값
  schoolYear: process.env.NEXT_PUBLIC_SCHOOL_YEAR ?? String(new Date().getFullYear()),
  privacyContact: process.env.NEXT_PUBLIC_PRIVACY_CONTACT ?? '담당 선생님',
};
