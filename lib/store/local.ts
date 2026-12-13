// 로컬 모드 저장: 이 브라우저(localStorage)에만 저장한다. 서버로 아무것도 보내지 않는다.
import { config } from '../config';
import type { StudentData } from '../types';
import { emptyData, normalize } from './empty';
import type { Store } from './types';

const KEY = 'jujae-seolgyeso:v1';

// 학교 PC 정책 등으로 브라우저 저장이 막혀 있어도 화면 이동은 되도록 메모리에도 들고 있는다
let memory: StudentData | null = null;
let blocked = false;
export const storageBlocked = () => blocked;

export const localStore: Store = {
  mode: 'local',
  async load() {
    let data = memory ?? emptyData();
    try {
      const text = window.localStorage.getItem(KEY);
      if (text) data = normalize(JSON.parse(text));
    } catch {
      blocked = true;
    }
    return { data, settings: { weeks: config.weeks, popularity: {} } };
  },
  async save(data) {
    memory = data;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      blocked = true; // 저장이 막힘: 메모리로만 동작 (창을 닫으면 사라짐)
    }
  },
  async flush() {},
  async clear() {
    memory = null;
    try {
      window.localStorage.removeItem(KEY);
    } catch {}
  },
};

// 백업 파일(다른 컴퓨터로 옮길 때)
export function exportBackup(data: StudentData): string {
  return JSON.stringify({ app: 'jujae-seolgyeso', exportedAt: new Date().toISOString(), data }, null, 1);
}

export function importBackup(text: string): StudentData {
  const parsed = JSON.parse(text);
  if (parsed?.app !== 'jujae-seolgyeso' || !parsed.data) throw new Error('주제 설계소 백업 파일이 아닙니다.');
  return normalize(parsed.data);
}
