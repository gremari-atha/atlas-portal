import { expect, it } from "vitest";
import { Item, Quote } from "./catalog";
it("keeps opaque IDs and server-priced quote values without recomputing payment", () => {
  const item = Item.parse({
    id: "9007199254740993",
    name: "Synthetic",
    variant_name: "One hour",
    base_price: 7000,
    duration: 3600,
    image_url: null,
    available: true,
    reserved_count: 999,
  });
  expect(item.id).toBe("9007199254740993");
  expect(item).not.toHaveProperty("reserved_count");
  expect(item.rules).toEqual([]);
  const quote = Quote.parse({
    version: 1,
    listing_id: "9007199254740993",
    product_variant_id: "1",
    name: "Synthetic",
    variant_name: "One hour",
    base_price: 7000,
    principal: 5900,
    duration: 3600,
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
