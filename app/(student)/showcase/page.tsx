'use client';

// S-04 우수 사례 둘러보기
import { useState } from 'react';
import { Card, Chip, PageTitle, Tag } from '@/components/ui';
import { SHOWCASES } from '@/lib/topics';
import { FIELDS, OUTPUTS, type Field, type Output } from '@/lib/types';

const SUBJECT_FILTERS = ['정보', '데이터과학'] as const;

export default function ShowcasePage() {
  const [subject, setSubject] = useState<string | null>(null);
  const [field, setField] = useState<Field | null>(null);
  const [output, setOutput] = useState<Output | null>(null);

  const list = SHOWCASES.filter(
    (s) => (!subject || s.subject === subject || s.subject === '공통') && (!field || s.fields.includes(field)) && (!output || s.output === output),
  );

  return (
    <div>
      <PageTitle sub="선배들은 어떤 프로젝트를 했을까요? 가장 끌리는 사례를 하나 골라 짝과 이야기해 보세요.">우수 사례 둘러보기</PageTitle>
      <Card className="mb-6 space-y-3">
        <FilterRow label="과목" values={SUBJECT_FILTERS} value={subject} onChange={setSubject} />
        <FilterRow label="계열" values={FIELDS} value={field} onChange={(v) => setField(v as Field | null)} />
        <FilterRow label="산출물" values={OUTPUTS} value={output} onChange={(v) => setOutput(v as Output | null)} />
      </Card>
      {list.length === 0 && <p className="text-slate-500">조건에 맞는 사례가 없어요. 필터를 바꿔 보세요.</p>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => (
          <li key={s.id}>
            <Card className="h-full">
              <div className="flex flex-wrap gap-1.5">
                <Tag tone="brand">{s.subject}</Tag>
                {s.fields.map((f) => (
                  <Tag key={f}>{f}</Tag>
                ))}
                <Tag tone="amber">{s.output}</Tag>
              </div>
              <h2 className="mt-3 text-lg font-bold">{s.title}</h2>
              <p className="mt-1 text-slate-700">{s.summary}</p>
              <dl className="mt-3 space-y-1 text-sm">
                <div>
                  <dt className="inline font-semibold text-slate-500">탐구 질문 </dt>
                  <dd className="inline">{s.question}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-slate-500">데이터 </dt>
                  <dd className="inline">{s.dataSource}</dd>
                </div>
              </dl>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FilterRow({ label, values, value, onChange }: { label: string; values: readonly string[]; value: string | null; onChange: (v: string | null) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-14 text-sm font-semibold text-slate-500">{label}</span>
      <Chip active={value === null} onClick={() => onChange(null)}>
        전체
      </Chip>
      {values.map((v) => (
        <Chip key={v} active={value === v} onClick={() => onChange(value === v ? null : v)}>
          {v}
        </Chip>
      ))}
    </div>
  );
}
