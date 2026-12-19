// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AccountContent } from "./account-view";
const state = vi.hoisted(() => ({ api: { read: vi.fn() } }));
vi.mock("@/lib/store-context", () => ({
  useStore: () => ({ api: state.api }),
}));
const data = {
  id: "one",
  server_time: "2026-12-03T12:00:00Z",
  access_expires_at: "2026-12-03T12:00:02Z",
  login: "synthetic@example.test",
  password: "SYNTHETIC-PASSWORD",
  profile: "1",
  enable_inbox: false,
  enable_otp: false,
  login_steps: [],
};
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  state.api.read.mockReset();
});
it("scrubs credentials and aborts requests at the local server-bound deadline even offline", async () => {
  vi.useFakeTimers();
  let now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  state.api.read
    .mockResolvedValueOnce({ data })
    .mockReturnValue(new Promise(() => {}));
  await act(async () => {
    render(<AccountContent checkoutId="one" />);
  });
  expect(screen.getByText("SYNTHETIC-PASSWORD")).toBeTruthy();
  const signal = state.api.read.mock.calls[0][1];
  now = 2100;
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2250);
  });
  expect(screen.queryByText("SYNTHETIC-PASSWORD")).toBeNull();
  expect(signal.aborted).toBe(true);
  expect(state.api.read).toHaveBeenCalledTimes(1);
});
it("renders configured profile metadata per title and never renders raw metadata", async () => {
  state.api.read
    .mockResolvedValueOnce({
      data: {
        ...data,
        access_expires_at: "2026-12-03T12:10:00Z",
        metadata: "DO-NOT-SHOW-RAW",
        profile_metadata: [
          { title: "PIN", value: "1234" },
          { title: "Hilang", value: "-" },
        ],
      },
    })
    .mockReturnValue(new Promise(() => {}));
  await act(async () => {
    render(<AccountContent checkoutId="one" />);
  });
  expect(screen.getByText("PIN:").closest("p")?.textContent).toBe("PIN: 1234");
  expect(screen.getByText("Hilang:").closest("p")?.textContent).toBe(
    "Hilang: -",
  );
  expect(screen.queryByText(/DO-NOT-SHOW-RAW/)).toBeNull();
  expect(screen.queryByText("Metadata produk")).toBeNull();
});
it("does not resurrect a delayed account response after navigating away", async () => {
  let complete!: (v: unknown) => void;
  state.api.read.mockReturnValue(
    new Promise((resolve) => {
      complete = resolve;
    }),
  );
  const view = render(<AccountContent checkoutId="one" />);
  const signal = state.api.read.mock.calls[0][1];
  view.unmount();
  await act(async () => complete({ data }));
  expect(signal.aborted).toBe(true);
  expect(screen.queryByText("SYNTHETIC-PASSWORD")).toBeNull();
});
