import type { Db } from "./db/rest";
import type { FormLine } from "./workload/schema";

/** An in-memory database for tests. It remembers every row so a test can look at what was stored. */
export class FakeDb implements Db {
  tables: Record<string, Record<string, unknown>[]> = {
    reports: [],
    leads: [],
  };
  failInsert: string | null = null;
  failSelect = false;

  async insert(table: string, row: Record<string, unknown>) {
    if (this.failInsert === table) throw new Error("insert failed");
    this.tables[table].push(row);
  }
  async selectOne<T>(
    table: string,
    column: string,
    value: string,
  ): Promise<T | null> {
    if (this.failSelect) throw new Error("select failed");
    return (
      (this.tables[table].find((r) => r[column] === value) as T | undefined) ??
      null
    );
  }
}

export const goodLine = (over: Partial<FormLine> = {}): FormLine => ({
  id: "a1",
  modelId: "openai-gpt-6-3-astra",
  requests: "50000",
  inputTokens: "1500",
  outputTokens: "400",
  task: "chat",
  quality: "good_enough",
  cachedPct: "50",
  batchPct: "0",
  ...over,
});
