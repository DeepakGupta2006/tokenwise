"use client";

import { useId, useState } from "react";
import type { AnalysisResult } from "@/lib/engine/types";
import { usd } from "@/lib/format";
import {
  ROLES,
  ROLE_LABELS,
  SPEND_BANDS,
  SPEND_LABELS,
} from "@/lib/leads/schema";
import { createReportRequest, saveLeadRequest } from "@/lib/reports/client";
import { offerFor, type Offer } from "@/lib/reports/offer";
import type { FormLine } from "@/lib/workload/schema";

const secondary = "text-zinc-700 dark:text-zinc-300";
const field =
  "w-full rounded-md border border-zinc-500 bg-white px-3 py-2 text-base text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const primaryButton =
  "rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButton =
  "rounded-md border border-zinc-500 px-4 py-2 text-sm font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60";

const COPY: Record<
  Offer,
  { heading: string; body: (saving: string) => string }
> = {
  call: {
    heading: "Savings this size are worth a call",
    body: (s) =>
      `You could save about ${s} a month. Meterline can check these numbers against your real invoices and add a committed-capacity discount on top. Leave your email, keep the box ticked, and Meterline will write to you to arrange a short call.`,
  },
  alerts: {
    heading: "Tell me when prices drop for my stack",
    body: () =>
      "We did not find much to save, and we will not invent savings. Leave your email and we will tell you when a provider changes its prices in a way that matters for the models you use.",
  },
  save: {
    heading: "Save this report",
    body: () =>
      "Get a link to this report by email. You can also create a share link without giving an email.",
  },
};

interface Props {
  lines: FormLine[];
  result: AnalysisResult;
}

export function SaveReport({ lines, result }: Props) {
  const offer = offerFor(result);
  const saving = usd(result.totals.monthlySavings);
  const copy = COPY[offer];
  const uid = useId();

  // The saved report is only valid for the exact lines it was made from.
  const signature = JSON.stringify(
    lines.map((l) => [
      l.modelId,
      l.requests,
      l.inputTokens,
      l.outputTokens,
      l.task,
      l.quality,
      l.cachedPct,
      l.batchPct,
    ]),
  );
  const [saved, setSaved] = useState<{
    id: string;
    url: string;
    signature: string;
  } | null>(null);
  const current = saved && saved.signature === signature ? saved : null;

  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [wantsCall, setWantsCall] = useState(offer === "call");
  const [priceAlerts, setPriceAlerts] = useState(offer === "alerts");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    kind: "error" | "ok";
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  async function ensureReport(): Promise<{ id: string; url: string } | null> {
    if (current) return current;
    const created = await createReportRequest(lines);
    if (!created.ok) {
      setMessage({ kind: "error", text: created.message });
      return null;
    }
    setSaved({ id: created.id, url: created.url, signature });
    return created;
  }

  async function createLink() {
    setBusy(true);
    setMessage(null);
    const report = await ensureReport();
    setBusy(false);
    if (report) setMessage({ kind: "ok", text: "Your share link is ready." });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const report = await ensureReport();
    if (!report) {
      setBusy(false);
      return;
    }
    const outcome = await saveLeadRequest({
      reportId: report.id,
      email,
      company,
      role,
      spendBand,
      wantsCall: offer === "call" ? wantsCall : false,
      priceAlerts: offer === "alerts" ? true : priceAlerts,
      website,
    });
    setBusy(false);
    if (!outcome.ok) {
      setMessage({ kind: "error", text: outcome.message });
      return;
    }
    setMessage({
      kind: "ok",
      text: outcome.emailed
        ? "Saved. We sent the link to your email."
        : "Saved. We could not send the email right now, but your link is above and will keep working.",
    });
  }

  async function copyLink() {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(current.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMessage({
        kind: "error",
        text: "Your browser blocked copying. Select the link and copy it yourself.",
      });
    }
  }

  return (
    <section
      id="save-report"
      aria-labelledby={`${uid}-heading`}
      className={`scroll-mt-4 flex flex-col gap-4 rounded-lg border p-4 ${
        offer === "call"
          ? "border-blue-700 dark:border-blue-400"
          : "border-zinc-300 dark:border-zinc-700"
      }`}
    >
      <h3 id={`${uid}-heading`} className="text-lg font-semibold">
        {copy.heading}
      </h3>
      <p className={secondary}>{copy.body(saving)}</p>

      {current && (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${uid}-link`} className="text-sm font-medium">
            Share link
          </label>
          <div className="flex gap-2">
            <input
              id={`${uid}-link`}
              readOnly
              value={current.url}
              className={field}
              onFocus={(e) => e.target.select()}
            />
            <button
              type="button"
              onClick={copyLink}
              className={secondaryButton}
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className={`text-sm ${secondary}`}>
            Send it to whoever manages your API bill. Anyone with this link can
            see your models, volumes and savings. Your email and company name
            are never on it.
          </p>
        </div>
      )}

      <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
        <div>
          <label
            htmlFor={`${uid}-email`}
            className="mb-1 block text-sm font-medium"
          >
            Email
          </label>
          <input
            id={`${uid}-email`}
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={field}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${uid}-company`}
              className="mb-1 block text-sm font-medium"
            >
              Company{" "}
              <span className={`font-normal ${secondary}`}>(optional)</span>
            </label>
            <input
              id={`${uid}-company`}
              autoComplete="organization"
              maxLength={80}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className={field}
            />
          </div>
          <div>
            <label
              htmlFor={`${uid}-role`}
              className="mb-1 block text-sm font-medium"
            >
              Role{" "}
              <span className={`font-normal ${secondary}`}>(optional)</span>
            </label>
            <select
              id={`${uid}-role`}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className={field}
            >
              <option value="">Choose…</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label
            htmlFor={`${uid}-spend`}
            className="mb-1 block text-sm font-medium"
          >
            Monthly LLM spend{" "}
            <span className={`font-normal ${secondary}`}>(optional)</span>
          </label>
          <select
            id={`${uid}-spend`}
            value={spendBand}
            onChange={(e) => setSpendBand(e.target.value)}
            className={field}
          >
            <option value="">Choose…</option>
            {SPEND_BANDS.map((b) => (
              <option key={b} value={b}>
                {SPEND_LABELS[b]}
              </option>
            ))}
          </select>
        </div>

        {offer === "call" && (
          <label className="flex items-start gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={wantsCall}
              onChange={(e) => setWantsCall(e.target.checked)}
              className="mt-1 h-4 w-4"
            />
            <span>
              Yes, I would like a short call with Meterline about these numbers.
            </span>
          </label>
        )}
        {offer !== "alerts" && (
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={priceAlerts}
              onChange={(e) => setPriceAlerts(e.target.checked)}
              className="mt-1 h-4 w-4"
            />
            <span>Also tell me when prices change for my stack.</span>
          </label>
        )}
        {offer === "alerts" && (
          <p className={`text-sm ${secondary}`}>
            We will email you when prices change for the models in this report.
          </p>
        )}

        {/* Hidden from people. Bots fill in every field they find. */}
        <div
          aria-hidden="true"
          className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
        >
          <label htmlFor={`${uid}-website`}>Leave this field empty</label>
          <input
            id={`${uid}-website`}
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={busy || email.trim() === ""}
            aria-busy={busy}
            className={primaryButton}
          >
            {busy
              ? "Saving…"
              : offer === "alerts"
                ? "Notify me"
                : "Email me this report"}
          </button>
          {!current && (
            <button
              type="button"
              onClick={createLink}
              disabled={busy}
              className={secondaryButton}
            >
              Create a share link
            </button>
          )}
        </div>
        <p className={`text-sm ${secondary}`}>
          We store your email, and the optional details, to send this report and
          to follow up if you asked for a call. We do not sell it. The workload
          numbers in a saved report are public to anyone with its link.
        </p>
      </form>

      <p
        role={message?.kind === "error" ? "alert" : "status"}
        className={`text-sm font-medium ${message ? "" : "sr-only"}`}
      >
        {message?.text}
      </p>
    </section>
  );
}
