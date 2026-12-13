// 앱이 쓸 저장소를 고르는 곳 (설정값 NEXT_PUBLIC_APP_MODE)
import { config } from '../config';
import { localStore } from './local';
import { serverStore } from './server';
import type { Store } from './types';

export const store: Store = config.appMode === 'server' ? serverStore : localStore;
export { NeedLoginError } from './types';
export type { Store };
