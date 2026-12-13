// CSV 행을 주제·우수 사례로 바꾸고 잘못된 값을 찾아낸다
import { splitList } from './csv';
import { FIELDS, LEVELS, OUTPUTS, type Field, type Level, type Output, type Showcase, type Topic, type TopicSubject } from './types';

const SUBJECT_VALUES: TopicSubject[] = ['정보', '데이터과학', '공통'];

function check<T extends string>(allowed: readonly T[], value: string, where: string, errors: string[]): value is T {
  if ((allowed as readonly string[]).includes(value)) return true;
  errors.push(`${where}: "${value}"은(는) 쓸 수 없는 값입니다. 가능한 값: ${allowed.join(', ')}`);
  return false;
}

export function toTopics(rows: Record<string, string>[], errors: string[] = []): Topic[] {
  const topics: Topic[] = [];
  const seen = new Set<string>();
  rows.forEach((r, i) => {
    const where = `topic_bank.csv ${i + 2}번째 줄(${r.id || '아이디 없음'})`;
    const before = errors.length;
    if (!r.id) errors.push(`${where}: id가 비어 있습니다.`);
    if (seen.has(r.id)) errors.push(`${where}: id가 중복됩니다.`);
    seen.add(r.id);
    if (!r.title) errors.push(`${where}: 주제명이 비어 있습니다.`);
    check(SUBJECT_VALUES, r.subject, `${where} 과목`, errors);
    check(LEVELS, r.level, `${where} 역량`, errors);
    const fields = splitList(r.fields);
    const outputs = splitList(r.outputs);
    if (!fields.length) errors.push(`${where}: 계열이 비어 있습니다.`);
    if (!outputs.length) errors.push(`${where}: 산출물이 비어 있습니다.`);
    fields.forEach((f) => check(FIELDS, f, `${where} 계열`, errors));
    outputs.forEach((o) => check(OUTPUTS, o, `${where} 산출물`, errors));
    if (errors.length > before) return;
    topics.push({
      id: r.id,
      title: r.title,
      subject: r.subject as TopicSubject,
      fields: fields as Field[],
      outputs: outputs as Output[],
      level: r.level as Level,
      sampleQuestion: r.sample_question,
      dataSources: r.data_sources,
      searchWords: r.search_words ?? '',
      dataColumns: r.data_columns ?? '',
      isHidden: /^(y|yes|true|1|예|숨김)$/i.test(r.is_hidden ?? ''),
    });
  });
  return topics;
}

export function toShowcases(rows: Record<string, string>[], errors: string[] = []): Showcase[] {
  return rows.flatMap((r, i) => {
    const where = `showcases.csv ${i + 2}번째 줄`;
    const before = errors.length;
    check(SUBJECT_VALUES, r.subject, `${where} 과목`, errors);
    const fields = splitList(r.fields);
    fields.forEach((f) => check(FIELDS, f, `${where} 계열`, errors));
    check(OUTPUTS, r.output, `${where} 산출물`, errors);
    if (errors.length > before) return [];
    return [
      {
        id: r.id || `S${i + 1}`,
        title: r.title,
        subject: r.subject as TopicSubject,
        fields: fields as Field[],
        output: r.output as Output,
        summary: r.summary,
        question: r.question,
        dataSource: r.data_source,
      },
    ];
  });
}
