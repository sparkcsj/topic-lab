'use client';

// T-01 현황표
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { btn, Card, LinkButton, Notice } from '@/components/ui';
import { RESULT_LABEL } from '@/lib/checklist';
import { api, STATUS_STYLE } from '@/lib/teacherApi';
import { STATUS_LABEL, type ChecklistResult, type Status } from '@/lib/types';
import type { ClassRow } from '@/lib/server/repo/types';

type Row = {
  id: string;
  number: number;
  nickname: string;
  joined: boolean;
  title: string;
  status: Status;
  progress: number;
  checklistResult: ChecklistResult | null;
  checklistScore: number | null;
  checklistStale: boolean;
  updatedAt: string;
  needHelp: boolean;
};
type Sort = 'number' | 'progress' | 'recent';

export default function DashboardPage() {
  const router = useRouter();
  const [classes, setClasses] = useState<ClassRow[] | null>(null);
  const [classId, setClassId] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [status, setStatus] = useState<Status | ''>('');
  const [sort, setSort] = useState<Sort>('number');
  const [error, setError] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState<Date | null>(null);

  useEffect(() => {
    api<{ classes: ClassRow[] }>('/api/teacher/classes')
      .then(({ classes }) => {
        setClasses(classes);
        const saved = localStorage.getItem('jj-teacher-class');
        setClassId(classes.find((c) => c.id === saved)?.id ?? classes[0]?.id ?? '');
      })
      .catch((e) => setError(e.message));
  }, []);

  const load = useCallback(() => {
    if (!classId) return;
    api<{ rows: Row[] }>('/api/teacher/overview?classId=' + classId)
      .then(({ rows }) => {
        setRows(rows);
        setLoadedAt(new Date());
      })
      .catch((e) => setError(e.message));
  }, [classId]);

  useEffect(() => {
    if (!classId) return;
    localStorage.setItem('jj-teacher-class', classId);
    load();
  }, [classId, load]);

  const shown = useMemo(() => {
    const list = rows.filter((r) => !status || r.status === status);
    const cmp: Record<Sort, (a: Row, b: Row) => number> = {
      number: (a, b) => a.number - b.number,
      progress: (a, b) => b.progress - a.progress || a.number - b.number,
      recent: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
    };
    return [...list].sort(cmp[sort]);
  }, [rows, status, sort]);

  const submitted = rows.filter((r) => ['submitted', 'in_progress', 'completed'].includes(r.status)).length;

  if (error) return <Notice tone="danger">{error}</Notice>;
  if (!classes) return <p className="text-slate-500">불러오는 중…</p>;
  if (!classes.length)
    return (
      <Card>
        <h1 className="text-xl font-bold">먼저 수강반을 만들어 주세요</h1>
        <p className="mt-2 text-slate-600">수강반을 만들면 참여 코드가 생겨요. 학생들은 그 코드로 가입해요.</p>
        <div className="mt-4">
          <LinkButton href="/teacher/settings">수강반 만들기</LinkButton>
        </div>
      </Card>
    );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="cls" className="block text-sm font-semibold text-slate-500">
            수강반
          </label>
          <select id="cls" className="mt-1 min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-lg font-bold" value={classId} onChange={(e) => setClassId(e.target.value)}>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.subject})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="st" className="block text-sm font-semibold text-slate-500">
            상태
          </label>
          <select id="st" className="mt-1 min-h-11 rounded-xl border border-slate-300 bg-white px-3" value={status} onChange={(e) => setStatus(e.target.value as Status | '')}>
            <option value="">전체</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="so" className="block text-sm font-semibold text-slate-500">
            정렬
          </label>
          <select id="so" className="mt-1 min-h-11 rounded-xl border border-slate-300 bg-white px-3" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="number">번호순</option>
            <option value="progress">진행도순</option>
            <option value="recent">최근 활동순</option>
          </select>
        </div>
        <button type="button" className={btn.secondary} onClick={load}>
          ↻ 새로고침
        </button>
        <div className="ml-auto text-right">
          <p className="text-3xl font-bold">
            제출 {submitted}
            <span className="text-xl text-slate-400">/{rows.length}명</span>
          </p>
          {loadedAt && <p className="text-xs text-slate-400">{loadedAt.toLocaleTimeString('ko-KR')} 기준</p>}
        </div>
      </div>

      <Card className="overflow-x-auto p-0 sm:p-0">
        <table className="w-full min-w-[820px] text-left">
          <thead className="border-b border-slate-200 bg-slate-50 text-sm text-slate-500">
            <tr>
              <th className="px-4 py-3">번호</th>
              <th className="px-4 py-3">닉네임</th>
              <th className="px-4 py-3">주제</th>
              <th className="px-4 py-3">상태</th>
              <th className="px-4 py-3">진행도</th>
              <th className="px-4 py-3">체크리스트</th>
              <th className="px-4 py-3">최근 활동</th>
              <th className="px-4 py-3">🙋</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr
                key={r.id}
                tabIndex={0}
                onClick={() => router.push('/teacher/student/' + r.id)}
                onKeyDown={(e) => e.key === 'Enter' && router.push('/teacher/student/' + r.id)}
                className={`cursor-pointer border-b border-slate-100 hover:bg-brand-50 ${r.checklistResult === 'yellow' ? 'bg-amber-50/60' : ''}`}
              >
                <td className="px-4 py-3 font-bold">{r.number}</td>
                <td className="px-4 py-3">
                  {r.nickname}
                  {!r.joined && <span className="ml-1 text-xs text-red-600">(초기화됨)</span>}
                </td>
                <td className="max-w-72 truncate px-4 py-3">{r.title || <span className="text-slate-400">-</span>}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-md px-2 py-1 text-sm font-semibold ${STATUS_STYLE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full bg-brand-500" style={{ width: `${r.progress}%` }} />
                    </div>
                    <span className="text-sm">{r.progress}%</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm">
                  {r.checklistResult ? `${RESULT_LABEL[r.checklistResult]} ${r.checklistScore}` : '-'}
                  {r.checklistStale && <span className="ml-1 text-xs text-amber-700">(다시 점검)</span>}
                </td>
                <td className="px-4 py-3 text-sm text-slate-500">{new Date(r.updatedAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                <td className="px-4 py-3 text-xl">{r.needHelp ? '🙋' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="p-6 text-center text-slate-500">{rows.length ? '조건에 맞는 학생이 없어요.' : '아직 가입한 학생이 없어요. 참여 코드를 칠판에 적어 주세요.'}</p>}
      </Card>
      <p className="mt-3 text-sm text-slate-500">행을 누르면 학생 상세로 가요. 노란 줄은 체크리스트 🟡 주의 학생이에요.</p>
    </div>
  );
}
