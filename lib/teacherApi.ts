// 교사 화면에서 서버 API를 부르는 작은 도우미
export async function api<T = Record<string, unknown>>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, body === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 || res.status === 403) {
    window.location.href = '/login';
  }
  if (!res.ok) throw new Error(data.error ?? '요청에 실패했어요.');
  return data as T;
}

export const STATUS_STYLE: Record<string, string> = {
  not_started: 'bg-slate-200 text-slate-700',
  drafting: 'bg-blue-100 text-blue-800',
  submitted: 'bg-emerald-100 text-emerald-800',
  revision_requested: 'bg-orange-100 text-orange-800',
  in_progress: 'bg-violet-100 text-violet-800',
  completed: 'bg-amber-200 text-amber-900',
};
