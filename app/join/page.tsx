'use client';

// S-02 첫 가입 (정식 버전): 개인정보 안내 + 참여 코드 + 번호 + 닉네임
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { btn, Card, Field, input, Notice } from '@/components/ui';
import { config } from '@/lib/config';

export default function JoinPage() {
  const router = useRouter();
  const [agree, setAgree] = useState(false);
  const [code, setCode] = useState('');
  const [cls, setCls] = useState<{ className: string; subject: string } | null>(null);
  const [number, setNumber] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function checkCode(v: string) {
    setCode(v);
    setCls(null);
    setError(null);
    if (v.length !== 6) return;
    const res = await fetch('/api/join?code=' + encodeURIComponent(v));
    const body = await res.json();
    if (res.status === 401) return router.replace('/login');
    if (!res.ok) return setError(body.error);
    setCls(body);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!agree) return setError('개인정보 안내를 읽고 [확인했습니다]에 체크해 주세요.');
    if (!cls) return setError('참여 코드를 확인해 주세요.');
    setBusy(true);
    const res = await fetch('/api/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, number: Number(number), nickname: nickname.trim(), agree }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.status === 401) return router.replace('/login');
    if (!res.ok) return setError(body.error ?? '가입하지 못했어요.');
    router.replace(body.next);
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <h1 className="text-3xl font-bold tracking-tight">처음 오셨네요 👋</h1>
      <p className="mt-2 text-slate-600">한 번만 가입하면 다음부터는 로그인만 하면 돼요.</p>
      <form onSubmit={submit} className="mt-6 space-y-6">
        <Card>
          <h2 className="text-lg font-bold">주제 설계소 개인정보 안내</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
            <li>수집 목적: 프로젝트 주제 설계와 진행 기록, 교사의 지도와 학교생활기록부 작성 참고</li>
            <li>
              저장 항목: 수강반, 수강반 번호, 닉네임, 프로젝트 활동 내용 (이름·이메일·학번은 저장하지 않습니다. 구글 로그인은 학교 계정인지 확인하는 데만 씁니다.)
            </li>
            <li>보관 기간: {config.schoolYear}학년도 종료 후 일괄 삭제</li>
            <li>처리 위탁: Supabase(데이터 저장, 서울 지역), Vercel(웹 서비스 운영)</li>
            <li>동의하지 않아도 불이익은 없으며, 종이 계획서로 같은 활동을 할 수 있습니다.</li>
            <li>문의: {config.privacyContact}</li>
            <li className="font-semibold text-red-700">입력 칸에 이름·연락처 등 개인정보를 쓰지 마세요.</li>
          </ul>
          <label className="mt-4 flex cursor-pointer items-center gap-2 font-semibold">
            <input type="checkbox" className="size-5 accent-brand-600" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            확인했습니다
          </label>
        </Card>

        <Card className="space-y-5">
          <div>
            <Field label="수강반 참여 코드 (6자리)" hint="선생님이 칠판에 적어 준 코드">
              <input
                className={input + ' max-w-48 font-mono text-xl tracking-widest uppercase'}
                value={code}
                maxLength={6}
                autoComplete="off"
                onChange={(e) => checkCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              />
            </Field>
            {cls && (
              <p className="mt-2 font-semibold text-emerald-700">
                ✓ {cls.className} ({cls.subject}) — 맞나요?
              </p>
            )}
          </div>
          <Field label="번호" hint="선생님이 알려 준 수강반 번호">
            <input className={input + ' max-w-32'} inputMode="numeric" value={number} onChange={(e) => setNumber(e.target.value.replace(/\D/g, ''))} maxLength={2} />
          </Field>
          <Field label="닉네임 (2~10자)" hint={<span className="font-semibold text-red-700">닉네임에 실명을 쓰지 마세요.</span>}>
            <input className={input} value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={10} />
          </Field>
          <p className="text-sm text-slate-500">가입한 뒤에는 수강반과 번호를 바꿀 수 없어요(선생님만 바꿀 수 있어요). 닉네임은 나중에 바꿀 수 있어요.</p>
        </Card>
        {error && <Notice tone="danger">{error}</Notice>}
        <button type="submit" disabled={busy} className={btn.primary + ' w-full py-3.5 text-lg'}>
          가입하기
        </button>
      </form>
    </main>
  );
}
