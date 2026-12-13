import { randomInt } from 'node:crypto';

// 헷갈리는 글자(0, O, 1, I, L) 없이 6자리
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function makeJoinCode(): string {
  return Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
}
