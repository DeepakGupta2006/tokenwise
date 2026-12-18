'use client';

import { useState } from 'react';
import { requestIntake } from '@/lib/intake/client';
import { MAX_INPUT_CHARS } from '@/lib/intake/limits';
import type { Draft } from '@/lib/intake/schema';

const secondary = 'text-zinc-700 dark:text-zinc-300';
const EXAMPLE = 'We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.';

export function IntakeBox({ onDraft }: { onDraft: (draft: Draft) => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setMessage(null);
    const result = await requestIntake(text);
    setBusy(false);
    if (result.ok) onDraft(result.draft);
    else setMessage(result.message);
  }

  return (
    <section
      aria-labelledby="intake-heading"
      className="flex flex-col gap-3 rounded-lg border border-zinc-300 p-4 dark:border-zinc-700"
    >
      <h3 id="intake-heading" className="text-lg font-semibold">
        Describe your workload in plain English
      </h3>
      <p className={`text-sm ${secondary}`}>
        Optional. Say which model you use, how many requests a month, and what it does, and we will fill in the form
        for you to check. Or skip this and use the form below.
      </p>
      <label htmlFor="intake-text" className="text-sm font-medium">
        Your description
      </label>
      <textarea
        id="intake-text"
        rows={4}
        maxLength={MAX_INPUT_CHARS}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={EXAMPLE}
        aria-describedby="intake-count intake-privacy"
        className="w-full rounded-md border border-zinc-500 bg-white px-3 py-2 text-base text-zinc-900 placeholder:text-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      />
      <p id="intake-count" className={`text-sm ${secondary}`}>
        {text.length.toLocaleString('en-US')} of {MAX_INPUT_CHARS.toLocaleString('en-US')} characters
      </p>
      <div>
        <button
          type="button"
          onClick={submit}
          disabled={busy || text.trim().length === 0}
          aria-busy={busy}
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? 'Reading your description…' : 'Fill in the form for me'}
        </button>
      </div>
      {message && (
        <p role="alert" className="rounded-md border border-red-700 p-3 text-sm font-medium dark:border-red-400">
          {message}
        </p>
      )}
      <p id="intake-privacy" className={`text-sm ${secondary}`}>
        Your text is sent to Google’s Gemini API to be read. Do not include secrets or private customer data.
      </p>
    </section>
  );
}
