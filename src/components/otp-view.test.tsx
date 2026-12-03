// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { OTPContent } from "./otp-view";
const state = vi.hoisted(() => ({ api: { read: vi.fn(), mutate: vi.fn() } }));
vi.mock("@/lib/store-context", () => ({
  useStore: () => ({ api: state.api }),
}));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  state.api.read.mockReset();
  state.api.mutate.mockReset();
});
it("hides a time-based code at rollover when the fresh server request fails", async () => {
  vi.useFakeTimers();
  let now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  state.api.read
    .mockResolvedValueOnce({
      data: { ...data, otp_type: "totp", period_end: "2026-12-03T12:00:02Z" },
    })
    .mockRejectedValue(Error("synthetic offline"));
  await act(async () => {
    render(<OTPContent id="one" live={() => true} />);
  });
  expect(screen.getByText("755224")).toBeTruthy();
  now = 2200;
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2200);
  });
  expect(screen.queryByText("755224")).toBeNull();
  expect(state.api.read).toHaveBeenCalledTimes(2);
});
const data = {
  id: "one",
  server_time: "2026-12-03T12:00:00Z",
  access_expires_at: "2026-12-03T12:10:00Z",
  otp_type: "hotp",
  code: "755224",
};
it("aborts the in-flight HOTP copy when leaving the sensitive view", async () => {
  state.api.read.mockResolvedValue({ data });
  state.api.mutate.mockReturnValue(new Promise(() => {}));
  const view = render(<OTPContent id="one" live={() => true} />);
  await screen.findByText("755224");
  fireEvent.click(screen.getByRole("button", { name: "Salin OTP" }));
  const options = state.api.mutate.mock.calls[0][2];
  view.unmount();
  expect(options?.signal.aborted).toBe(true);
});
it("replays the same HOTP operation after clipboard failure and retains its result", async () => {
  state.api.read.mockResolvedValue({ data });
  state.api.mutate.mockResolvedValue({ data });
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn().mockRejectedValue(Error("clipboard denied")) },
  });
  render(<OTPContent id="one" live={() => true} />);
  await screen.findByText("755224");
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "Salin OTP" })),
  );
  await screen.findByText(/Clipboard gagal/);
  await act(async () =>
    fireEvent.click(
      screen.getByRole("button", {
        name: "Salin ulang operasi yang sama",
      }),
    ),
  );
  expect(state.api.mutate.mock.calls[0][1]).toEqual(
    state.api.mutate.mock.calls[1][1],
  );
  expect(screen.getByText("755224")).toBeTruthy();
});
