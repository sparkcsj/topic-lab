// 빌드 때 data/*.csv 에서 만들어진 JSON (scripts/build-data.ts)
import topicsJson from './generated/topics.json';
import showcasesJson from './generated/showcases.json';
import type { Showcase, Topic } from './types';

export const TOPICS = topicsJson as Topic[];
export const SHOWCASES = showcasesJson as Showcase[];
export const topicById = (id: string | null) => TOPICS.find((t) => t.id === id);
