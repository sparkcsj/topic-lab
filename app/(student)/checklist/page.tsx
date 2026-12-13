'use client';

// S-08 검증 체크리스트
import { useState } from 'react';
import { GeminiBox } from '@/components/GeminiBox';
import { useStudent } from '@/components/StudentProvider';
import { btn, Card, LinkButton, Notice, PageTitle } from '@/components/ui';
import { ANSWER_LABEL, CHECKLIST_ITEMS, isComplete, judge, noItems, RESULT_LABEL, type Target } from '@/lib/checklist';
import type { Answer } from '@/lib/types';

const ANSWERS: Answer[] = ['yes', 'unsure', 'no'];
const TARGET_LINKS: Record<Target, { href: string; label: string }[]> = {
  data: [{ href: '/wizard/data', label: '② 데이터 고치기' }],
  method: [{ href: '/wizard/method', label: '③ 분석 방법 고치기' }],
  plan: [{ href: '/plan#weekly', label: '주차별 계획 미리 적기' }],
  'data-or-method': [
    { href: '/wizard/data', label: '② 데이터 고치기' },
    { href: '/wizard/method', label: '③ 분석 방법 고치기' },
  ],
};

export default function ChecklistPage() {
  const { data, update } = useStudent();
  const p = data.project;
  const [answers, setAnswers] = useState<Partial<Record<string, Answer>>>(p.checklistAnswers);
  const complete = isComplete(answers);
  const answersChanged = JSON.stringify(answers) !== JSON.stringify(p.checklistAnswers);

  function choose(code: string, a: Answer) {
    setAnswers((prev) => ({ ...prev, [code]: a }));
  }

  function onJudge() {
    const { score, result } = judge(answers);
    update((d) => ({
      ...d,
      project: { ...d.project, checklistAnswers: answers, checklistScore: score, checklistResult: result, checklistStale: false, updatedAt: new Date().toISOString() },
    }));
  }

  const result = p.checklistResult;
  const showResult = result && !answersChanged;
  const nos = noItems(p.checklistAnswers);

  return (
    <div>
      <PageTitle sub="솔직하게 답할수록 내 프로젝트가 튼튼해져요. 예 = 2점, 잘 모르겠음 = 1점, 아니오 = 0점.">검증 체크리스트</PageTitle>
      {p.checklistStale && (
        <div className="mb-4">
          <Notice tone="warn">계획이 바뀌었어요. 체크리스트를 다시 점검하세요.</Notice>
        </div>
      )}
      {!p.wizardDone.includes('method') && (
        <div className="mb-4">
          <Notice>
            마법사 ③ 단계까지 마친 뒤 점검하면 좋아요. <LinkButton href="/wizard/question" kind="ghost">마법사로 가기</LinkButton>
          </Notice>
        </div>
      )}

      <div className="space-y-6">
        {(['A', 'B'] as const).map((g) => (
          <Card key={g}>
            <h2 className="text-lg font-bold">{g === 'A' ? 'A. 데이터를 구할 수 있을까?' : 'B. 학기 안에 끝낼 수 있을까?'}</h2>
            <ol className="mt-3 divide-y divide-slate-100">
              {CHECKLIST_ITEMS.filter((i) => i.group === g).map((item) => (
                <li key={item.code} className="py-3">
                  <fieldset>
                    <legend className="font-medium">
                      <span className="mr-1.5 text-sm font-bold text-slate-400">{item.code}</span>
                      {item.text}
                    </legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {ANSWERS.map((a) => {
                        const active = answers[item.code] === a;
                        const tone = a === 'yes' ? 'border-emerald-500 bg-emerald-500' : a === 'unsure' ? 'border-amber-500 bg-amber-500' : 'border-red-500 bg-red-500';
                        return (
                          <label
                            key={a}
                            className={`min-h-10 cursor-pointer rounded-full border px-4 py-1.5 text-sm font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand-500 ${
                              active ? `${tone} text-white` : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            <input type="radio" name={item.code} className="sr-only" checked={active} onChange={() => choose(item.code, a)} />
                            {ANSWER_LABEL[a]}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                </li>
              ))}
            </ol>
          </Card>
        ))}

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={btn.primary + ' px-8 py-3 text-lg'} disabled={!complete} onClick={onJudge}>
            판정하기
          </button>
          {!complete && <span className="text-sm text-slate-500">10문항에 모두 답하면 판정할 수 있어요.</span>}
          {complete && answersChanged && result && <span className="text-sm text-amber-700">답을 바꿨어요. 다시 [판정하기]를 눌러 주세요.</span>}
        </div>

        {showResult && (
          <Card className={result === 'green' ? 'border-2 border-emerald-400' : result === 'yellow' ? 'border-2 border-amber-400' : 'border-2 border-red-400'}>
            <p className="text-sm text-slate-500">판정 결과</p>
            <p className="mt-1 text-3xl font-bold">
              {RESULT_LABEL[result]} <span className="text-xl text-slate-500">({p.checklistScore}/20)</span>
            </p>
            {result === 'green' && <p className="mt-2">튼튼한 계획이에요! 계획서를 써 볼까요?</p>}
            {result === 'yellow' && (
              <p className="mt-2">진행할 수 있어요. 다만 아래 부분은 계획서를 쓰면서 한 번 더 확인해 보세요. 선생님도 함께 볼게요.</p>
            )}
            {result === 'red' && <p className="mt-2">조금만 다시 설계해 볼까요? &ldquo;아니오&rdquo;라고 답한 부분부터 고쳐 보세요.</p>}

            {nos.length > 0 && (
              <ul className="mt-4 space-y-3">
                {nos.map((i) => (
                  <li key={i.code} className="rounded-xl bg-slate-50 p-3">
                    <p className="font-semibold">
                      {i.code}. {i.text}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">💡 {i.help}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {TARGET_LINKS[i.target].map((l) => (
                        <LinkButton key={l.href} href={l.href} kind="secondary">
                          {l.label}
                        </LinkButton>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {result === 'yellow' && (p.checklistAnswers.A2 !== 'yes' || p.checklistAnswers.A3 !== 'yes') && (
              <p className="mt-3 text-sm text-amber-800">💡 A2·A3: 데이터를 실제로 열어 보고 필요한 항목이 있는지 확인하면 🟢 통과에 가까워져요.</p>
            )}
            {result !== 'red' && (
              <div className="mt-5">
                <LinkButton href="/plan">계획서 쓰러 가기 →</LinkButton>
              </div>
            )}
          </Card>
        )}

        <GeminiBox step="checklist" />
      </div>
    </div>
  );
}
