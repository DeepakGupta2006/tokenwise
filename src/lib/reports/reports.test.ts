import { describe, expect, it } from "vitest";
import { MemoryStore } from "../intake/store";
import { FakeDb, goodLine } from "../test-helpers";
import { analyzeForm } from "../workload/analyzeForm";
import { isReportId, newReportId } from "./id";
import { offerFor } from "./offer";
import { buildReport, toPublicReport } from "./report";
import { loadPublicReport, saveReport, type ReportDeps } from "./service";

const NOW = new Date("2026-12-19T10:00:00Z");
const setup = (over: Partial<ReportDeps> = {}) => {
  const db = new FakeDb();
  const deps: ReportDeps = {
    db,
    store: new MemoryStore(),
    newId: () => "abcdefghjk",
    now: () => NOW,
    ...over,
  };
  return { db, deps };
};
const BODY = { lines: [goodLine()] };

describe("report ids", () => {
  it("makes 10 characters that pass the check, and no two the same", () => {
    const ids = new Set(Array.from({ length: 500 }, newReportId));
    expect(ids.size).toBe(500);
    for (const id of ids) expect(isReportId(id)).toBe(true);
  });
  it("rejects anything we could not have made", () => {
    for (const bad of [
      "",
      "short",
      "ABCDEFGHJK",
      "abcdefghj0",
      "abc'; drop--",
      "abcdefghjkm",
      42,
      null,
    ]) {
      expect(isReportId(bad)).toBe(false);
    }
  });
});

describe("building a report", () => {
  it("runs the engine on the server and keeps the lines and the numbers", () => {
    const built = buildReport([goodLine()], "abcdefghjk");
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const direct = analyzeForm([goodLine()]).result!;
    expect(built.row.monthly_savings).toBeCloseTo(
      direct.totals.monthlySavings,
      6,
    );
    expect(built.row.annual_savings).toBeCloseTo(
      direct.totals.monthlySavings * 12,
      4,
    );
    expect(built.row.inputs[0].requestsPerMonth).toBe(50000);
  });
  it("refuses a line with a bad value", () => {
    expect(buildReport([goodLine({ requests: "-5" })], "abcdefghjk").ok).toBe(
      false,
    );
  });
  it("refuses a workload that costs nothing", () => {
    expect(buildReport([goodLine({ requests: "0" })], "abcdefghjk").ok).toBe(
      false,
    );
  });
});

describe("public view", () => {
  it("keeps only models, volumes and savings, whatever else the row holds", () => {
    const built = buildReport([goodLine()], "abcdefghjk");
    if (!built.ok) throw new Error("setup");
    const row = {
      ...built.row,
      created_at: "2026-12-19T10:00:00Z",
      email: "secret@example.com",
      company: "Acme",
    };
    const publicView = toPublicReport(row)!;
    const text = JSON.stringify(publicView);
    expect(text).not.toContain("secret@example.com");
    expect(text).not.toContain("Acme");
    expect(publicView.monthlySavings).toBeGreaterThan(0);
  });
  it("returns null for rows that are not reports", () => {
    expect(toPublicReport(null)).toBeNull();
    expect(toPublicReport({ id: "x" })).toBeNull();
    expect(
      toPublicReport({
        id: "x",
        inputs: [],
        result: { lines: [], totals: { monthlySavings: "a" } },
      }),
    ).toBeNull();
  });
});

describe("saving a report", () => {
  it("stores the row and returns its id", async () => {
    const { db, deps } = setup();
    const result = await saveReport(BODY, "ip1", deps);
    expect(result).toEqual({ ok: true, id: "abcdefghjk" });
    expect(db.tables.reports).toHaveLength(1);
    expect(db.tables.reports[0].id).toBe("abcdefghjk");
  });
  it("never stores an email or company on a report", async () => {
    const { db, deps } = setup();
    await saveReport(BODY, "ip1", deps);
    expect(Object.keys(db.tables.reports[0])).not.toContain("email");
    expect(Object.keys(db.tables.reports[0])).not.toContain("company");
  });
  it("ignores any numbers the browser claims: only the lines are used", async () => {
    const { db, deps } = setup();
    const result = await saveReport(
      { lines: [goodLine()], monthlySavings: 999999 },
      "ip1",
      deps,
    );
    expect(result.ok).toBe(false); // extra fields are refused
    expect(db.tables.reports).toHaveLength(0);
  });
  it("refuses bad lines with a clear message and stores nothing", async () => {
    const { db, deps } = setup();
    const result = await saveReport(
      { lines: [goodLine({ modelId: "made-up" })] },
      "ip1",
      deps,
    );
    expect(result).toMatchObject({
      ok: false,
      status: 422,
      code: "invalid_lines",
    });
    expect(db.tables.reports).toHaveLength(0);
  });
  it("refuses more than 10 lines and an empty list", async () => {
    const { deps } = setup();
    expect((await saveReport({ lines: [] }, "ip1", deps)).ok).toBe(false);
    const eleven = Array.from({ length: 11 }, (_, i) =>
      goodLine({ id: `l${i}` }),
    );
    expect((await saveReport({ lines: eleven }, "ip1", deps)).ok).toBe(false);
  });
  it("limits each address per hour, and does not affect other addresses", async () => {
    const { deps } = setup({ limits: { ...limits(), reportsPerIpPerHour: 2 } });
    expect((await saveReport(BODY, "ip1", deps)).ok).toBe(true);
    expect((await saveReport(BODY, "ip1", deps)).ok).toBe(true);
    expect(await saveReport(BODY, "ip1", deps)).toMatchObject({
      ok: false,
      status: 429,
    });
    expect((await saveReport(BODY, "ip2", deps)).ok).toBe(true);
  });
  it("stops everyone at the daily total", async () => {
    const { deps } = setup({ limits: { ...limits(), reportsPerDay: 1 } });
    expect((await saveReport(BODY, "ip1", deps)).ok).toBe(true);
    expect(await saveReport(BODY, "ip2", deps)).toMatchObject({
      ok: false,
      status: 429,
    });
  });
  it("switches itself off when the database or the counter store is missing, or the store fails", async () => {
    expect(
      await saveReport(BODY, "ip", setup({ db: null }).deps),
    ).toMatchObject({ status: 503 });
    expect(
      await saveReport(BODY, "ip", setup({ store: null }).deps),
    ).toMatchObject({ status: 503 });
    const broken = {
      incrBy: async () => {
        throw new Error("down");
      },
    };
    expect(
      await saveReport(BODY, "ip", setup({ store: broken }).deps),
    ).toMatchObject({ status: 503 });
  });
  it("says so when the database refuses the insert", async () => {
    const { db, deps } = setup();
    db.failInsert = "reports";
    expect(await saveReport(BODY, "ip1", deps)).toMatchObject({
      ok: false,
      status: 502,
      code: "db_error",
    });
  });
});

describe("loading a public report", () => {
  it("finds a saved report, and returns null for unknown ids, bad ids and database errors", async () => {
    const { db, deps } = setup();
    await saveReport(BODY, "ip1", deps);
    expect(
      (await loadPublicReport("abcdefghjk", db))?.monthlySavings,
    ).toBeGreaterThan(0);
    expect(await loadPublicReport("zzzzzzzzzz", db)).toBeNull();
    expect(await loadPublicReport("x'; drop table reports;--", db)).toBeNull();
    db.failSelect = true;
    expect(await loadPublicReport("abcdefghjk", db)).toBeNull();
    expect(await loadPublicReport("abcdefghjk", null)).toBeNull();
  });
});

describe("what we offer next to a report", () => {
  const result = (over: Record<string, unknown>) =>
    ({
      alreadyEfficient: false,
      suggestMeterlineCall: false,
      totals: { monthlySavings: 200 },
      ...over,
    }) as never;
  it("offers a call for large savings", () =>
    expect(offerFor(result({ suggestMeterlineCall: true }))).toBe("call"));
  it("offers price alerts, not invented savings, when already efficient", () =>
    expect(offerFor(result({ alreadyEfficient: true }))).toBe("alerts"));
  it("offers price alerts when nothing can be saved", () =>
    expect(offerFor(result({ totals: { monthlySavings: 0 } }))).toBe("alerts"));
  it("offers a plain save in between", () =>
    expect(offerFor(result({}))).toBe("save"));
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
