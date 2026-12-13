'use client';

import { useState } from 'react';
import { getAiHelper } from '@/lib/ai';
import { config } from '@/lib/config';
import type { AiStep } from '@/lib/types';
import { useStudent } from './StudentProvider';
import { btn, copyText } from './ui';

// [제미나이 프롬프트 복사] + 개인정보 경고 + "제미나이 도움을 받았어요" 체크 (S-07, 6장)
export function GeminiBox({ step }: { step: AiStep }) {
  const { data, update, settings } = useStudent();
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [preview, setPreview] = useState<string | null>(null);
  const used = data.project.aiUsedSteps.includes(step);

  async function onCopy() {
    const result = await getAiHelper().getHelp(step, {
      subject: data.profile!.subject,
      interests: data.interests,
      project: data.project,
      weeks: settings.weeks,
    });
    setPreview(result.text);
    setStatus((await copyText(result.text)) ? 'copied' : 'failed');
  }

  function toggleUsed() {
    update((d) => {
      const s = d.project.aiUsedSteps;
      const next = s.includes(step) ? s.filter((x) => x !== step) : [...s, step];
      return { ...d, project: { ...d.project, aiUsedSteps: next } };
    });
  }

  return (
    <div className="rounded-2xl border border-violet-200 bg-violet-50 p-4 sm:p-5">
      <p className="font-bold text-violet-900">✨ 제미나이에게 도움 받기</p>
      {config.geminiEnabled ? (
        <>
          <p className="mt-1 text-sm text-violet-900/80">버튼을 누르면 지금까지 쓴 내용으로 질문이 만들어져 복사돼요. 제미나이에 붙여 넣으세요.</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" onClick={onCopy} className={btn.primary + ' bg-violet-600 hover:bg-violet-700'}>
              📋 제미나이 프롬프트 복사
            </button>
            <a href="https://gemini.google.com" target="_blank" rel="noreferrer" className="font-semibold text-violet-800 underline underline-offset-4">
              제미나이 열기 ↗
            </a>
          </div>
          <p className="mt-3 rounded-lg bg-white/70 px-3 py-2 text-sm font-semibold text-red-700">
            ⚠️ 이름·학번·연락처 등 개인정보는 제미나이에 입력하지 마세요.
          </p>
          {status === 'copied' && <p className="mt-2 text-sm font-semibold text-emerald-700">복사했어요! 제미나이 입력창에 붙여 넣기(Ctrl+V) 하세요.</p>}
          {status === 'failed' && <p className="mt-2 text-sm font-semibold text-red-700">복사가 안 됐어요. 아래 글을 직접 드래그해서 복사하세요.</p>}
          {preview && (
            <details className="mt-2" open={status === 'failed'}>
              <summary className="cursor-pointer text-sm text-violet-800">복사한 내용 보기</summary>
              <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-white p-3 text-sm text-slate-700">{preview}</pre>
            </details>
          )}
        </>
      ) : (
        <p className="mt-1 text-sm text-violet-900/80">막히는 곳이 있으면 손을 들고 선생님께 질문하세요. 🙋</p>
      )}
      <label className="mt-3 flex cursor-pointer items-center gap-2 font-semibold text-violet-900">
        <input type="checkbox" className="size-5 accent-violet-600" checked={used} onChange={toggleUsed} />
        제미나이 도움을 받았어요
      </label>
    </div>
  );
}
