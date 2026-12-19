import { expect, it } from "vitest";
import { accessNotes } from "./purchase-view";

it("uses the configured access window in the AP-code guidance list", () => {
  expect(accessNotes(10)[1]).toBe(
    "Lihat akun hanya dapat dibuka sekali selama 10 menit di browser yang sama.",
  );
  expect(accessNotes(30)[1]).toContain("30 menit");
  expect(accessNotes(30)).toHaveLength(6);
});
