import { expect, it } from "vitest";
import { Purchase, purchaseScreen } from "./purchase";
const data = {
  id: "checkout",
  snapshot: {
    version: 1,
    listing_id: "1",
    product_variant_id: "1",
    name: "Synthetic",
    variant_name: "Hour",
    base_price: 7000,
    principal: 5900,
    duration: 3_600_000,
    rules: [],
    promo: null,
  },
  customer_name: "Synthetic",
  support_reference: "ref",
  payment_state: "pending",
  payment_phase: "pending",
  fulfillment_state: "none",
  principal: 5900,
  unique_code: 37,
  total: 5937,
  qris_payload: "SYNTHETIC-QR",
  merchant_name: "Fixture",
  expires_at: "2026-12-03T12:05:00Z",
  checking_ends_at: "2026-12-03T12:07:00Z",
  server_time: "2026-12-03T12:00:00Z",
  whatsapp: "+628123456789",
  access: { state: "unavailable" },
};
it("defaults legacy checkout windows to 10 minutes and accepts configured minutes", () => {
  expect(Purchase.parse(data).access_window_minutes).toBe(10);
  expect(
    Purchase.parse({ ...data, access_window_minutes: 30 })
      .access_window_minutes,
  ).toBe(30);
  expect(() => Purchase.parse({ ...data, access_window_minutes: 0 })).toThrow();
});
it("separates paid money from ready/failed/unknown fulfillment and access states", () => {
  const p = Purchase.parse(data);
  expect(p.total).toBe(5937);
  expect(purchaseScreen(p)).toBe("payment");
  expect(
    purchaseScreen({
      ...p,
      payment_state: "creation_failed",
      payment_phase: "creation_failed",
    }),
  ).toBe("support");
  expect(
    purchaseScreen({
      ...p,
      payment_state: "succeeded",
      fulfillment_state: "failed",
    }),
  ).toBe("support");
  expect(
    purchaseScreen({
      ...p,
      payment_state: "succeeded",
      fulfillment_state: "unknown",
    }),
  ).toBe("support");
  expect(
    purchaseScreen({
      ...p,
      payment_state: "succeeded",
      fulfillment_state: "ready",
      access: { state: "unopened" },
    }),
  ).toBe("preview");
  expect(
    purchaseScreen({
      ...p,
      payment_state: "succeeded",
      fulfillment_state: "ready",
      access: { state: "open" },
    }),
  ).toBe("account");
  expect(
    purchaseScreen({
      ...p,
      payment_state: "succeeded",
      fulfillment_state: "ready",
      access: { state: "expired" },
    }),
  ).toBe("support");
});
