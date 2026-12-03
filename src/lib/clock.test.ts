import { expect, it } from "vitest";
import { ServerClock } from "./clock";
it("bounds deadlines by server time plus monotonic elapsed, never client wall clock", () => {
  let elapsed = 100;
  const clock = new ServerClock(() => elapsed);
  clock.observe("2026-12-03T12:00:00Z");
  expect(clock.remaining("2026-12-03T12:10:00Z")).toBe(600000);
  elapsed += 240000;
  expect(clock.remaining("2026-12-03T12:10:00Z")).toBe(360000);
  elapsed += 360001;
  expect(clock.remaining("2026-12-03T12:10:00Z")).toBe(0);
});
it("counts response latency conservatively instead of extending a saved deadline", () => {
  let elapsed = 0;
  const clock = new ServerClock(() => elapsed);
  const requested = elapsed;
  elapsed = 5000;
  clock.observe("2026-12-03T12:00:00Z", requested);
  expect(clock.remaining("2026-12-03T12:00:04Z")).toBe(0);
});
