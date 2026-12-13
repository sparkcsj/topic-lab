import 'server-only';
import { env } from '../env';
import { memoryRepo } from './memory';
import { supabaseRepo } from './supabase';
import type { Repo } from './types';

export function repo(): Repo {
  return env.demo ? memoryRepo : supabaseRepo;
}
export * from './types';
