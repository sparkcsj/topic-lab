// 정식 버전 저장: 서버 API(/api/me)로 보낸다. 입력할 때마다 보내지 않고 0.8초 모아서 보낸다.
import { normalize } from './empty';
import { NeedLoginError, type Store } from './types';
import type { StudentData } from '../types';

let timer: ReturnType<typeof setTimeout> | null = null;
let pending: StudentData | null = null;
let waiters: ((v: Partial<StudentData> | void) => void)[] = [];

async function send(data: StudentData, keepalive = false): Promise<Partial<StudentData> | void> {
  const res = await fetch('/api/me', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data }),
    keepalive,
  });
  if (res.status === 401) throw new NeedLoginError('/login');
  if (!res.ok) throw new Error('저장하지 못했어요. 인터넷 연결을 확인해 주세요.');
  const body = await res.json();
  const d = body.data as StudentData | undefined;
  if (!d) return;
  // 서버가 정하는 값만 돌려준다 (입력 중인 글은 덮어쓰지 않음)
  return {
    profile: d.profile,
    badges: d.badges,
    teacherComments: d.teacherComments,
    project: { status: d.project.status, submittedAt: d.project.submittedAt, checklistScore: d.project.checklistScore, checklistResult: d.project.checklistResult } as StudentData['project'],
  };
}

async function runPending() {
  timer = null;
  const data = pending;
  const ws = waiters;
  pending = null;
  waiters = [];
  if (!data) return;
  try {
    const r = await send(data);
    ws.forEach((w) => w(r));
  } catch (e) {
    ws.forEach((w) => w());
    if (e instanceof NeedLoginError) window.location.href = '/login?expired=1';
    else window.dispatchEvent(new CustomEvent('jj-save-error', { detail: (e as Error).message }));
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    if (pending) {
      send(pending, true).catch(() => {});
      pending = null;
    }
  });
}

export const serverStore: Store = {
  mode: 'server',
  async load() {
    const res = await fetch('/api/me', { cache: 'no-store' });
    if (res.status === 401) throw new NeedLoginError('/login');
    if (res.status === 403) throw new NeedLoginError('/join');
    if (!res.ok) throw new Error('불러오지 못했어요. 잠시 뒤 새로고침해 주세요.');
    const body = await res.json();
    return { data: normalize(body.data), settings: body.settings };
  },
  save(data) {
    pending = data;
    if (timer) clearTimeout(timer);
    timer = setTimeout(runPending, 800);
    return new Promise((resolve) => waiters.push(resolve));
  },
  async flush() {
    if (timer) {
      clearTimeout(timer);
      await runPending();
    }
  },
  async clear() {
    await this.flush();
    await fetch('/api/auth/logout', { method: 'POST' });
  },
};
