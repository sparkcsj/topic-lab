'use client';

// S-01 로그인: 학교 구글 계정 (Google Identity Services 버튼)
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { btn, Card, Notice } from '@/components/ui';

type GoogleId = {
  initialize(o: Record<string, unknown>): void;
  renderButton(el: HTMLElement, o: Record<string, unknown>): void;
  disableAutoSelect(): void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

export default function LoginPage() {
  const router = useRouter();
  const btnRef = useRef<HTMLDivElement>(null);
  const [info, setInfo] = useState<{ demo: boolean; clientId: string; hd: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [demoName, setDemoName] = useState('student1');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    // 처음 한 번 불러오기 (외부 데이터와 맞추는 용도)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (q.get('bye')) setNotice('로그아웃했어요. 공용 PC라면 크롬 오른쪽 위 프로필에서 구글 계정도 로그아웃하세요.');
    if (q.get('expired')) setNotice('로그인 시간(3시간)이 지났어요. 다시 로그인해 주세요.');
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then(setInfo)
      .catch(() => setError('서버에 연결하지 못했어요.'));
  }, []);

  async function finish(res: Response) {
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(body.error ?? '로그인하지 못했어요.');
    router.replace(body.next);
  }

  useEffect(() => {
    if (!info?.clientId || !btnRef.current) return;
    const render = () => {
      const g = window.google?.accounts.id;
      if (!g || !btnRef.current) return;
      g.initialize({
        client_id: info.clientId,
        auto_select: false, // 공용 PC: 자동 로그인 끔
        cancel_on_tap_outside: true,
        hd: info.hd || undefined, // 학교 도메인 계정이 먼저 보이게
        ux_mode: 'popup',
        callback: async (r: { credential: string }) => {
          setBusy(true);
          setError(null);
          finish(await fetch('/api/auth/google', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential: r.credential }) }));
        },
      });
      g.disableAutoSelect();
      g.renderButton(btnRef.current, { theme: 'filled_blue', size: 'large', shape: 'pill', text: 'signin_with', locale: 'ko', width: 300 });
    };
    if (window.google) return render();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = render;
    s.onerror = () => setError('구글 로그인 버튼을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.');
    document.head.appendChild(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [info]);

  async function demoLogin(as: string) {
    setBusy(true);
    setError(null);
    finish(await fetch('/api/auth/demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ as }) }));
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 py-10">
      <div className="mb-6 text-center">
        <p className="text-5xl">📐</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">주제 설계소</h1>
        <p className="mt-2 text-slate-600">학교 구글 계정으로 로그인하세요.</p>
      </div>
      <Card className="text-center">
        {notice && (
          <div className="mb-4 text-left">
            <Notice tone="ok">{notice}</Notice>
          </div>
        )}
        <div className="flex min-h-12 justify-center" ref={btnRef} />
        {info && !info.clientId && !info.demo && <Notice tone="danger">서버에 GOOGLE_CLIENT_ID 설정이 없습니다. (선생님께 알려 주세요)</Notice>}
        {busy && <p className="mt-3 text-slate-500">확인 중…</p>}
        {error && (
          <div className="mt-4 text-left">
            <Notice tone="danger">{error}</Notice>
          </div>
        )}
        <p className="mt-6 text-sm text-slate-500">공용 PC에서는 수업 후 앱 로그아웃과 크롬 구글 계정 로그아웃을 모두 하세요.</p>
      </Card>

      {info?.demo && (
        <Card className="mt-6 border-2 border-dashed border-violet-300">
          <p className="font-bold text-violet-900">🧪 연습 모드 (DEMO_MODE)</p>
          <p className="mt-1 text-sm text-slate-600">구글 로그인 없이 화면을 시험해 봅니다. 기록은 서버를 끄면 사라져요. 참여 코드 TEST01.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btn.secondary} onClick={() => demoLogin('teacher')}>
              교사로 들어가기
            </button>
            <input className="min-h-11 w-36 rounded-xl border border-slate-300 px-3" value={demoName} onChange={(e) => setDemoName(e.target.value)} aria-label="연습 학생 계정" />
            <button type="button" className={btn.secondary} onClick={() => demoLogin(demoName)}>
              학생으로 들어가기
            </button>
          </div>
        </Card>
      )}
    </main>
  );
}
