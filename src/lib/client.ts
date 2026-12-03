import { z } from "zod";
type Fetcher = typeof fetch;
type Locks = {
  request(name: string, run: () => Promise<string>): Promise<string>;
};
const base = (slug: string) =>
  `/_portal-api/v1/portals/${encodeURIComponent(slug)}`;
export class PortalError extends Error {
  constructor(
    readonly code: string,
    readonly status = 0,
    readonly reference = "",
    readonly data?: unknown,
  ) {
    super(
      (messages[code] ??
        "Permintaan belum berhasil. Coba baca ulang atau hubungi bantuan.") +
        (reference ? ` Referensi bantuan: ${reference}` : ""),
    );
  }
}
const messages: Record<string, string> = {
  browser_unsupported:
    "Browser ini tidak mendukung pembelian atau klaim. Gunakan browser modern dengan Web Locks dan cookie aktif.",
  browser_required:
    "Cookie browser tidak tersedia. Aktifkan cookie dan inisialisasi ulang sebelum melanjutkan.",
  browser_unavailable: "Sesi browser belum siap. Coba inisialisasi ulang.",
  portal_not_found: "Portal tidak ditemukan.",
  listing_not_found: "Produk tidak ditemukan atau tidak lagi dijual.",
  sales_disabled: "Saat ini tidak ada produk yang bisa dibeli.",
  out_of_stock: "Stok habis. Pilih produk lain atau hubungi bantuan.",
  quote_changed:
    "Harga atau aturan berubah. Periksa rincian baru sebelum menyetujui pembayaran.",
  promo_invalid: "Kode promo tidak berlaku untuk produk ini.",
  price_invalid: "Harga promo tidak memenuhi syarat pembayaran.",
  rate_limited:
    "Terlalu banyak pembayaran baru. Tunggu sepuluh menit sebelum mencoba lagi.",
  active_checkout_exists:
    "Ada pembayaran yang masih berjalan. Lanjutkan pembayaran tersebut.",
  access_used:
    "Informasi akun sudah dibuka browser lain. Hubungi bantuan WhatsApp.",
  access_expired:
    "Waktu akses informasi akun telah habis. Hubungi bantuan WhatsApp.",
  claim_expired:
    "Hak klaim pembelian telah berakhir. Hubungi bantuan WhatsApp.",
  invalid_claim:
    "Kode AP tidak valid atau pembelian tidak tersedia. Periksa kode atau hubungi bantuan.",
  csrf_denied:
    "Sesi browser berubah. Inisialisasi ulang browser sebelum melanjutkan.",
  reservation_conflict:
    "Kapasitas produk berubah. Baca ulang katalog sebelum memilih produk.",
  checkout_temporarily_unavailable:
    "Pembayaran belum dapat dipastikan. Jangan membayar ulang; simpan referensi dan hubungi bantuan.",
  unauthorized_checkout:
    "Pembelian tidak tersedia untuk browser ini. Gunakan kode AP atau hubungi bantuan.",
  otp_unavailable: "OTP tidak tersedia untuk akun ini.",
  otp_disabled: "OTP dinonaktifkan.",
  inbox_disabled: "Inbox dinonaktifkan.",
};
async function response<T>(r: Response): Promise<T> {
  let body: unknown;
  try {
    body = await r.json();
  } catch {
    throw new PortalError("invalid_response", r.status);
  }
  if (!r.ok) {
    const failure = z
      .object({
        error: z
          .object({
            code: z.string().optional(),
            support_reference: z.string().optional(),
            request_id: z.string().optional(),
          })
          .optional(),
        data: z.unknown().optional(),
      })
      .safeParse(body);
    const safe = failure.success ? failure.data : undefined;
    throw new PortalError(
      safe?.error?.code ?? "request_failed",
      r.status,
      safe?.error?.support_reference ?? safe?.error?.request_id ?? "",
      safe?.data,
    );
  }
  return body as T;
}
// Shared by all storefronts in this origin. The cookie, lock and CSRF authority
// are origin-wide, never tenant credentials or localStorage tokens.
export class BrowserSession {
  private flight?: Promise<string>;
  private csrf?: string;
  constructor(
    private fetcher: Fetcher = fetch.bind(globalThis),
    private locks: Locks | null | undefined = typeof navigator !== "undefined"
      ? navigator.locks
      : undefined,
  ) {}
  get supported() {
    return !!this.locks;
  }
  invalidate() {
    this.csrf = undefined;
  }
  bootstrap(slug: string): Promise<string> {
    if (!this.locks)
      return Promise.reject(new PortalError("browser_unsupported"));
    if (this.flight) return this.flight;
    const work = this.locks.request("atlas-portal-bootstrap", async () => {
      const result = await response<{ data: { csrf_token: string } }>(
        await this.fetcher(`${base(slug)}/bootstrap`, {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        }),
      );
      if (
        typeof result.data?.csrf_token !== "string" ||
        !result.data.csrf_token
      )
        throw new PortalError("invalid_response");
      this.csrf = result.data.csrf_token;
      return this.csrf;
    });
    this.flight = work;
    void work
      .finally(() => {
        if (this.flight === work) this.flight = undefined;
      })
      .catch(() => {});
    return work;
  }
  async token(slug: string) {
    return this.csrf ?? this.bootstrap(slug);
  }
}
export const browserSession = new BrowserSession();
export class PortalClient {
  constructor(
    readonly slug: string,
    readonly session = browserSession,
    private fetcher: Fetcher = fetch.bind(globalThis),
  ) {}
  async initialize(signal?: AbortSignal) {
    await this.session.bootstrap(this.slug);
    // A Set-Cookie response is not proof that this browser will send it back.
    try {
      await this.read("/checkouts/active", signal);
    } catch (error) {
      this.session.invalidate();
      throw error;
    }
  }
  async read<T>(path: string, signal?: AbortSignal): Promise<T> {
    return response(
      await this.fetcher(base(this.slug) + path, {
        credentials: "same-origin",
        cache: "no-store",
        signal,
      }),
    );
  }
  async mutate<T>(
    path: string,
    body: unknown,
    options: { signal?: AbortSignal; idempotencyKey?: string } = {},
  ): Promise<T> {
    const csrf = await this.session.token(this.slug);
    try {
      return await response(
        await this.fetcher(base(this.slug) + path, {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          signal: options.signal,
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrf,
            ...(options.idempotencyKey
              ? { "Idempotency-Key": options.idempotencyKey }
              : {}),
          },
          body: JSON.stringify(body),
        }),
      );
    } catch (error) {
      if (
        error instanceof PortalError &&
        ["browser_required", "csrf_denied"].includes(error.code)
      )
        this.session.invalidate();
      throw error;
    }
  }
  rawURL(checkout: string, message: string) {
    return (
      base(this.slug) +
      `/checkouts/${encodeURIComponent(checkout)}/inbox/${encodeURIComponent(message)}`
    );
  }
}
