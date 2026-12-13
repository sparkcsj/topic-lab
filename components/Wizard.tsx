'use client';

// S-07 단계별 구체화 마법사
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStudent } from './StudentProvider';
import { GeminiBox } from './GeminiBox';
import { btn, Card, Field, input, LinkButton, Notice, PageTitle, PrivacyNote } from './ui';
import { editProject, finishWizardStep } from '@/lib/actions';
import { DATA_SOURCES, METHOD_EXAMPLES } from '@/lib/dataSources';
import { LEVEL_LABEL, type Project, type WizardStep } from '@/lib/types';

const META: Record<WizardStep, { n: string; title: string; path: string }> = {
  question: { n: '①', title: '탐구 질문', path: '/wizard/question' },
  data: { n: '②', title: '데이터', path: '/wizard/data' },
  method: { n: '③', title: '분석 방법', path: '/wizard/method' },
};
const ORDER: WizardStep[] = ['question', 'data', 'method'];

export function Wizard({ step }: { step: WizardStep }) {
  const { data, update } = useStudent();
  const router = useRouter();
  const p = data.project;
  const idx = ORDER.indexOf(step);
  const prev = ORDER[idx - 1];
  const next = ORDER[idx + 1];

  if (!p.title) {
    return (
      <div>
        <PageTitle>구체화 마법사</PageTitle>
        <Notice>먼저 주제를 골라 주세요.</Notice>
        <div className="mt-4">
          <LinkButton href="/recommend">주제 추천 보러 가기</LinkButton>
        </div>
      </div>
    );
  }

  const set = (patch: Partial<Project>) => update((d) => editProject(d, patch));
  const textField = (key: keyof Project, label: string, opts: { hint?: React.ReactNode; placeholder?: string; rows?: number; max?: number } = {}) => (
    <div>
      <Field label={label} hint={opts.hint}>
        {opts.rows ? (
          <textarea
            className={input}
            rows={opts.rows}
            maxLength={opts.max ?? 500}
            placeholder={opts.placeholder}
            value={p[key] as string}
            onChange={(e) => set({ [key]: e.target.value })}
          />
        ) : (
          <input className={input} maxLength={opts.max ?? 200} placeholder={opts.placeholder} value={p[key] as string} onChange={(e) => set({ [key]: e.target.value })} />
        )}
      </Field>
      <PrivacyNote />
    </div>
  );

  function goNext() {
    update((d) => finishWizardStep(d, step));
    router.push(next ? META[next].path : '/checklist');
  }

  const canNext =
    step === 'question' ? p.title.trim() && p.question.trim() : step === 'data' ? p.dataSource.trim() : p.method.trim() && p.tools.trim();

  return (
    <div>
      <nav className="mb-5 flex flex-wrap gap-2" aria-label="마법사 단계">
        {ORDER.map((s) => (
          <Link
            key={s}
            href={META[s].path}
            aria-current={s === step ? 'step' : undefined}
            className={`rounded-full px-4 py-2 text-sm font-bold ${
              s === step ? 'bg-brand-600 text-white' : p.wizardDone.includes(s) ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
            }`}
          >
            {META[s].n} {META[s].title} {p.wizardDone.includes(s) && s !== step ? '✓' : ''}
          </Link>
        ))}
      </nav>
      <PageTitle sub={<>주제: <b>{p.title}</b></>}>
        {META[step].n} {META[step].title}
      </PageTitle>
      {p.checklistStale && (
        <div className="mb-4">
          <Notice tone="warn">계획이 바뀌었어요. 마법사를 마치면 체크리스트를 다시 점검하세요.</Notice>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="space-y-5">
          {step === 'question' && (
            <>
              {textField('title', '주제명', { max: 60 })}
              {textField('question', '탐구 질문 (한 문장)', {
                rows: 3,
                max: 200,
                hint: '무엇이 궁금한가요? 숫자로 재거나 비교할 수 있는 질문으로 써 보세요.',
                placeholder: p.questionHint ? `예) ${p.questionHint}` : '예) 비가 오는 날 따릉이 대여량은 맑은 날보다 얼마나 적을까?',
              })}
            </>
          )}
          {step === 'data' && (
            <>
              {textField('dataSource', '데이터 출처 이름', { placeholder: '예) 기상자료개방포털 종관기상관측 자료', max: 200 })}
              {textField('dataUrl', '링크', { placeholder: 'https://', max: 300 })}
              {textField('dataColumns', '주요 항목(열)', { rows: 2, placeholder: '예) 날짜, 지역, 평균기온, 강수량', max: 300 })}
            </>
          )}
          {step === 'method' && (
            <>
              {textField('method', '분석 방법', { rows: 3, placeholder: '예) 연도별 열대야 일수를 세어 꺾은선 그래프로 변화 보기', max: 400 })}
              {textField('tools', '사용 도구', { placeholder: '예) 구글 시트, 구글 코랩(pandas)', max: 200 })}
              {textField('outputDesc', '결과물 형태', {
                rows: 2,
                placeholder: `예) ${data.interests.outputs.join('·') || '시각화'}: 30년 변화 그래프와 한 쪽 보고서`,
                max: 300,
              })}
            </>
          )}

          <GeminiBox step={step} />

          <div className="flex flex-wrap justify-between gap-3 border-t border-slate-100 pt-5">
            {prev ? (
              <LinkButton href={META[prev].path} kind="secondary">
                ← 이전
              </LinkButton>
            ) : (
              <LinkButton href="/recommend" kind="secondary">
                ← 주제 다시 고르기
              </LinkButton>
            )}
            <button type="button" className={btn.primary} disabled={!canNext} onClick={goNext}>
              {next ? '다음 →' : '체크리스트로 →'}
            </button>
          </div>
          {!canNext && <p className="text-right text-sm text-slate-500">필수 칸을 채우면 [다음]을 누를 수 있어요. 입력은 자동 저장돼요.</p>}
        </Card>

        <aside className="space-y-4">
          {step === 'question' && <QuestionExamples />}
          {step === 'data' && <DataExamples />}
          {step === 'method' && <MethodExamples level={data.interests.level ?? '엑셀'} />}
        </aside>
      </div>
    </div>
  );
}

function QuestionExamples() {
  return (
    <Card>
      <h2 className="font-bold">좋은 질문 vs 아쉬운 질문</h2>
      <ul className="mt-3 space-y-3 text-sm">
        <li>
          <p className="text-red-700">✗ 날씨에 대해 알아보기</p>
          <p className="text-emerald-700">✓ 우리 지역 여름 평균기온은 30년 전보다 몇 도 올랐을까?</p>
          <p className="mt-0.5 text-slate-500">궁금한 점이 분명하고 숫자로 답할 수 있어요.</p>
        </li>
        <li>
          <p className="text-red-700">✗ 사람들은 왜 행복할까?</p>
          <p className="text-emerald-700">✓ 운동 시간이 긴 청소년일수록 행복감 점수가 높을까?</p>
          <p className="mt-0.5 text-slate-500">재는 방법(데이터)이 있는 질문으로 바꿨어요.</p>
        </li>
        <li>
          <p className="text-red-700">✗ 따릉이 분석</p>
          <p className="text-emerald-700">✓ 비 오는 날 따릉이 대여량은 맑은 날보다 얼마나 적을까?</p>
          <p className="mt-0.5 text-slate-500">비교할 두 가지가 분명해요.</p>
        </li>
      </ul>
      <p className="mt-3 rounded-lg bg-slate-50 p-2 text-sm text-slate-600">
        💡 <b>얼마나</b>, <b>어느 쪽이 더</b>, <b>관계가 있을까</b>로 끝나면 데이터로 답하기 쉬워요.
      </p>
    </Card>
  );
}

function DataExamples() {
  return (
    <Card>
      <h2 className="font-bold">데이터를 찾을 수 있는 곳</h2>
      <ul className="mt-3 divide-y divide-slate-100 text-sm">
        {DATA_SOURCES.map((s) => (
          <li key={s.name} className="py-2">
            {s.url ? (
              <a href={s.url} target="_blank" rel="noreferrer" className="font-semibold text-brand-700 underline underline-offset-2">
                {s.name} ↗
              </a>
            ) : (
              <span className="font-semibold">{s.name}</span>
            )}
            <span className="text-slate-500"> · {s.area}</span>
            <p className="text-slate-600">{s.note}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function MethodExamples({ level }: { level: '엑셀' | '기초' | '심화' }) {
  return (
    <Card>
      <h2 className="font-bold">{LEVEL_LABEL[level]} 수준 예시</h2>
      <ul className="mt-3 space-y-3 text-sm">
        {METHOD_EXAMPLES[level].map((m) => (
          <li key={m.method} className="rounded-lg bg-slate-50 p-3">
            <p>{m.method}</p>
            <p className="mt-1 text-slate-500">도구: {m.tools}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
