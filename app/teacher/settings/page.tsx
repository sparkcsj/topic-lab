'use client';

// T-09 설정: 수강반 관리(참여 코드), 학기 정보
import { useCallback, useEffect, useState } from 'react';
import { btn, Card, input, Notice, PageTitle } from '@/components/ui';
import { api } from '@/lib/teacherApi';
import { SUBJECTS, type Subject } from '@/lib/types';
import type { ClassRow, Term } from '@/lib/server/repo/types';

export default function SettingsPage() {
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [term, setTerm] = useState<Term | null>(null);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState<Subject>('데이터과학');
  const [termName, setTermName] = useState('');
  const [weeks, setWeeks] = useState('8');
  const [msg, setMsg] = useState<{ tone: 'ok' | 'danger'; text: string } | null>(null);
  const [big, setBig] = useState<ClassRow | null>(null);

  const load = useCallback(async () => {
    const r = await api<{ classes: ClassRow[]; term: Term }>('/api/teacher/classes');
    setClasses(r.classes);
    setTerm(r.term);
    setTermName(r.term.name);
    setWeeks(String(r.term.weeks));
  }, []);
  useEffect(() => {
    // 처음 한 번 불러오기 (외부 데이터와 맞추는 용도)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load().catch((e) => setMsg({ tone: 'danger', text: e.message }));
  }, [load]);

  async function run(body: Record<string, unknown>, ok: string) {
    try {
      await api('/api/teacher/classes', body);
      setMsg({ tone: 'ok', text: ok });
      await load();
    } catch (e) {
      setMsg({ tone: 'danger', text: (e as Error).message });
    }
  }

  return (
    <div className="space-y-6">
      <PageTitle sub="수강반마다 참여 코드가 있어요. 학생은 첫 로그인 때 이 코드와 번호로 가입해요.">수강반·설정</PageTitle>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      <Card>
        <h2 className="text-lg font-bold">수강반</h2>
        <ul className="mt-3 divide-y divide-slate-100">
          {classes.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="mr-auto">
                <p className="font-bold">{c.name}</p>
                <p className="text-sm text-slate-500">{c.subject}</p>
              </div>
              <button type="button" className="rounded-xl bg-slate-900 px-4 py-2 font-mono text-2xl font-bold tracking-[0.2em] text-white" onClick={() => setBig(c)} title="크게 보기">
                {c.joinCode}
              </button>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" className="size-5" checked={c.joinOpen} onChange={(e) => run({ action: 'toggle', id: c.id, open: e.target.checked }, e.target.checked ? '가입을 열었어요.' : '가입을 마감했어요.')} />
                가입 받기
              </label>
              <button
                type="button"
                className={btn.secondary}
                onClick={() => window.confirm('참여 코드를 새로 만들까요? 예전 코드로는 가입할 수 없게 돼요.') && run({ action: 'regen', id: c.id }, '참여 코드를 새로 만들었어요.')}
              >
                코드 재발급
              </button>
              <button
                type="button"
                className={btn.ghost}
                onClick={() => {
                  const v = window.prompt('새 수강반 이름', c.name);
                  if (v) run({ action: 'rename', id: c.id, name: v }, '이름을 바꿨어요.');
                }}
              >
                이름 바꾸기
              </button>
            </li>
          ))}
          {!classes.length && <li className="py-3 text-slate-500">아직 수강반이 없어요.</li>}
        </ul>
        <form
          className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) run({ action: 'create', name, subject }, '수강반을 만들었어요.').then(() => setName(''));
          }}
        >
          <label className="grow">
            <span className="mb-1 block text-sm font-semibold">새 수강반 이름</span>
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="예) 데이터과학 A반" maxLength={30} />
          </label>
          <label>
            <span className="mb-1 block text-sm font-semibold">과목</span>
            <select className={input} value={subject} onChange={(e) => setSubject(e.target.value as Subject)}>
              {SUBJECTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <button type="submit" className={btn.primary} disabled={!name.trim()}>
            + 수강반 만들기
          </button>
        </form>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">학기 정보</h2>
        <p className="mt-1 text-sm text-slate-500">제작 기간 주 수는 학생 계획서의 주차별 계획 칸 수와 제미나이 프롬프트의 기간에 쓰여요.</p>
        <form
          className="mt-3 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            run({ action: 'term', name: termName, weeks: Number(weeks) }, '학기 정보를 저장했어요.');
          }}
        >
          <label className="grow">
            <span className="mb-1 block text-sm font-semibold">학기 이름</span>
            <input className={input} value={termName} onChange={(e) => setTermName(e.target.value)} maxLength={30} />
          </label>
          <label>
            <span className="mb-1 block text-sm font-semibold">제작 기간(주)</span>
            <input className={input + ' w-28'} inputMode="numeric" value={weeks} onChange={(e) => setWeeks(e.target.value.replace(/\D/g, ''))} maxLength={2} />
          </label>
          <button type="submit" className={btn.primary} disabled={!term}>
            저장
          </button>
        </form>
      </Card>

      {big && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-white" onClick={() => setBig(null)} role="dialog" aria-label="참여 코드 크게 보기">
          <p className="text-4xl font-bold">{big.name}</p>
          <p className="mt-6 font-mono text-[18vw] leading-none font-bold tracking-[0.15em]">{big.joinCode}</p>
          <p className="mt-8 text-2xl text-slate-300">학교 계정으로 로그인 → 참여 코드 · 번호 · 닉네임 입력 (닉네임에 실명 금지)</p>
          <p className="mt-10 text-slate-500">화면을 누르면 닫혀요</p>
        </div>
      )}
    </div>
  );
}
