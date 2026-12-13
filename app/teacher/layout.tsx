'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-10 text-center text-slate-500">불러오는 중…</p>}>
      <TeacherShell>{children}</TeacherShell>
    </Suspense>
  );
}

function TeacherShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((s) => (s.role === 'teacher' ? setOk(true) : router.replace('/login')))
      .catch(() => router.replace('/login'));
  }, [router]);

  if (!ok) return <p className="p-10 text-center text-slate-500">확인 중…</p>;

  const nav = [
    { href: '/teacher', label: '현황표' },
    { href: '/teacher/settings', label: '수강반·설정' },
  ];
  return (
    <div className="min-h-screen">
      <header className="no-print sticky top-0 z-40 border-b border-slate-700 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5">
          <Link href="/teacher" className="mr-auto text-lg font-bold">
            📐 주제 설계소 <span className="ml-1 rounded bg-amber-400 px-1.5 py-0.5 text-xs text-slate-900">교사</span>
          </Link>
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={`rounded-lg px-3 py-2 text-sm font-semibold ${pathname === n.href ? 'bg-white/15' : 'text-slate-300 hover:bg-white/10'}`}>
              {n.label}
            </Link>
          ))}
          <button
            type="button"
            className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-300 hover:bg-white/10"
            onClick={async () => {
              await fetch('/api/auth/logout', { method: 'POST' });
              router.replace('/login?bye=1');
            }}
          >
            로그아웃
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </div>
  );
}
