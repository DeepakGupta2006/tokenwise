import { describe, expect, it, vi } from "vitest";
import { RestDb } from "../db/rest";
import { buildReportEmail, sendReportEmail } from "../email/resend";
import { MemoryStore } from "../intake/store";
import { saveReport } from "../reports/service";
import { FakeDb, goodLine } from "../test-helpers";
import { LeadSchema } from "./schema";
import { saveLead, type LeadDeps } from "./service";

const NOW = new Date("2026-12-19T10:00:00Z");
const ID = "abcdefghjk";

async function setup(over: Partial<LeadDeps> = {}) {
  const db = new FakeDb();
  const store = new MemoryStore();
  await saveReport({ lines: [goodLine()] }, "ipx", {
    db,
    store: new MemoryStore(),
    newId: () => ID,
    now: () => NOW,
  });
  const send = vi.fn(async () => {});
  const deps: LeadDeps = {
    db,
    store,
    email: { apiKey: "key", from: "Tokenwise <a@b.c>" },
    siteUrl: "https://example.test",
    now: () => NOW,
    send,
    ...over,
  };
  return { db, deps, send };
}
const lead = (over: Record<string, unknown> = {}) => ({
  reportId: ID,
  email: "Dev@Example.com ",
  ...over,
});

describe("lead form validation", () => {
  it("accepts an email alone, trims it and lowercases it", () => {
    const parsed = LeadSchema.parse(lead());
    expect(parsed.email).toBe("dev@example.com");
    expect(parsed.wantsCall).toBe(false);
  });
  it("treats empty optional fields as not given", () => {
    const parsed = LeadSchema.parse(
      lead({ company: "", role: "", spendBand: "" }),
    );
    expect(parsed.company).toBeUndefined();
    expect(parsed.role).toBeUndefined();
  });
  it("rejects a bad email, a long company, an unknown role or band, an extra field, and an unknown report", () => {
    for (const bad of [
      lead({ email: "not-an-email" }),
      lead({ email: "" }),
      lead({ company: "x".repeat(81) }),
      lead({ role: "wizard" }),
      lead({ spendBand: "lots" }),
      lead({ isAdmin: true }),
      lead({ reportId: "nope" }),
    ]) {
      expect(LeadSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe("saving a lead", () => {
  it("stores the lead, emails the report link, and records that it was emailed", async () => {
    const { db, deps, send } = await setup();
    const result = await saveLead(
      lead({ company: "Acme", wantsCall: true }),
      "ip1",
      deps,
    );
    expect(result).toEqual({ ok: true, emailed: true });
    expect(db.tables.leads[0]).toMatchObject({
      report_id: ID,
      email: "dev@example.com",
      company: "Acme",
      wants_call: true,
      emailed: true,
      ip_hash: "ip1",
    });
    expect(send).toHaveBeenCalledTimes(1);
    expect(
      (send.mock.calls[0] as unknown as [unknown, { link: string }])[1].link,
    ).toBe(`https://example.test/r/${ID}`);
  });
  it("keeps the lead when the email cannot be sent, and says so", async () => {
    const { db, deps } = await setup({
      send: async () => {
        throw new Error("resend down");
      },
    });
    expect(await saveLead(lead(), "ip1", deps)).toEqual({
      ok: true,
      emailed: false,
    });
    expect(db.tables.leads[0].emailed).toBe(false);
  });
  it("keeps the lead and sends no email when no email key is set", async () => {
    const { db, deps, send } = await setup({ email: null });
    expect(await saveLead(lead(), "ip1", deps)).toEqual({
      ok: true,
      emailed: false,
    });
    expect(db.tables.leads).toHaveLength(1);
    expect(send).not.toHaveBeenCalled();
  });
  it("stores the report link as a lead only for a report that exists", async () => {
    const { db, deps } = await setup();
    expect(
      await saveLead(lead({ reportId: "zzzzzzzzzz" }), "ip1", deps),
    ).toMatchObject({ ok: false, status: 404 });
    expect(db.tables.leads).toHaveLength(0);
  });
  it("treats a filled-in hidden field as a bot: reports success and stores and sends nothing", async () => {
    const { db, deps, send } = await setup();
    expect(
      await saveLead(lead({ website: "http://spam.example" }), "ip1", deps),
    ).toEqual({ ok: true, emailed: false });
    expect(db.tables.leads).toHaveLength(0);
    expect(send).not.toHaveBeenCalled();
  });
  it("limits each address per hour", async () => {
    const { deps } = await setup({
      limits: { ...limits(), leadsPerIpPerHour: 2 },
    });
    expect((await saveLead(lead({ email: "a@x.io" }), "ip1", deps)).ok).toBe(
      true,
    );
    expect((await saveLead(lead({ email: "b@x.io" }), "ip1", deps)).ok).toBe(
      true,
    );
    expect(
      await saveLead(lead({ email: "c@x.io" }), "ip1", deps),
    ).toMatchObject({ ok: false, status: 429 });
  });
  it("limits how often one email can be used in a day, whatever the address", async () => {
    const { deps } = await setup({
      limits: { ...limits(), leadsPerEmailPerDay: 1 },
    });
    expect((await saveLead(lead(), "ip1", deps)).ok).toBe(true);
    expect(await saveLead(lead(), "ip2", deps)).toMatchObject({
      ok: false,
      status: 429,
    });
  });
  it("stops sending emails at the daily email cap but still keeps the leads", async () => {
    const { db, deps, send } = await setup({
      limits: { ...limits(), emailsPerDay: 1 },
    });
    expect(await saveLead(lead({ email: "a@x.io" }), "ip1", deps)).toEqual({
      ok: true,
      emailed: true,
    });
    expect(await saveLead(lead({ email: "b@x.io" }), "ip2", deps)).toEqual({
      ok: true,
      emailed: false,
    });
    expect(db.tables.leads).toHaveLength(2);
    expect(send).toHaveBeenCalledTimes(1);
  });
  it("switches itself off when the database or store is missing or failing", async () => {
    expect(
      await saveLead(lead(), "ip", (await setup({ db: null })).deps),
    ).toMatchObject({ status: 503 });
    const broken = {
      incrBy: async () => {
        throw new Error("down");
      },
    };
    expect(
      await saveLead(lead(), "ip", (await setup({ store: broken })).deps),
    ).toMatchObject({ status: 503 });
  });
  it("does not repeat what the visitor typed in an error message", async () => {
    const { deps } = await setup();
    const result = await saveLead(
      lead({ role: "secret-text-123" }),
      "ip1",
      deps,
    );
    expect(JSON.stringify(result)).not.toContain("secret-text-123");
  });
});

describe("the email", () => {
  const mail = {
    to: "a@b.c",
    link: "https://example.test/r/abcdefghjk",
    monthlySavings: 1234.5,
    annualSavings: 14814,
    priceAlerts: false,
  };
  it("has the savings in the subject and the link in both versions", () => {
    const built = buildReportEmail(mail);
    expect(built.subject).toContain("$1,235");
    expect(built.text).toContain(mail.link);
    expect(built.html).toContain(mail.link);
  });
  it("does not promise savings when there are almost none", () => {
    expect(buildReportEmail({ ...mail, monthlySavings: 4 }).subject).toBe(
      "Your Tokenwise report",
    );
  });
  it("does not put the visitor email address in the body", () => {
    const built = buildReportEmail(mail);
    expect(built.html).not.toContain("a@b.c");
    expect(built.text).not.toContain("a@b.c");
  });
  it("escapes anything it puts in the html", () => {
    const built = buildReportEmail({
      ...mail,
      link: 'https://x.test/?a="><script>',
    });
    expect(built.html).not.toContain("<script>");
  });
  it("sends one authenticated request to Resend and throws when Resend refuses", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    await sendReportEmail(
      { apiKey: "k", from: "f@x.io" },
      mail,
      fetchImpl as never,
    );
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).Authorization).toBe(
      "Bearer k",
    );
    expect(JSON.parse(init.body as string).to).toEqual(["a@b.c"]);
    const refusing = vi.fn(async () => new Response("{}", { status: 403 }));
    await expect(
      sendReportEmail({ apiKey: "k", from: "f" }, mail, refusing as never),
    ).rejects.toThrow("403");
  });
});

describe("database client", () => {
  it("inserts with the service key and no copy of the response body in errors", async () => {
    const fetchImpl = vi.fn(async () => new Response("", { status: 201 }));
    await new RestDb(
      "https://p.supabase.co/",
      "svc",
      fetchImpl as never,
    ).insert("leads", { a: 1 });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://p.supabase.co/rest/v1/leads");
    expect((init.headers as Record<string, string>).apikey).toBe("svc");
    expect((init.headers as Record<string, string>).Prefer).toBe(
      "return=minimal",
    );
    const bad = vi.fn(
      async () => new Response("row with secret@x.io", { status: 400 }),
    );
    await expect(
      new RestDb("https://p.supabase.co", "svc", bad as never).insert(
        "leads",
        {},
      ),
    ).rejects.toThrow(/400$/);
  });
  it("puts the reason in the error, but only the code and message", async () => {
    const refused = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            code: "PGRST205",
            message: "Could not find the table",
            details: "row with secret@x.io",
          }),
          { status: 404 },
        ),
    );
    const error = await new RestDb(
      "https://p.supabase.co",
      "svc",
      refused as never,
    )
      .insert("reports", {})
      .catch((e: Error) => e);
    expect((error as Error).message).toContain(
      "404 (PGRST205: Could not find the table)",
    );
    expect((error as Error).message).not.toContain("secret@x.io");
  });
  it("sends the newer secret keys in the apikey header only, and old JWT keys as a Bearer token too", async () => {
    const ok = vi.fn(async () => new Response("", { status: 201 }));
    await new RestDb(
      "https://p.supabase.co",
      "sb_secret_abc",
      ok as never,
    ).insert("t", {});
    await new RestDb(
      "https://p.supabase.co",
      "eyJabc.def.ghi",
      ok as never,
    ).insert("t", {});
    const first = (ok.mock.calls[0] as unknown as [string, RequestInit])[1]
      .headers as Record<string, string>;
    const second = (ok.mock.calls[1] as unknown as [string, RequestInit])[1]
      .headers as Record<string, string>;
    expect(first.Authorization).toBeUndefined();
    expect(second.Authorization).toBe("Bearer eyJabc.def.ghi");
  });
  it("uses only the project address, even if a path was pasted after it", async () => {
    const ok = vi.fn(async () => new Response("", { status: 201 }));
    for (const url of [
      "https://p.supabase.co/rest/v1/",
      "https://p.supabase.co/rest/v1",
      "https://p.supabase.co/",
    ]) {
      await new RestDb(url, "svc", ok as never).insert("reports", {});
    }
    for (const call of ok.mock.calls) {
      expect((call as unknown as [string])[0]).toBe(
        "https://p.supabase.co/rest/v1/reports",
      );
    }
  });
  it("reads one row by exact match, and returns null when there is none", async () => {
    const found = vi.fn(
      async () => new Response('[{"id":"x"}]', { status: 200 }),
    );
    expect(
      await new RestDb(
        "https://p.supabase.co",
        "svc",
        found as never,
      ).selectOne("reports", "id", "x", "id"),
    ).toEqual({ id: "x" });
    expect((found.mock.calls[0] as unknown as [string])[0]).toContain(
      "id=eq.x",
    );
    const none = vi.fn(async () => new Response("[]", { status: 200 }));
    expect(
      await new RestDb("https://p.supabase.co", "svc", none as never).selectOne(
        "reports",
        "id",
        "y",
        "id",
      ),
    ).toBeNull();
  });
});

function limits() {
  return {
    reportsPerIpPerHour: 10,
    reportsPerIpPerDay: 30,
    reportsPerDay: 500,
    leadsPerIpPerHour: 5,
    leadsPerIpPerDay: 10,
    leadsPerEmailPerDay: 3,
    emailsPerDay: 80,
  };
}
