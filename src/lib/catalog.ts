import { z } from "zod";
import type { PortalClient } from "./client";
export const ColorTheme = z.enum([
  "ocean",
  "indigo",
  "emerald",
  "amber",
  "rose",
  "graphite",
]);
export type ColorTheme = z.infer<typeof ColorTheme>;
export const Config = z.object({
  brand_name: z.string(),
  whatsapp: z.string(),
  theme: z.enum(["light", "dark"]),
  color_theme: ColorTheme.default("ocean"),
  sales_enabled: z.boolean(),
  logo_url: z.string().nullable(),
  configured: z.boolean(),
});
export type PortalConfig = z.infer<typeof Config>;
export async function getConfig(client: PortalClient, signal?: AbortSignal) {
  const result = await client.read<{ data: unknown }>("/config", signal);
  return Config.parse(result.data);
}
const Money = z.number().int().nonnegative().safe();
export const Item = z.object({
  id: z.string(),
  name: z.string(),
  variant_name: z.string(),
  base_price: Money,
  duration: z.number().nonnegative(),
  image_url: z.string().nullable(),
  available: z.boolean(),
  rules: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
});
export type Listing = z.infer<typeof Item>;
export const Sale = z.object({
  version: z.number(),
  listing_id: z.string(),
  product_variant_id: z.string(),
  name: z.string(),
  variant_name: z.string(),
  base_price: Money,
  principal: Money,
  duration: z.number(),
  rules: z.array(z.string()).default([]),
  promo: z
    .object({
      id: z.string(),
      code: z.string(),
      discount_type: z.string(),
      discount_value: Money,
    })
    .nullable(),
});
export const Quote = Sale.extend({
  quote_hash: z.string(),
  available: z.boolean(),
});
export type PriceQuote = z.infer<typeof Quote>;
export async function getCatalog(
  client: PortalClient,
  page: number,
  signal?: AbortSignal,
) {
  const response = await client.read<{
    data: unknown[];
    meta: { totalPages: number };
  }>(`/catalog?page=${page}&limit=20`, signal);
  return {
    items: z.array(Item).parse(response.data),
    pages: response.meta.totalPages,
  };
}
export async function getListing(
  client: PortalClient,
  id: string,
  signal?: AbortSignal,
) {
  const response = await client.read<{ data: unknown }>(
    `/listings/${encodeURIComponent(id)}`,
    signal,
  );
  return Item.parse(response.data);
}
export async function getQuote(
  client: PortalClient,
  id: string,
  promo: string,
  signal?: AbortSignal,
) {
  const response = await client.mutate<{ data: unknown }>(
    "/quote",
    { listing_id: id, promo_code: promo },
    { signal },
  );
  return Quote.parse(response.data);
}
export const rupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
const MS_PER_DAY = 86_400_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_MINUTE = 60_000;
export const durationLabel = (milliseconds: number): string | null => {
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) return null;
  return milliseconds % MS_PER_DAY === 0
    ? `${milliseconds / MS_PER_DAY} hari`
    : milliseconds % MS_PER_HOUR === 0
      ? `${milliseconds / MS_PER_HOUR} jam`
      : `${Math.ceil(milliseconds / MS_PER_MINUTE)} menit`;
};
