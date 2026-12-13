'use client';

// S-09 계획서 미리보기·제출
import { PlanSheet } from '@/components/PlanSheet';
import { useStudent } from '@/components/StudentProvider';
import { btn, Card, Field, input, LinkButton, Notice, PageTitle, PrivacyNote } from '@/components/ui';
import { editProject, submitPlan } from '@/lib/actions';
import { checklistPassed } from '@/lib/progress';

export default function PlanPage() {
  const { data, update, settings, mode } = useStudent();
  const p = data.project;
  const passed = checklistPassed(data);
  const weekly = Array.from({ length: settings.weeks }, (_, i) => p.weeklyPlan[i] ?? '');
  const ready = passed && p.motivation.trim() !== '' && weekly.some((w) => w.trim());

  function setWeek(i: number, v: string) {
    const next = [...weekly];
    next[i] = v;
    update((d) => editProject(d, { weeklyPlan: next }));
  }

  function print() {
    // 브라우저 [PDF로 저장] 때 파일 이름이 {수강반}_{번호}가 되도록 제목을 잠시 바꾼다
    const old = document.title;
    document.title = `${data.profile!.className}_${data.profile!.number}`;
    window.print();
    setTimeout(() => (document.title = old), 500);
  }

  function submit() {
    update((d) => submitPlan(d));
  }

  return (
    <div>
      <div className="no-print">
        <PageTitle sub="선정 동기와 주차별 계획을 쓰면 계획서가 완성돼요. 아래 미리보기가 그대로 인쇄돼요.">계획서 쓰기·제출</PageTitle>

        {!passed && (
          <div className="mb-4">
            <Notice tone="warn">
              체크리스트에서 🟢 통과 또는 🟡 주의를 받아야 제출할 수 있어요. 주차별 계획은 미리 써 둘 수 있어요.{' '}
              <LinkButton href="/checklist" kind="ghost">
                체크리스트로
              </LinkButton>
            </Notice>
          </div>
        )}
        {p.checklistStale && (
          <div className="mb-4">
            <Notice tone="warn">계획이 바뀌었어요. 체크리스트를 다시 점검하세요. (제출은 할 수 있어요)</Notice>
          </div>
        )}

        <Card className="space-y-6">
          <div>
            <Field label="선정 동기 (2~3문장)" hint="왜 이 주제를 골랐나요? 내 관심사·진로와 어떻게 이어지나요?">
              <textarea className={input} rows={3} maxLength={400} value={p.motivation} onChange={(e) => update((d) => editProject(d, { motivation: e.target.value }))} />
            </Field>
            <PrivacyNote />
          </div>
          <div id="weekly">
            <span className="mb-1.5 block font-semibold">주차별 계획 ({settings.weeks}주)</span>
            <span className="mb-2 block text-sm text-slate-500">한 주에 한 줄씩. 예) 데이터 내려받고 필요한 열만 남기기</span>
            <ol className="grid gap-2 sm:grid-cols-2">
              {weekly.map((w, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="w-10 shrink-0 text-sm font-bold text-slate-500">{i + 1}주</span>
                  <input className={input + ' py-2'} maxLength={80} value={w} onChange={(e) => setWeek(i, e.target.value)} aria-label={`${i + 1}주 계획`} />
                </li>
              ))}
            </ol>
            <PrivacyNote />
          </div>
        </Card>

        <div className="my-6 flex flex-wrap items-center gap-3">
          <button type="button" className={btn.primary + ' px-8 py-3 text-lg'} disabled={!ready} onClick={submit}>
            {p.submittedAt ? '수정한 내용으로 다시 제출' : '제출하기'}
          </button>
          <button type="button" className={btn.secondary + ' py-3'} onClick={print}>
            🖨️ PDF 저장/인쇄
          </button>
          {passed && !ready && <span className="text-sm text-slate-500">선정 동기와 주차별 계획을 한 줄 이상 쓰면 제출할 수 있어요.</span>}
        </div>

        {p.submittedAt && (
          <div className="mb-6">
            <Notice tone="ok">
              <p className="font-bold">📐 제출했어요! ({new Date(p.submittedAt).toLocaleString('ko-KR')})</p>
              <p className="mt-1 text-sm">
                {mode === 'local' ? (
                  <>
                    로컬 모드에서는 <b>[PDF 저장/인쇄] → 대상: PDF로 저장</b>을 고른 뒤, 파일 이름을{' '}
                    <b>
                      {data.profile!.className}_{data.profile!.number}.pdf
                    </b>
                    로 저장해 구글 클래스룸 과제에 올려 주세요.{' '}
                  </>
                ) : (
                  <>선생님이 바로 볼 수 있어요. </>
                )}
                제출한 뒤에도 고칠 수 있어요.
              </p>
            </Notice>
          </div>
        )}
        <h2 className="mb-3 text-lg font-bold">미리보기</h2>
      </div>
      <PlanSheet data={data} />
    </div>
  );
}
