'use client';

// S-05 관심사 입력
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useStudent } from '@/components/StudentProvider';
import { btn, Card, Notice, PageTitle } from '@/components/ui';
import { saveInterests } from '@/lib/actions';
import { FIELDS, LEVEL_LABEL, LEVELS, OUTPUTS, type Field, type Level, type Output } from '@/lib/types';

const FIELD_DESC: Record<Field, string> = {
  공학: '기계·전자·컴퓨터·건축처럼 만들고 해결하는 분야',
  '자연·의약': '생명·환경·의학·간호·약학',
  '경영·경제': '기업·소비·돈의 흐름·마케팅',
  '인문·사회': '사람·사회·역사·언어·법',
  교육: '배움, 학교생활, 진로',
  예체능: '음악·미술·스포츠·영상·디자인',
};
const OUTPUT_DESC: Record<Output, string> = {
  보고서: '분석 결과를 글과 표로 정리해요',
  시각화: '그래프·지도·인포그래픽으로 보여 줘요',
  웹앱: '누군가 직접 써 볼 수 있는 웹페이지를 만들어요',
  AI: '데이터를 학습시켜 분류·예측하는 모델을 만들어요',
};
const LEVEL_DESC: Record<Level, string> = {
  엑셀: '표를 정리하고 차트를 그릴 수 있어요. 코딩 없이 쓰는 AI 도구도 포함',
  기초: '변수·조건문·반복문을 알고, 코랩에서 간단한 코드를 실행할 수 있어요',
  심화: 'pandas로 데이터를 다루고, 라이브러리로 모델을 만들어 본 적이 있어요',
};

function toggle<T>(list: T[], v: T, max: number): T[] {
  if (list.includes(v)) return list.filter((x) => x !== v);
  if (list.length >= max) return [...list.slice(1), v];
  return [...list, v];
}

export default function InterestsPage() {
  const { data, update } = useStudent();
  const router = useRouter();
  const [fields, setFields] = useState<Field[]>(data.interests.fields);
  const [outputs, setOutputs] = useState<Output[]>(data.interests.outputs);
  const [level, setLevel] = useState<Level | null>(data.interests.level);
  const ready = fields.length > 0 && outputs.length > 0 && level !== null;

  function save() {
    if (!ready) return;
    update((d) => ({ ...saveInterests(d, { fields, outputs, level }), recPage: 0 }));
    router.push('/recommend');
  }

  return (
    <div>
      <PageTitle sub={`과목: ${data.profile!.subject} (수강반에서 자동으로 정해져요)`}>관심사 고르기</PageTitle>
      <div className="space-y-6">
        <Group title="1. 진로 계열" note="1~2개 고르세요">
          {FIELDS.map((f) => (
            <Option key={f} active={fields.includes(f)} onClick={() => setFields(toggle(fields, f, 2))} title={f} desc={FIELD_DESC[f]} />
          ))}
        </Group>
        <Group title="2. 만들고 싶은 결과물" note="1~2개 고르세요">
          {OUTPUTS.map((o) => (
            <Option key={o} active={outputs.includes(o)} onClick={() => setOutputs(toggle(outputs, o, 2))} title={o} desc={OUTPUT_DESC[o]} />
          ))}
        </Group>
        <Group title="3. 지금 내 수준" note="1개 고르세요">
          {LEVELS.map((l) => (
            <Option key={l} active={level === l} onClick={() => setLevel(l)} title={LEVEL_LABEL[l]} desc={LEVEL_DESC[l]} />
          ))}
        </Group>
        {!ready && <Notice>세 가지를 모두 고르면 주제를 추천해 드려요.</Notice>}
        <button type="button" className={btn.primary + ' w-full py-3.5 text-lg'} disabled={!ready} onClick={save}>
          저장하고 주제 추천 받기 →
        </button>
      </div>
    </div>
  );
}

function Group({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <Card>
      <h2 className="text-lg font-bold">
        {title} <span className="text-sm font-normal text-slate-500">{note}</span>
      </h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </Card>
  );
}

function Option({ active, onClick, title, desc }: { active: boolean; onClick: () => void; title: string; desc: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-xl border-2 p-4 text-left transition ${active ? 'border-brand-600 bg-brand-50' : 'border-slate-200 bg-white hover:border-brand-300'}`}
    >
      <span className="flex items-center justify-between font-bold">
        {title}
        {active && <span className="text-brand-600">✓</span>}
      </span>
      <span className="mt-1 block text-sm text-slate-600">{desc}</span>
    </button>
  );
}
