'use client';

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { syncBadges } from '@/lib/actions';
import { BADGES } from '@/lib/progress';
import { NeedLoginError, store } from '@/lib/store';
import type { AppSettings, StudentData } from '@/lib/types';

type Ctx = {
  data: StudentData;
  settings: AppSettings;
  mode: 'local' | 'server';
  update: (fn: (d: StudentData) => StudentData) => void;
  replace: (d: StudentData) => void;
  clear: () => Promise<void>;
  flush: () => Promise<void>;
};

const StudentContext = createContext<Ctx | null>(null);

export function useStudent() {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error('StudentProvider 안에서만 쓸 수 있습니다.');
  return ctx;
}

export function StudentProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [data, setData] = useState<StudentData | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dataRef = useRef<StudentData | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    store
      .load()
      .then(({ data: d, settings: s }) => {
        dataRef.current = d;
        setData(d);
        setSettings(s);
      })
      .catch((e) => {
        if (e instanceof NeedLoginError) router.replace(e.where);
        else setError(e instanceof Error ? e.message : '불러오지 못했어요.');
      });
    const onSaveError = (e: Event) => showToast('⚠️ ' + (e as CustomEvent).detail);
    window.addEventListener('jj-save-error', onSaveError);
    return () => window.removeEventListener('jj-save-error', onSaveError);
  }, [router, showToast]);

  const commit = useCallback(
    (next: StudentData) => {
      const { data: withBadges, newBadges } = syncBadges(next);
      dataRef.current = withBadges;
      setData(withBadges);
      store.save(withBadges).then((serverPatch) => {
        if (!serverPatch || !dataRef.current) return;
        // 서버가 정한 값(상태·제출 시각·판정·배지·보완요청)을 반영
        const cur = dataRef.current;
        const merged: StudentData = {
          ...cur,
          profile: serverPatch.profile ?? cur.profile,
          badges: { ...cur.badges, ...(serverPatch.badges ?? {}) },
          teacherComments: serverPatch.teacherComments ?? cur.teacherComments,
          project: { ...cur.project, ...(serverPatch.project ?? {}) },
        };
        dataRef.current = merged;
        setData(merged);
      });
      if (newBadges.length) {
        const b = BADGES.find((x) => x.code === newBadges[0]);
        if (b) showToast(`${b.icon} ${b.name} 배지를 받았어요!`);
      }
    },
    [showToast],
  );

  const update = useCallback(
    (fn: (d: StudentData) => StudentData) => {
      if (!dataRef.current) return;
      commit(fn(dataRef.current));
    },
    [commit],
  );

  const clear = useCallback(async () => {
    await store.clear();
    if (store.mode === 'local') {
      const fresh = await store.load();
      dataRef.current = fresh.data;
      setData(fresh.data);
    }
  }, []);

  if (error) return <p className="p-10 text-center text-red-700">{error}</p>;
  if (!data || !settings) return <p className="p-10 text-center text-slate-500">불러오는 중…</p>;

  return (
    <StudentContext.Provider value={{ data, settings, mode: store.mode, update, replace: commit, clear, flush: store.flush }}>
      {children}
      {toast && (
        <div role="status" className="no-print fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-6 py-3 text-lg font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}
    </StudentContext.Provider>
  );
}
