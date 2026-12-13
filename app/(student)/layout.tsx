'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { StudentProvider, useStudent } from '@/components/StudentProvider';

const NAV = [
  { href: '/home', label: '홈' },
  { href: '/showcase', label: '우수 사례' },
  // 갤러리·진행 기록은 2단계에서 추가
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <StudentProvider>
      <Shell>{children}</Shell>
    </StudentProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { data, update, mode, clear } = useStudent();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!data.profile) router.replace('/start');
  }, [data.profile, router]);

  // [이어서 하기]용: 마지막으로 작업한 화면 기억
  useEffect(() => {
    if (data.profile && pathname !== '/home' && pathname !== '/showcase' && data.lastPath !== pathname) {
      update((d) => ({ ...d, lastPath: pathname }));
    }
  }, [pathname, data.profile, data.lastPath, update]);

  if (!data.profile) return null;
  const p = data.profile;

  return (
    <div className="min-h-screen">
      <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5">
          <Link href="/home" className="mr-auto flex items-center gap-2 text-lg font-bold">
            <span>📐</span> 주제 설계소
          </Link>
          <nav className="flex items-center gap-1">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${pathname === n.href ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <span className="text-sm text-slate-500">
            {p.className} {p.number}번 · {p.nickname}
          </span>
          {mode === 'server' && (
            <button
              type="button"
              onClick={async () => {
                await clear();
                router.replace('/login?bye=1');
              }}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              로그아웃
            </button>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">{children}</main>
    </div>
  );
}
