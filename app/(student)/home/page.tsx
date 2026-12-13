'use client';

// S-03 홈 (내 프로젝트)
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { useStudent } from '@/components/StudentProvider';
import { btn, Card, input, Notice, Tag } from '@/components/ui';
import { hasBannedWord } from '@/lib/banned';
import { BADGES, calcProgress, nextStep } from '@/lib/progress';
import { exportBackup, importBackup, storageBlocked } from '@/lib/store/local';
import { STATUS_LABEL } from '@/lib/types';

const STEPS = [
  { label: '관심사', path: '/interests' },
  { label: '주제 추천', path: '/recommend' },
  { label: '① 탐구 질문', path: '/wizard/question' },
  { label: '② 데이터', path: '/wizard/data' },
  { label: '③ 분석 방법', path: '/wizard/method' },
  { label: '체크리스트', path: '/checklist' },
  { label: '계획서', path: '/plan' },
];

export default function HomePage() {
  const { data, replace, clear, update, mode } = useStudent();
  const [nick, setNick] = useState<string | null>(null);
  const openComments = data.teacherComments.filter((c) => !c.resolvedAt);
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const progress = calcProgress(data);
  const next = nextStep(data);
  const resume = data.lastPath && data.lastPath !== '/home' && STEPS.some((s) => s.path === data.lastPath) ? data.lastPath : next.path;
  const p = data.project;

  function download() {
    const blob = new Blob([exportBackup(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `주제설계소_${data.profile!.className}_${data.profile!.number}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const restored = importBackup(await f.text());
      if (!window.confirm('백업 파일 내용으로 바꿀까요? 지금 이 컴퓨터에 있는 기록은 지워져요.')) return;
      replace(restored);
      setMsg('백업 파일을 불러왔어요.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : '파일을 읽지 못했어요.');
    } finally {
      e.target.value = '';
    }
  }

  async function wipe() {
    if (!window.confirm('이 컴퓨터에서 내 기록을 모두 지울까요?\n지우기 전에 [백업 파일 저장]을 했는지 확인하세요.')) return;
    if (!window.confirm('정말 지울까요? 되돌릴 수 없어요.')) return;
    await clear();
    router.replace('/start');
  }

  function saveNick() {
    const v = (nick ?? '').trim();
    if (v.length < 2 || v.length > 10) return setMsg('닉네임은 2~10자로 적어 주세요.');
    if (hasBannedWord(v)) return setMsg('닉네임에 쓸 수 없는 말이 들어 있어요.');
    update((d) => ({ ...d, profile: { ...d.profile!, nickname: v } }));
    setNick(null);
    setMsg('닉네임을 바꿨어요.');
  }

  return (
    <div className="space-y-6">
      {openComments.length > 0 && (
        <Card className="border-2 border-orange-400 bg-orange-50">
          <h2 className="text-lg font-bold text-orange-900">📝 선생님의 보완요청이 있어요</h2>
          <ul className="mt-2 space-y-2">
            {openComments.map((c) => (
              <li key={c.id} className="rounded-xl bg-white p-3 whitespace-pre-wrap">
                {c.comment}
                <span className="mt-1 block text-xs text-slate-500">{new Date(c.createdAt).toLocaleString('ko-KR')}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-orange-900">계획을 고친 뒤 계획서 화면에서 [다시 제출]을 눌러 주세요.</p>
          <div className="mt-3">
            <Link href="/plan" className={btn.primary + ' bg-orange-600 hover:bg-orange-700'}>
              계획서로 가기 →
            </Link>
          </div>
        </Card>
      )}
      <Card className="border-brand-100 bg-gradient-to-br from-brand-600 to-brand-900 text-white">
        <p className="text-sm text-brand-100">
          {data.profile!.className} {data.profile!.number}번 · {data.profile!.nickname}
        </p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{p.title ? p.title : '아직 주제를 정하지 않았어요'}</h1>
        {p.question && <p className="mt-2 text-brand-100">“{p.question}”</p>}
        <div className="mt-5">
          <div className="flex items-center justify-between text-sm">
            <span>
              지금 할 일: <b>{next.label}</b>
            </span>
            <span className="font-bold">{progress}%</span>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-amber-300 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link href={resume} className="inline-flex min-h-12 items-center rounded-xl bg-white px-6 font-bold text-brand-700 hover:bg-brand-50">
            이어서 하기 →
          </Link>
          <Tag tone="amber">상태: {STATUS_LABEL[p.status]}</Tag>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">진행 단계</h2>
        <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {STEPS.map((s, i) => {
            const isNext = s.path === next.path;
            return (
              <li key={s.path}>
                <Link
                  href={s.path}
                  className={`block rounded-xl border px-3 py-2.5 text-sm font-semibold ${isNext ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                >
                  <span className="text-xs text-slate-400">{i + 1}</span> {s.label}
                </Link>
              </li>
            );
          })}
        </ol>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">내 배지</h2>
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {BADGES.map((b) => {
            const got = !!data.badges[b.code];
            return (
              <li
                key={b.code}
                title={b.condition}
                className={`rounded-xl border p-3 text-center ${got ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-slate-50 opacity-50 grayscale'}`}
              >
                <div className="text-3xl">{b.icon}</div>
                <div className="mt-1 text-sm font-bold">{b.name}</div>
                <div className="mt-0.5 text-xs text-slate-500">{b.stage > 1 && !got ? '제작 기간에 열려요' : b.condition}</div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">닉네임</h2>
        {nick === null ? (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="text-lg">{data.profile!.nickname}</span>
            <button type="button" className={btn.ghost} onClick={() => setNick(data.profile!.nickname)}>
              바꾸기
            </button>
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            <input className={input + ' max-w-60'} value={nick} maxLength={10} onChange={(e) => setNick(e.target.value)} aria-label="새 닉네임" />
            <button type="button" className={btn.primary} onClick={saveNick}>
              저장
            </button>
            <button type="button" className={btn.secondary} onClick={() => setNick(null)}>
              취소
            </button>
          </div>
        )}
        <p className="mt-1 text-sm text-red-700">닉네임에 실명을 쓰지 마세요. 수강반과 번호는 선생님만 바꿀 수 있어요.</p>
        {msg && mode === 'server' && (
          <div className="mt-3">
            <Notice>{msg}</Notice>
          </div>
        )}
      </Card>

      {mode === 'local' && (
      <Card>
        <h2 className="text-lg font-bold">💾 내 기록 보관 (로컬 모드)</h2>
        {storageBlocked() && (
          <div className="mt-2">
            <Notice tone="danger">
              이 브라우저는 기록 저장이 막혀 있어요(학교 PC 설정 등). 창을 닫으면 기록이 사라지니, 수업이 끝나기 전에 <b>[백업 파일 저장]</b>과 <b>계획서 PDF 저장</b>을 꼭 하세요.
            </Notice>
          </div>
        )}
        <p className="mt-2 text-sm text-slate-600">
          기록은 <b>이 컴퓨터의 이 브라우저에만</b> 있어요. 다음 시간에 다른 컴퓨터를 쓰면 <b>백업 파일</b>을 저장해 두었다가 불러오세요.
          공용 PC라면 수업이 끝날 때 기록을 지워 주세요.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className={btn.secondary} onClick={download}>
            ⬇️ 백업 파일 저장
          </button>
          <button type="button" className={btn.secondary} onClick={() => fileRef.current?.click()}>
            ⬆️ 백업 파일 불러오기
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
          <button type="button" className={btn.danger} onClick={wipe}>
            🧹 이 컴퓨터에서 내 기록 지우기
          </button>
        </div>
        {msg && (
          <div className="mt-3">
            <Notice>{msg}</Notice>
          </div>
        )}
      </Card>
      )}
    </div>
  );
}
