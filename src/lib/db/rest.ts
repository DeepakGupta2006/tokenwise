/**
 * A very small client for Supabase's REST API (PostgREST). We only need two things: add a row and read one row.
 * Using plain fetch keeps the dependency list short and lets tests pass in a fake fetch.
 * The key is the SERVICE key, so this file must only ever be imported by server code.
 */
export interface Db {
  insert(table: string, row: Record<string, unknown>): Promise<void>;
  selectOne<T>(
    table: string,
    column: string,
    value: string,
    columns: string,
  ): Promise<T | null>;
}

/**
 * Supabase's error code and message (for example PGRST205: table not found), so a problem can be fixed from the log.
 * Only those two fields are used and the message is cut short. The rest of the body is never copied.
 */
async function reason(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      code?: unknown;
      message?: unknown;
    };
    const code = typeof body.code === "string" ? body.code.slice(0, 20) : "";
    const message =
      typeof body.message === "string" ? body.message.slice(0, 160) : "";
    return code || message
      ? ` (${[code, message].filter(Boolean).join(": ")})`
      : "";
  } catch {
    return "";
  }
}

export class RestDb implements Db {
  constructor(
    private url: string,
    private key: string,
    private fetchImpl: typeof fetch = fetch,
  ) {}

  private headers(): Record<string, string> {
    const headers: Record<string, string> = {
      apikey: this.key,
      "Content-Type": "application/json",
    };
    // The older service_role key is a JWT and is also sent as a Bearer token. The newer sb_secret_ keys are not
    // JWTs, so Supabase wants them in the apikey header only.
    if (this.key.startsWith("eyJ"))
      headers.Authorization = `Bearer ${this.key}`;
    return headers;
  }

  private base(table: string) {
    return `${this.origin()}/rest/v1/${encodeURIComponent(table)}`;
  }

  /** Only the address of the project is used. A pasted "/rest/v1" or dashboard path is ignored. */
  private origin(): string {
    try {
      return new URL(this.url.trim()).origin;
    } catch {
      return this.url.trim().replace(/\/+$/, "");
    }
  }

  async insert(table: string, row: Record<string, unknown>): Promise<void> {
    const response = await this.fetchImpl(this.base(table), {
      method: "POST",
      headers: { ...this.headers(), Prefer: "return=minimal" },
      body: JSON.stringify(row),
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok)
      throw new Error(
        `Database insert into ${table} answered ${response.status}${await reason(response)}`,
      );
  }

  async selectOne<T>(
    table: string,
    column: string,
    value: string,
    columns: string,
  ): Promise<T | null> {
    const query = `select=${encodeURIComponent(columns)}&${encodeURIComponent(column)}=eq.${encodeURIComponent(value)}&limit=1`;
    const response = await this.fetchImpl(`${this.base(table)}?${query}`, {
      method: "GET",
      headers: this.headers(),
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok)
      throw new Error(
        `Database read from ${table} answered ${response.status}${await reason(response)}`,
      );
    const rows = (await response.json()) as T[];
    return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
  }
}

/** Null when the database is not configured, so saving switches itself off instead of crashing. */
export function getDb(
  env: Record<string, string | undefined> = process.env,
): Db | null {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_KEY;
  return url && key ? new RestDb(url, key) : null;
}
