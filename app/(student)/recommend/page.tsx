'use client';

// S-06 주제 추천
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useStudent } from '@/components/StudentProvider';
import { btn, Card, Chip, input, LinkButton, Notice, PageTitle, PrivacyNote, Tag } from '@/components/ui';
import { chooseTopic, hasWizardContent, type StartMode } from '@/lib/actions';
import { page, recommend } from '@/lib/recommend';
import { TOPICS } from '@/lib/topics';
import { FIELDS, LEVEL_LABEL, LEVELS, type Field, type Level, type Topic } from '@/lib/types';

export default function RecommendPage() {
  const { data, update, settings } = useStudent();
  const router = useRouter();
  const [own, setOwn] = useState(false);
  const [ownTitle, setOwnTitle] = useState('');
  const [fieldFilter, setFieldFilter] = useState<Field | null>(null);
  const [levelFilter, setLevelFilter] = useState<Level | null>(null);
  const { fields, outputs, level } = data.interests;

  const result = useMemo(
    () => (level ? recommend(TOPICS, { subject: data.profile!.subject, fields, outputs, level }, { seed: data.recSeed, popularity: settings.popularity }) : null),
    [data.profile, fields, outputs, level, data.recSeed, settings.popularity],
  );

  // 5.3-3: 추천이 3개 미만이면 교사 현황표에 🙋
  const few = !!result?.fewResults;
  useEffect(() => {
    if (few !== data.project.needHelp && !data.project.title) update((d) => ({ ...d, project: { ...d.project, needHelp: few } }));
  }, [few, data.project.needHelp, data.project.title, update]);

  if (!level || !result) {
    return (
      <div>
        <PageTitle>주제 추천</PageTitle>
        <Notice>먼저 관심사를 골라 주세요.</Notice>
        <div className="mt-4">
          <LinkButton href="/interests">관심사 고르러 가기</LinkButton>
        </div>
      </div>
    );
  }

  const filtering = fieldFilter !== null || levelFilter !== null;
  const filtered = result.list.filter((s) => (!fieldFilter || s.topic.fields.includes(fieldFilter)) && (!levelFilter || s.topic.level === levelFilter));
  const pageIndex = filtering ? 0 : data.recPage;
  const { items, hasMore } = filtering ? { items: filtered, hasMore: false } : page(result.list, pageIndex);
  const levels = LEVELS.slice(0, LEVELS.indexOf(level) + 1);

  function start(mode: StartMode, topic?: Topic) {
    if (mode === 'own' && !ownTitle.trim()) return;
    if (hasWizardContent(data.project) && !window.confirm('이미 마법사에 쓴 내용이 있어요. 새 주제로 바꾸면 지금 쓴 내용이 비워져요. 바꿀까요?')) return;
    update((d) => chooseTopic(d, mode, topic, ownTitle));
    router.push('/wizard/question');
  }

  return (
    <div>
      <PageTitle sub={`${fields.join('·')} / ${outputs.join('·')} / ${LEVEL_LABEL[level]} 기준으로 골랐어요.`}>추천 주제</PageTitle>

      {data.project.title && (
        <div className="mb-4">
          <Notice tone="ok">
            지금 내 주제: <b>{data.project.title}</b> — 다른 주제를 고르면 바뀌어요.
          </Notice>
        </div>
      )}
      {result.noCodeTip && (
        <div className="mb-4">
          <Notice tone="info">💡 코딩 없이 만드는 방법(구글 시트 대시보드, Teachable Machine, Orange)도 있어요.</Notice>
        </div>
      )}

      {result.fewResults && (
        <Card className="mb-6 border-2 border-brand-500">
          <h2 className="text-xl font-bold">내 주제를 직접 적어 볼까요?</h2>
          <p className="mt-1 text-slate-600">관심사에 꼭 맞는 추천이 적어요. 하고 싶은 주제가 있다면 직접 적어 보세요. 막히면 선생님께 손을 들어 주세요 🙋</p>
          <OwnTopicForm value={ownTitle} onChange={setOwnTitle} onStart={() => start('own')} />
        </Card>
      )}

      <Card className="mb-5 space-y-2 py-4 sm:py-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-12 text-sm font-semibold text-slate-500">계열</span>
          <Chip active={fieldFilter === null} onClick={() => setFieldFilter(null)}>
            전체
          </Chip>
          {FIELDS.map((f) => (
            <Chip key={f} active={fieldFilter === f} onClick={() => setFieldFilter(fieldFilter === f ? null : f)}>
              {f}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-12 text-sm font-semibold text-slate-500">수준</span>
          <Chip active={levelFilter === null} onClick={() => setLevelFilter(null)}>
            전체
          </Chip>
          {levels.map((l) => (
            <Chip key={l} active={levelFilter === l} onClick={() => setLevelFilter(levelFilter === l ? null : l)}>
              {LEVEL_LABEL[l]}
            </Chip>
          ))}
        </div>
        {filtering && <p className="text-sm text-slate-500">조건에 맞는 주제 {filtered.length}개를 모두 보여 줘요.</p>}
      </Card>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ topic, outsideInterest }) => (
          <li key={topic.id} className="min-w-0">
            <article
              className={`flex h-full flex-col rounded-2xl border bg-white p-4 shadow-sm ${data.project.topicId === topic.id ? 'border-2 border-emerald-400' : 'border-slate-200'}`}
            >
              <div className="flex flex-wrap gap-1">
                {topic.fields.map((f) => (
                  <Tag key={f} tone="brand">
                    {f}
                  </Tag>
                ))}
                {topic.outputs.map((o) => (
                  <Tag key={o}>{o}</Tag>
                ))}
                <Tag tone="green">{LEVEL_LABEL[topic.level]}</Tag>
              </div>
              <h2 className="mt-2 text-lg leading-snug font-bold">{topic.title}</h2>
              <p className="mt-1 grow text-sm text-slate-600">{topic.sampleQuestion}</p>
              {outsideInterest && <p className="mt-2 text-xs font-semibold text-amber-700">관심 계열 밖이지만 해 볼 만한 주제</p>}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" className={btn.primary + ' min-h-10 px-4 py-2 text-sm'} onClick={() => start('as-is', topic)}>
                  이 주제로 시작
                </button>
                <button type="button" className="text-sm font-semibold text-slate-500 underline underline-offset-2 hover:text-slate-800" onClick={() => start('tweak', topic)}>
                  조금 바꿔서
                </button>
              </div>
            </article>
          </li>
        ))}
      </ul>
      {items.length === 0 && <p className="text-slate-500">조건에 맞는 주제가 없어요. 필터를 바꿔 보세요.</p>}

      <div className="mt-6 flex flex-wrap gap-3">
        {hasMore && (
          <button
            type="button"
            className={btn.secondary}
            onClick={() => {
              update((d) => ({ ...d, recPage: d.recPage + 1 }));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            다른 추천 {Math.min(12, result.list.length - (pageIndex + 1) * 12)}개 더 보기 ↻
          </button>
        )}
        {!filtering && data.recPage > 0 && (
          <button type="button" className={btn.ghost} onClick={() => update((d) => ({ ...d, recPage: 0 }))}>
            처음 추천으로
          </button>
        )}
        {!result.fewResults && (
          <button type="button" className={btn.ghost} onClick={() => setOwn(!own)}>
            ✏️ 내 주제 직접 입력
          </button>
        )}
        <LinkButton href="/interests" kind="ghost">
          관심사 다시 고르기
        </LinkButton>
      </div>
      {own && !result.fewResults && (
        <Card className="mt-4">
          <OwnTopicForm value={ownTitle} onChange={setOwnTitle} onStart={() => start('own')} />
        </Card>
      )}
    </div>
  );
}

function OwnTopicForm({ value, onChange, onStart }: { value: string; onChange: (v: string) => void; onStart: () => void }) {
  return (
    <form
      className="mt-3"
      onSubmit={(e) => {
        e.preventDefault();
        onStart();
      }}
    >
      <label className="mb-1.5 block font-semibold" htmlFor="own-title">
        내 주제
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input id="own-title" className={input} value={value} onChange={(e) => onChange(e.target.value)} maxLength={60} placeholder="예) 우리 학교 매점 인기 상품 분석" />
        <button type="submit" className={btn.primary + ' shrink-0'} disabled={!value.trim()}>
          이 주제로 시작
        </button>
      </div>
      <PrivacyNote />
    </form>
  );
}
