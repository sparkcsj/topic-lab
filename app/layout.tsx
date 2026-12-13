import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '주제 설계소',
  description: '데이터 프로젝트 주제를 고르고 계획서를 만드는 수업용 웹앱',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
