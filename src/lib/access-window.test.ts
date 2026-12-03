import { expect, it } from "vitest";
import { AccessWindow } from "./access-window";
it("fails closed and scrubs an existing account on an invalid server deadline", () => {
  const window = new AccessWindow<{ password: string }>(() => 0);
  const first = window.start("2026-12-03T12:00:00Z", "2026-12-03T12:10:00Z");
  window.accept(first, { password: "synthetic" });
  expect(() => window.start("2026-12-03T12:00:00Z", "invalid")).toThrow();
  expect(window.read()).toBeUndefined();
});
it("clears credentials at the fixed deadline and rejects a delayed response", () => {
  let now = 0;
  const window = new AccessWindow<{ password: string }>(() => now);
  const first = window.start("2026-12-03T12:00:00Z", "2026-12-03T12:10:00Z");
  expect(window.accept(first, { password: "synthetic-secret" })).toBe(true);
  now = 600001;
  expect(window.read()).toBeUndefined();
  expect(window.accept(first, { password: "late-secret" })).toBe(false);
});
it("does not extend a shorter deadline on refresh or accept an abandoned generation", () => {
  let now = 0;
  const window = new AccessWindow<{ login: string }>(() => now);
  const first = window.start("2026-12-03T12:00:00Z", "2026-12-03T12:06:00Z");
  window.accept(first, { login: "synthetic" });
  now = 240000;
  const second = window.start("2026-12-03T12:04:00Z", "2026-12-03T12:14:00Z");
  expect(window.remaining()).toBe(120000);
  expect(window.accept(first, { login: "stale" })).toBe(false);
  expect(window.accept(second, { login: "fresh" })).toBe(true);
  window.clear();
  expect(window.read()).toBeUndefined();
  expect(window.accept(second, { login: "resurrect" })).toBe(false);
});
