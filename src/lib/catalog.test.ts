import { expect, it } from "vitest";
import { Config, Item, Quote, durationLabel } from "./catalog";
it("formats millisecond variant durations and hides zero", () => {
  expect(durationLabel(86_400_000)).toBe("1 hari");
  expect(durationLabel(2_592_000_000)).toBe("30 hari");
  expect(durationLabel(3_600_000)).toBe("1 jam");
  expect(durationLabel(1_800_000)).toBe("30 menit");
  expect(durationLabel(5_400_000)).toBe("90 menit");
  expect(durationLabel(3_660_000)).toBe("61 menit");
  expect(durationLabel(30_000)).toBe("1 menit");
  expect(durationLabel(0)).toBeNull();
  expect(durationLabel(-1)).toBeNull();
});
it("defaults older portal configs to Samudra and accepts only known color themes", () => {
  const base = {
    brand_name: "Synthetic",
    whatsapp: "+628123456789",
    theme: "light",
    sales_enabled: true,
    logo_url: null,
    configured: true,
  };
  expect(Config.parse(base).color_theme).toBe("ocean");
  expect(Config.parse({ ...base, color_theme: "rose" }).color_theme).toBe(
    "rose",
  );
  expect(() => Config.parse({ ...base, color_theme: "neon" })).toThrow();
});
it("keeps opaque IDs and server-priced quote values without recomputing payment", () => {
  const item = Item.parse({
    id: "9007199254740993",
    name: "Synthetic",
    variant_name: "One hour",
    base_price: 7000,
    duration: 3_600_000,
    image_url: null,
    available: true,
    reserved_count: 999,
  });
  expect(item.id).toBe("9007199254740993");
  expect(item).not.toHaveProperty("reserved_count");
  expect(item.rules).toEqual([]);
  expect(item.tags).toEqual([]);
  expect(
    Item.parse({
      ...item,
      tags: ["Paket 1 bulan", "Lisensi tahunan"],
    }).tags,
  ).toEqual(["Paket 1 bulan", "Lisensi tahunan"]);
  const quote = Quote.parse({
    version: 1,
    listing_id: "9007199254740993",
    product_variant_id: "1",
    name: "Synthetic",
    variant_name: "One hour",
    base_price: 7000,
    principal: 5900,
    duration: 3_600_000,
    rules: [],
    promo: {
      id: "synthetic-promo",
      code: "SAVE15",
      discount_type: "percent",
      discount_value: 15,
    },
    quote_hash: "hash",
    available: true,
  });
  expect(quote.principal).toBe(5900);
  expect(quote.promo?.code).toBe("SAVE15");
});
