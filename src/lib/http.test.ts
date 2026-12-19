import { describe, expect, it } from "vitest";
import { SAVE_LIMITS, saveLimits } from "./abuse/rate";
import { ipHashOf, readJson, siteUrlFor } from "./http";

const req = (body: string, headers: Record<string, string> = {}) =>
  new Request("https://site.test/api/x", { method: "POST", body, headers });

describe("request helpers", () => {
  it("hashes the address and never returns it", () => {
    const hash = ipHashOf(
      req("{}", { "x-forwarded-for": "203.0.113.9, 10.0.0.1" }),
    );
    expect(hash).toMatch(/^[0-9a-f]{16}$/);
    expect(hash).not.toContain("203");
  });
  it("reads small JSON and refuses other sites, big bodies and non-JSON", async () => {
    expect(await readJson(req('{"a":1}'), 100)).toEqual({ body: { a: 1 } });
    expect(
      "response" in
        (await readJson(req("{}", { "sec-fetch-site": "cross-site" }), 100)),
    ).toBe(true);
    expect("response" in (await readJson(req("x".repeat(200)), 100))).toBe(
      true,
    );
    expect("response" in (await readJson(req("not json"), 100))).toBe(true);
  });
  it("builds public links from the configured site address, or from the request", () => {
    expect(
      siteUrlFor(req("{}"), {
        NEXT_PUBLIC_SITE_URL: "https://tokenwise.test/",
      }),
    ).toBe("https://tokenwise.test");
    expect(siteUrlFor(req("{}"), {})).toBe("https://site.test");
    expect(
      siteUrlFor(req("{}"), { NEXT_PUBLIC_SITE_URL: "javascript:alert(1)" }),
    ).toBe("https://site.test");
  });

  it("keeps the real limits in production and loosens only the per-address limits elsewhere", () => {
    expect(saveLimits({ NODE_ENV: "production" })).toEqual({ ...SAVE_LIMITS });
    const dev = saveLimits({ NODE_ENV: "development" });
    expect(dev.reportsPerIpPerHour).toBeGreaterThan(
      SAVE_LIMITS.reportsPerIpPerHour,
    );
    expect(dev.emailsPerDay).toBe(SAVE_LIMITS.emailsPerDay);
    expect(dev.reportsPerDay).toBe(SAVE_LIMITS.reportsPerDay);
  });
});
