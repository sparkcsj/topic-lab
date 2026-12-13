'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { config } from '@/lib/config';
import { localStore } from '@/lib/store/local';

// 첫 화면: 어디로 보낼지 정한다
export default function Index() {
  const router = useRouter();
  useEffect(() => {
    if (config.appMode === 'local') {
      localStore.load().then(({ data }) => router.replace(data.profile ? '/home' : '/start'));
      return;
    }
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((s) => router.replace(s.role === 'teacher' ? '/teacher' : s.role === 'student' ? '/home' : s.role === 'pending' ? '/join' : '/login'))
      .catch(() => router.replace('/login'));
  }, [router]);
  return <p className="p-10 text-center text-slate-500">이동 중…</p>;
}
