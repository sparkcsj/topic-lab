'use client';

// T-02 학생 상세 + 보완요청 + 학생 관리
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { PlanSheet } from '@/components/PlanSheet';
import { btn, Card, input, Notice, Tag } from '@/components/ui';
import { FIELD_LABEL } from '@/lib/actions';
import { ANSWER_LABEL, CHECKLIST_ITEMS, RESULT_LABEL } from '@/lib/checklist';
import { api, STATUS_STYLE } from '@/lib/teacherApi';
import { LEVEL_LABEL, STATUS_LABEL, type Project, type StudentData } from '@/lib/types';
import type { ClassRow } from '@/lib/server/repo/types';

type Detail = { student: { id: string; number: number; nickname: string; classId: string; joined: boolean }; data: StudentData; classes: ClassRow[] };
const TABS = ['계획서', '관심사·마법사', '체크리스트', '수정 이력', '보완요청 기록', '진행 기록', '받은 피드백', '학생 관리'] as const;
type Tab = (typeof TABS)[number];

export default function StudentDetailPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">불러오는 중…</p>}>
      <StudentDetail />
    </Suspense>
  );
}

function StudentDetail() {
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<Detail | null>(null);
  const [tab, setTab] = useState<Tab>('계획서');
  const [comment, setComment] = useState('');
  const [msg, setMsg] = useState<{ tone: 'ok' | 'danger'; text: string } | null>(null);
  const [edit, setEdit] = useState({ classId: '', number: '', nickname: '' });

  const load = useCallback(async () => {
    const r = await api<Detail>('/api/teacher/student?id=' + encodeURIComponent(id));
    setD(r);
    setEdit({ classId: r.student.classId, number: String(r.student.number), nickname: r.student.nickname });
  }, [id]);
  useEffect(() => {
    // 처음 한 번 불러오기 (외부 데이터와 맞추는 용도)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load().catch((e) => setMsg({ tone: 'danger', text: e.message }));
  }, [load]);

  async function act(body: Record<string, unknown>, ok: string) {
    try {
      await api('/api/teacher/student', { id, ...body });
      setMsg({ tone: 'ok', text: ok });
      await load();
    } catch (e) {
      setMsg({ tone: 'danger', text: (e as Error).message });
    }
  }

  if (!d) return msg ? <Notice tone="danger">{msg.text}</Notice> : <p className="text-slate-500">불러오는 중…</p>;
  const p = d.data.project;
  const cls = d.classes.find((c) => c.id === d.student.classId);

  return (
    <div className="space-y-5">
      <Link href="/teacher" className="text-sm font-semibold text-brand-700">
        ← 현황표
      </Link>
      <Card>
        <div className="flex flex-wrap items-start gap-4">
          <div className="mr-auto">
            <p className="text-sm text-slate-500">
              {cls?.name} · {d.student.number}번 · {d.student.nickname}
              {!d.student.joined && <span className="ml-2 text-red-600">(가입 초기화됨)</span>}
            </p>
            <h1 className="mt-1 text-2xl font-bold">{p.title || '주제 미정'}</h1>
            {p.question && <p className="mt-1 text-slate-600">“{p.question}”</p>}
          </div>
          <div className="text-right">
            <span className={`rounded-md px-2 py-1 font-semibold ${STATUS_STYLE[p.status]}`}>{STATUS_LABEL[p.status]}</span>
            <p className="mt-2 text-sm text-slate-500">{p.checklistResult ? `${RESULT_LABEL[p.checklistResult]} (${p.checklistScore}/20)` : '체크리스트 전'}</p>
          </div>
        </div>
      </Card>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      <Card className="border-orange-200">
        <h2 className="font-bold">📝 보완요청</h2>
        <p className="mt-1 text-sm text-slate-500">필요할 때만 보내요. 제출한 학생에게 보내면 상태가 &lsquo;보완요청&rsquo;이 되고, 학생 홈에 알림이 떠요. 학생이 다시 제출하면 원래 상태로 돌아가요.</p>
        <textarea className={input + ' mt-3'} rows={3} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="예) 데이터 링크를 실제로 열어 보고, 필요한 열이 있는지 확인해서 다시 적어 주세요." />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={btn.primary + ' bg-orange-600 hover:bg-orange-700'} disabled={!comment.trim()} onClick={() => act({ action: 'comment', comment }, '보완요청을 보냈어요.').then(() => setComment(''))}>
            보완요청 보내기
          </button>
          <button
            type="button"
            className={btn.secondary}
            onClick={() => window.confirm('계획서를 다시 열까요? 상태가 "작성 중"이 되고, 학생이 주제부터 다시 정할 수 있어요.') && act({ action: 'reopen' }, '계획서를 다시 열었어요.')}
          >
            계획서 다시 열기 (주제 변경)
          </button>
        </div>
      </Card>

      <div className="flex flex-wrap gap-1 border-b border-slate-200" role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-t-lg px-4 py-2.5 text-sm font-semibold ${tab === t ? 'border-b-2 border-brand-600 text-brand-700' : 'text-slate-500 hover:text-slate-800'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === '계획서' && <PlanSheet data={d.data} />}
      {tab === '관심사·마법사' && <WizardView data={d.data} />}
      {tab === '체크리스트' && (
        <Card>
          <ol className="divide-y divide-slate-100">
            {CHECKLIST_ITEMS.map((i) => {
              const a = p.checklistAnswers[i.code];
              return (
                <li key={i.code} className="flex gap-3 py-2">
                  <span className="w-8 font-bold text-slate-400">{i.code}</span>
                  <span className="grow">{i.text}</span>
                  <span className={`shrink-0 font-semibold ${a === 'yes' ? 'text-emerald-700' : a === 'no' ? 'text-red-700' : 'text-amber-700'}`}>{a ? ANSWER_LABEL[a] : '-'}</span>
                </li>
              );
            })}
          </ol>
        </Card>
      )}
      {tab === '수정 이력' && (
        <Card>
          {d.data.revisions.length === 0 && <p className="text-slate-500">아직 이력이 없어요.</p>}
          <ol className="space-y-3">
            {[...d.data.revisions].reverse().map((r, i) => (
              <li key={i} className="rounded-xl bg-slate-50 p-3 text-sm">
                <p className="font-semibold">
                  {FIELD_LABEL[r.field as keyof Project] ?? r.field} <Tag>{r.reason === 'step' ? '[다음]' : r.reason === 'submit' ? '제출' : '재제출'}</Tag>
                  <span className="ml-2 font-normal text-slate-400">{new Date(r.createdAt).toLocaleString('ko-KR')}</span>
                </p>
                {r.oldValue && <p className="mt-1 whitespace-pre-wrap text-slate-400 line-through">{r.oldValue}</p>}
                <p className="mt-1 whitespace-pre-wrap">{r.newValue || '(비움)'}</p>
              </li>
            ))}
          </ol>
        </Card>
      )}
      {tab === '보완요청 기록' && (
        <Card>
          {d.data.teacherComments.length === 0 && <p className="text-slate-500">보낸 보완요청이 없어요.</p>}
          <ul className="space-y-2">
            {d.data.teacherComments.map((c) => (
              <li key={c.id} className="rounded-xl bg-slate-50 p-3">
                <p className="whitespace-pre-wrap">{c.comment}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {new Date(c.createdAt).toLocaleString('ko-KR')} · {c.resolvedAt ? `재제출함 (${new Date(c.resolvedAt).toLocaleString('ko-KR')})` : '학생 수정 대기'}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {(tab === '진행 기록' || tab === '받은 피드백') && (
        <Card>
          <p className="text-slate-500">2단계(제작 기간 전)에 추가돼요.</p>
        </Card>
      )}
      {tab === '학생 관리' && (
        <Card className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <label>
              <span className="mb-1 block text-sm font-semibold">수강반</span>
              <select className={input} value={edit.classId} onChange={(e) => setEdit({ ...edit, classId: e.target.value })}>
                {d.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="mb-1 block text-sm font-semibold">번호</span>
              <input className={input} inputMode="numeric" value={edit.number} onChange={(e) => setEdit({ ...edit, number: e.target.value.replace(/\D/g, '') })} maxLength={2} />
            </label>
            <label>
              <span className="mb-1 block text-sm font-semibold">닉네임</span>
              <input className={input} value={edit.nickname} maxLength={10} onChange={(e) => setEdit({ ...edit, nickname: e.target.value })} />
            </label>
          </div>
          <button type="button" className={btn.primary} onClick={() => act({ action: 'update', classId: edit.classId, number: Number(edit.number), nickname: edit.nickname }, '학생 정보를 바꿨어요.')}>
            저장
          </button>
          <p className="text-sm text-slate-500">번호를 잘못 골라 다른 학생 번호를 차지한 경우에는 여기서 번호를 바로잡아 주세요.</p>
          <div className="border-t border-slate-100 pt-5">
            <h3 className="font-bold text-red-700">가입 초기화</h3>
            <p className="mt-1 text-sm text-slate-600">
              학생의 구글 계정 연결만 끊어요. 기록은 그대로 남고, 학생이 같은 수강반·같은 번호로 다시 가입하면 기록을 이어받아요. (계정이 바뀐 학생용)
            </p>
            <button
              type="button"
              className={btn.danger + ' mt-3'}
              onClick={() =>
                window.confirm(`${d.student.number}번 학생의 가입을 초기화할까요?`) &&
                window.confirm('정말 초기화할까요? 그 학생은 로그인하면 다시 가입해야 해요.') &&
                act({ action: 'reset' }, '가입을 초기화했어요. 학생이 같은 번호로 다시 가입하면 돼요.')
              }
            >
              가입 초기화
            </button>
          </div>
        </Card>
      )}
    </div>
  );
}

function WizardView({ data }: { data: StudentData }) {
  const p = data.project;
  const i = data.interests;
  const rows: [string, string][] = [
    ['관심 계열', i.fields.join(', ')],
    ['희망 산출물', i.outputs.join(', ')],
    ['역량', i.level ? LEVEL_LABEL[i.level] : ''],
    ['주제명', p.title],
    ['① 탐구 질문', p.question],
    ['② 데이터 출처', p.dataSource],
    ['② 링크', p.dataUrl],
    ['② 주요 항목', p.dataColumns],
    ['③ 분석 방법', p.method],
    ['③ 사용 도구', p.tools],
    ['③ 결과물', p.outputDesc],
    ['제미나이 도움', p.aiUsedSteps.join(', ')],
  ];
  return (
    <Card>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[10em_1fr]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-semibold text-slate-500">{k}</dt>
            <dd className="whitespace-pre-wrap break-words">{v || <span className="text-slate-400">-</span>}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
