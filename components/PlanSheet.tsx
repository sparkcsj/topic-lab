// 9장 프로젝트 계획서 양식 (A4 1쪽)
import { RESULT_LABEL } from '@/lib/checklist';
import { LEVEL_LABEL, type AiStep, type StudentData } from '@/lib/types';

const AI_STEP_LABEL: Record<AiStep, string> = { question: '① 탐구 질문', data: '② 데이터', method: '③ 분석 방법', checklist: '체크리스트 점검' };

function fmtDate(iso: string | null) {
  const d = iso ? new Date(iso) : new Date();
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
}

export function PlanSheet({ data }: { data: StudentData }) {
  const p = data.project;
  const pr = data.profile!;
  const i = data.interests;
  const weeks = p.weeklyPlan.map((w, n) => ({ n: n + 1, w: w.trim() })).filter((x) => x.w);
  const rows: [string, React.ReactNode][] = [
    ['프로젝트 주제', p.title],
    ['관심 계열 / 결과물 / 역량', `${i.fields.join(', ')} / ${i.outputs.join(', ')} / ${i.level ? LEVEL_LABEL[i.level] : ''}`],
    ['탐구 질문', p.question],
    ['선정 동기', p.motivation],
    [
      '사용 데이터',
      <>
        {p.dataSource}
        {p.dataUrl && <span className="break-all text-slate-600"> ({p.dataUrl})</span>}
        {p.dataColumns && <span className="block">주요 항목: {p.dataColumns}</span>}
      </>,
    ],
    ['분석 방법과 도구', <>{p.method}{p.tools && <span className="block">도구: {p.tools}</span>}</>],
    ['예상 결과물', p.outputDesc],
    [
      '주차별 계획',
      weeks.length ? (
        <ul className="grid grid-cols-1 gap-x-4 sm:grid-cols-2 print:grid-cols-2">
          {weeks.map((x) => (
            <li key={x.n}>
              <b>{x.n}주</b> {x.w}
            </li>
          ))}
        </ul>
      ) : (
        ''
      ),
    ],
    ['체크리스트 판정', p.checklistResult ? `${RESULT_LABEL[p.checklistResult]} (${p.checklistScore}/20)` : '아직 점검 안 함'],
    ['AI 활용', p.aiUsedSteps.length ? `제미나이 도움: ${p.aiUsedSteps.map((s) => AI_STEP_LABEL[s]).join(', ')}` : '없음'],
    ['교사 코멘트', <span key="c" className="block h-16" />],
  ];

  return (
    <article className="plan-sheet mx-auto max-w-[210mm] rounded-2xl border border-slate-300 bg-white p-6 text-[15px] leading-relaxed text-slate-900 shadow-sm sm:p-8">
      <header className="flex items-end justify-between border-b-2 border-slate-900 pb-2">
        <h2 className="text-xl font-bold">주제 설계소 프로젝트 계획서</h2>
        <span className="text-sm">{fmtDate(p.submittedAt)}</span>
      </header>
      <p className="mt-2 border-b border-slate-300 pb-2 font-semibold">
        {pr.className} {pr.number}번 · 닉네임: {pr.nickname}
      </p>
      <table className="mt-1 w-full border-collapse">
        <tbody>
          {rows.map(([label, value], n) => (
            <tr key={label} className="border-b border-slate-200 align-top">
              <th scope="row" className="w-[9.5em] py-1.5 pr-3 text-left font-semibold whitespace-nowrap">
                {n + 1}. {label}
              </th>
              <td className="py-1.5 whitespace-pre-wrap">{value || <span className="text-slate-400">(비어 있음)</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
