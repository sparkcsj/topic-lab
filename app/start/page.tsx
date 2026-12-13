'use client';

// S-02 첫 가입 (로컬 모드판): 개인정보 안내 + 수강반·번호·닉네임
// 1-B 정식 버전에서는 학교 구글 로그인 + 참여 코드로 바뀐다.
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { StudentProvider, useStudent } from '@/components/StudentProvider';
import { btn, Card, Field, input, Notice } from '@/components/ui';
import { hasBannedWord } from '@/lib/banned';
import { config } from '@/lib/config';
import { SUBJECTS, type Subject } from '@/lib/types';

export default function StartPage() {
  const router = useRouter();
  useEffect(() => {
    if (config.appMode === 'server') router.replace('/login');
  }, [router]);
  if (config.appMode === 'server') return null;
  return (
    <StudentProvider>
      <StartForm />
    </StudentProvider>
  );
}

function StartForm() {
  const { data, update } = useStudent();
  const router = useRouter();
  const [agree, setAgree] = useState(false);
  const [subject, setSubject] = useState<Subject | ''>('');
  const [className, setClassName] = useState('');
  const [number, setNumber] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (data.profile) router.replace('/home');
  }, [data.profile, router]);

  const n = Number(number);
  const nick = nickname.trim();
  const missing = [
    !agree && '개인정보 안내 [확인했습니다] 체크',
    !subject && '과목 선택',
    !className.trim() && '수강반 이름',
    !(Number.isInteger(n) && n >= 1 && n <= 40) && '번호(1~40)',
    !(nick.length >= 2 && nick.length <= 10) && '닉네임(2~10자)',
  ].filter(Boolean) as string[];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (missing.length || !subject) return setError('아직 필요한 것: ' + missing.join(', '));
    if (hasBannedWord(nick)) return setError('닉네임에 쓸 수 없는 말이 들어 있어요. 다른 닉네임을 정해 주세요.');
    update((d) => ({
      ...d,
      profile: { subject, className: className.trim(), number: n, nickname: nick, consentedAt: new Date().toISOString() },
    }));
    router.push('/home');
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <div className="mb-6 text-center">
        <p className="text-5xl">📐</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">주제 설계소</h1>
        <p className="mt-2 text-slate-600">내 관심사에 맞고, 학기 안에 끝낼 수 있는 데이터 프로젝트를 설계해요.</p>
      </div>

      <Notice tone="warn">
        <p className="font-semibold">지금은 로컬 모드예요.</p>
        <p className="mt-1 text-sm">
          로그인 없이 쓰고, 입력한 내용은 <b>이 컴퓨터의 이 브라우저에만</b> 저장돼요. 서버로는 아무것도 보내지 않아요. 계획서는 PDF로 저장해 구글 클래스룸에 내요.
        </p>
      </Notice>

      <form onSubmit={submit} className="mt-6 space-y-6">
        <Card>
          <h2 className="text-lg font-bold">개인정보 안내</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
            <li>수집 목적: 프로젝트 주제 설계와 진행 기록, 교사의 지도와 학교생활기록부 작성 참고</li>
            <li>저장 항목: 수강반, 수강반 번호, 닉네임, 프로젝트 활동 내용 (이름·이메일·학번은 저장하지 않습니다)</li>
            <li>저장 위치: 로컬 모드에서는 이 브라우저에만 저장되고 서버로 보내지 않습니다.</li>
            <li>보관 기간: {config.schoolYear}학년도 종료 후 삭제</li>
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
            <span className="mb-1.5 block font-semibold">과목</span>
            <div className="flex flex-wrap gap-2">
              {SUBJECTS.map((s) => (
                <button
                  type="button"
                  key={s}
                  aria-pressed={subject === s}
                  onClick={() => setSubject(s)}
                  className={`min-h-11 rounded-xl border px-5 font-semibold ${subject === s ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white'}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <Field label="수강반" hint="선생님이 칠판에 적어 주신 이름 그대로 (예: 데이터과학 A반)">
            <input className={input} value={className} onChange={(e) => setClassName(e.target.value)} maxLength={20} />
          </Field>
          <Field label="번호" hint="선생님이 알려 준 수강반 번호">
            <input className={input + ' max-w-32'} inputMode="numeric" value={number} onChange={(e) => setNumber(e.target.value.replace(/\D/g, ''))} maxLength={2} />
          </Field>
          <Field label="닉네임 (2~10자)" hint={<span className="font-semibold text-red-700">닉네임에 실명을 쓰지 마세요.</span>}>
            <input className={input} value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={10} />
          </Field>
        </Card>

        {error && (
          <div role="alert">
            <Notice tone="danger">{error}</Notice>
          </div>
        )}

        <button type="submit" className={btn.primary + ' w-full py-3.5 text-lg'}>
          시작하기
        </button>
      </form>
    </main>
  );
}
