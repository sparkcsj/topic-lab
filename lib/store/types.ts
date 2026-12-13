// 저장 인터페이스: 화면은 이 인터페이스만 거쳐서 저장한다.
// local.ts = 브라우저 localStorage (로컬 모드)
// server.ts = 서버 API → DB (정식 버전)
import type { AppSettings, StudentData } from '../types';

export class NeedLoginError extends Error {
  constructor(public where: '/login' | '/join' | '/start') {
    super(where);
  }
}

export interface Store {
  readonly mode: 'local' | 'server';
  load(): Promise<{ data: StudentData; settings: AppSettings }>; // 로그인 필요하면 NeedLoginError
  save(data: StudentData): Promise<Partial<StudentData> | void>; // 서버가 정한 값(상태 등)을 돌려줄 수 있음
  flush(): Promise<void>;
  clear(): Promise<void>;
}
