"use client";

import { useState } from "react";

const button =
  "rounded-md border border-zinc-500 px-4 py-2 text-sm font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

/** Copy the link, or open a ready-made post on X. The report page is the growth loop, so sharing is one click. */
export function ShareButtons({ saving }: { saving: string | null }) {
  const [copied, setCopied] = useState(false);
  const [problem, setProblem] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setProblem(false);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setProblem(true);
    }
  }

  function postOnX() {
    const text = saving
      ? `I could save about ${saving} a month on my LLM API bill. Check yours in a minute:`
      : "I checked my LLM API bill and it is already efficient. Check yours in a minute:";
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(window.location.href)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={copy} className={button}>
          {copied ? "Link copied" : "Copy link"}
        </button>
        <button type="button" onClick={postOnX} className={button}>
          Post on X
        </button>
      </div>
      <p role="status" className="text-sm text-zinc-700 dark:text-zinc-300">
        {problem
          ? "Your browser blocked copying. Copy the address from the address bar."
          : ""}
      </p>
    </div>
  );
}
