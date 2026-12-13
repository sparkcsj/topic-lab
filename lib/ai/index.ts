// PRD 6.2 확장 대비: AI 도움 방식을 한 곳에서 바꿔 끼운다.
import type { AiStep } from '../types';
import { buildPrompt, type PromptInput } from './prompts';

export type AiResult = { kind: 'prompt'; text: string } | { kind: 'answer'; text: string };

export interface AiHelper {
  getHelp(step: AiStep, input: PromptInput): Promise<AiResult>;
}

// 현재: 프롬프트 문자열을 만들어 돌려준다 (화면에서 클립보드로 복사)
export const promptCopyHelper: AiHelper = {
  async getHelp(step, input) {
    return { kind: 'prompt', text: buildPrompt(step, input) };
  },
};

// 추후: GeminiApiHelper (AI_MODE=api) 를 여기에 추가
export function getAiHelper(): AiHelper {
  return promptCopyHelper;
}
