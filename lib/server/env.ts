import 'server-only';

// 서버 전용 설정값 (Vercel 환경변수 / .env.local). 브라우저로 절대 보내지 않는다.
const list = (v: string | undefined) =>
  (v ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

export const env = {
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '',
  allowedDomains: list(process.env.ALLOWED_DOMAINS),
  teacherEmails: list(process.env.TEACHER_EMAILS),
  idHashSecret: process.env.ID_HASH_SECRET ?? '',
  sessionSecret: process.env.SESSION_SECRET ?? '',
  supabaseUrl: process.env.SUPABASE_URL ?? '',
  supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  // 연습용: DB 대신 서버 메모리에 저장 + 가짜 로그인 버튼. 서버를 끄면 다 사라진다. Vercel에서는 켜지지 않는다.
  demo: process.env.DEMO_MODE === 'true' && !process.env.VERCEL,
};

export function missingEnv(): string[] {
  const miss: string[] = [];
  if (!env.sessionSecret || env.sessionSecret.length < 32) miss.push('SESSION_SECRET (32자 이상)');
  if (env.demo) return miss;
  if (!env.googleClientId) miss.push('GOOGLE_CLIENT_ID');
  if (!env.allowedDomains.length) miss.push('ALLOWED_DOMAINS');
  if (!env.teacherEmails.length) miss.push('TEACHER_EMAILS');
  if (!env.idHashSecret || env.idHashSecret.length < 32) miss.push('ID_HASH_SECRET (32자 이상)');
  if (!env.supabaseUrl) miss.push('SUPABASE_URL');
  if (!env.supabaseKey) miss.push('SUPABASE_SERVICE_ROLE_KEY');
  return miss;
}
