import { z } from "zod";
import { Sale } from "./catalog";
import type { PortalClient } from "./client";
export const Purchase = z.object({
  id: z.string(),
  snapshot: Sale,
  customer_name: z.string(),
  support_reference: z.string(),
  payment_state: z.string(),
  payment_phase: z.string(),
  fulfillment_state: z.string(),
  principal: z.number().int().safe(),
  unique_code: z.number().nullable(),
  total: z.number().int().safe().nullable(),
  qris_payload: z.string().nullish(),
  merchant_name: z.string().nullable(),
  expires_at: z.string().nullable(),
  checking_ends_at: z.string().nullable(),
  server_time: z.string(),
  ap_id: z.string().optional(),
  whatsapp: z.string(),
  access_window_minutes: z.number().int().min(1).max(1440).default(10),
  access: z.object({
    state: z.string(),
    access_expires_at: z.string().optional(),
  }),
});
export type PurchaseView = z.infer<typeof Purchase>;
export async function readPurchase(
  api: PortalClient,
  id: string,
  signal?: AbortSignal,
) {
  const result = await api.read<{ data: unknown }>(
    `/checkouts/${encodeURIComponent(id)}`,
    signal,
  );
  return Purchase.parse(result.data);
}
export async function activePurchase(api: PortalClient, signal?: AbortSignal) {
  const result = await api.read<{ data: unknown }>("/checkouts/active", signal);
  return result.data ? Purchase.parse(result.data) : null;
}
export function purchaseScreen(
  p: PurchaseView,
): "payment" | "preview" | "account" | "support" {
  if (p.fulfillment_state === "ready")
    return p.access.state === "open"
      ? "account"
      : p.access.state === "unopened"
        ? "preview"
        : "support";
  if (
    ["failed", "unknown"].includes(p.fulfillment_state) ||
    ["failed", "creation_failed", "expired", "unknown"].includes(
      p.payment_state,
    ) ||
    p.payment_phase === "unknown"
  )
    return "support";
  return "payment";
}
