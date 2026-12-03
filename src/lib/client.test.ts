import { describe, it, expect, vi } from "vitest";
import { BrowserSession, PortalClient, PortalError } from "./client";
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
describe("anonymous browser boundary", () => {
  it("does not declare initialization ready when the browser cannot send the installed cookie", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrf_token: "synthetic" } }))
      .mockResolvedValueOnce(
        json({ error: { code: "browser_required" } }, 401),
      );
    const session = new BrowserSession(fetcher, {
      request: async (_name, run) => run(),
    });
    const api = new PortalClient("shop", session, fetcher);
    await expect(api.initialize()).rejects.toMatchObject({
      code: "browser_required",
    });
  });
  it("binds the browser fetch receiver rather than the client instance", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = async function (this: unknown) {
      if (this !== globalThis) throw new TypeError("Illegal invocation");
      return json({ data: [] });
    };
    try {
      const api = new PortalClient("shop");
      await expect(api.read("/catalog")).resolves.toEqual({ data: [] });
    } finally {
      globalThis.fetch = original;
    }
  });
  it("coalesces bootstrap and sends only same-origin credentials/CSRF for mutation", async () => {
    const request = vi.fn(async (_name: string, run: () => Promise<string>) =>
      run(),
    );
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrf_token: "synthetic-csrf" } }))
      .mockResolvedValue(json({ data: { available: true } }));
    const session = new BrowserSession(fetch, { request });
    const api = new PortalClient("synthetic-shop", session, fetch);
    await Promise.all([
      session.bootstrap("synthetic-shop"),
      session.bootstrap("synthetic-shop"),
    ]);
    expect(request).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledTimes(1);
    await api.mutate("/quote", { listing_id: "9007199254740993" });
    const [url, init] = fetch.mock.calls[1];
    expect(url).toBe("/_portal-api/v1/portals/synthetic-shop/quote");
    expect(init).toMatchObject({
      credentials: "same-origin",
      cache: "no-store",
      headers: { "X-CSRF-Token": "synthetic-csrf" },
    });
  });
  it("allows catalog reads but denies mutations on unsupported browsers", async () => {
    const fetch = vi.fn().mockResolvedValue(json({ data: [] }));
    const api = new PortalClient(
      "shop",
      new BrowserSession(fetch, null),
      fetch,
    );
    await api.read("/catalog");
    await expect(
      api.mutate("/claims", { transaction_id: "AP-synthetic" }),
    ).rejects.toMatchObject({ code: "browser_unsupported" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("releases failed bootstrap flight and retries under the origin-wide lock", async () => {
    const request = vi.fn(async (_name: string, run: () => Promise<string>) =>
      run(),
    );
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error("response lost"))
      .mockResolvedValue(json({ data: { csrf_token: "after-cookie" } }));
    const session = new BrowserSession(fetch, { request });
    await expect(session.bootstrap("shop")).rejects.toThrow();
    await expect(session.bootstrap("shop")).resolves.toBe("after-cookie");
    expect(request.mock.calls.map((c) => c[0])).toEqual([
      "atlas-portal-bootstrap",
      "atlas-portal-bootstrap",
    ]);
  });
  it("does not retry a create intent on failure or expose server messages", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrf_token: "csrf" } }))
      .mockResolvedValue(
        json(
          {
            error: {
              code: "checkout_temporarily_unavailable",
              message: "DO-NOT-DISPLAY",
              support_reference: "synthetic-ref",
            },
          },
          503,
        ),
      );
    const session = new BrowserSession(fetch, {
      request: async (_name, run) => run(),
    });
    const api = new PortalClient("shop", session, fetch);
    const error = await api
      .mutate("/checkouts", { listing_id: "1" }, { idempotencyKey: "intent" })
      .catch((e) => e);
    expect(error).toBeInstanceOf(PortalError);
    if (!(error instanceof PortalError)) throw error;
    expect(error.message).not.toContain("DO-NOT-DISPLAY");
    expect(error.reference).toBe("synthetic-ref");
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
