import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { QRCodeCanvas } from "qrcode.react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  QrCode,
  ReceiptText,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { rupiah } from "@/lib/catalog";
import { purchaseScreen, type PurchaseView } from "@/lib/purchase";
import type { ServerClock } from "@/lib/clock";
import { PortalError } from "@/lib/client";
import { useStore } from "@/lib/store-context";

export const accessNotes = (minutes: number) => [
  "Masa aktif akun sudah berjalan setelah pembayaran.",
  `Lihat akun hanya dapat dibuka sekali selama ${minutes} menit di browser yang sama.`,
  "Salin kode AP untuk lihat akun nanti dengan memasukkannya di halaman utama.",
  "Baca panduan login setelah lihat akun. Jika ada kendala, tanyakan langsung ke WhatsApp bantuan.",
  "Di bawah panduan login tersedia inbox email dan kode OTP yang diperlukan untuk login.",
  "Simpan kode AP atau screenshot halaman ini sebagai referensi jika ada kendala.",
];

export function PurchaseContent({
  value,
  clock,
  onOpened,
}: {
  value: PurchaseView;
  clock: ServerClock;
  onOpened: () => void;
}) {
  const { api } = useStore();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [accepted, setAccepted] = useState(false),
    [opening, setOpening] = useState(false),
    [error, setError] = useState(""),
    [copied, setCopied] = useState(false);
  const screen = purchaseScreen(value);
  const qr =
    screen === "payment" &&
    value.payment_state === "pending" &&
    value.payment_phase === "pending" &&
    clock.remaining(value.expires_at) > 0
      ? value.qris_payload
      : null;
  const status =
    screen === "payment" && !qr && value.payment_state === "pending"
      ? "sedang memverifikasi"
      : value.payment_phase;
  async function open() {
    if (!accepted || opening) return;
    setOpening(true);
    setError("");
    try {
      await api.mutate(`/checkouts/${value.id}/open`, { accepted: true });
      onOpened();
    } catch (e) {
      setError(
        e instanceof PortalError
          ? e.message
          : "Respons pembukaan belum diterima. Baca ulang status; tenggat tidak diulang.",
      );
    } finally {
      setOpening(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(value.ap_id ?? "");
      setCopied(true);
    } catch {
      setError("Salin kode AP secara manual dari teks yang ditampilkan.");
    }
  }
  const title =
    screen === "preview"
      ? "Simpan kode pembelianmu"
      : screen === "support"
        ? "Bantuan pembelian"
        : "Selesaikan pembayaran";
  const kicker =
    screen === "preview"
      ? "Pembayaran berhasil · akun siap"
      : screen === "support"
        ? "Status pembelian"
        : "Pembayaran";
  return (
    <>
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 w-fit rounded-full px-3"
      >
        <Link
          to="/$slug"
          params={{ slug: api.slug }}
          onClick={(e) => {
            if (
              value.ap_id &&
              !window.confirm(
                "Sudah menyimpan kode AP? Kode diperlukan untuk melanjutkan pembelian.",
              )
            )
              e.preventDefault();
          }}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali ke katalog
        </Link>
      </Button>
      <div>
        <p className="text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
          {kicker}
        </p>
        <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {title}
        </h2>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <span>{value.snapshot.name}</span>
          <span aria-hidden="true">·</span>
          <span>{value.snapshot.variant_name}</span>
          <span aria-hidden="true">·</span>
          <span>{rupiah(value.snapshot.base_price)}</span>
        </p>
      </div>
      <div
        className={
          screen === "payment"
            ? "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]"
            : "mx-auto w-full max-w-2xl"
        }
      >
        <Card className="overflow-hidden">
          <CardHeader>
            <div className="flex items-start gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                {screen === "preview" ? (
                  <CheckCircle2 className="size-5" aria-hidden="true" />
                ) : screen === "support" ? (
                  <TriangleAlert className="size-5" aria-hidden="true" />
                ) : (
                  <QrCode className="size-5" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <CardTitle>
                  <h3 className="text-xl">
                    {screen === "preview"
                      ? "Kode transaksi AP"
                      : screen === "support"
                        ? "Perlu pemeriksaan lebih lanjut"
                        : "Bayar dengan QRIS"}
                  </h3>
                </CardTitle>
                <CardDescription className="mt-1.5">
                  {screen === "preview"
                    ? "Simpan kode ini sebelum membuka informasi akun."
                    : screen === "support"
                      ? "Status pembayaran dan pemberian akun diperiksa terpisah."
                      : "Pindai QR di bawah ini dengan aplikasi pembayaranmu."}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {screen === "support" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <p className="rounded-xl border border-border/60 bg-surface/70 px-3.5 py-3 text-sm font-semibold text-foreground">
                  Pembayaran: {status}
                </p>
                <p className="rounded-xl border border-border/60 bg-surface/70 px-3.5 py-3 text-sm font-semibold text-foreground">
                  Pemberian akun: {value.fulfillment_state}
                </p>
              </div>
            ) : null}
            {qr ? (
              <section
                aria-label="Pembayaran QR"
                className="flex flex-col items-center gap-4 rounded-2xl border border-border/60 bg-surface/60 p-5 text-center sm:p-6"
              >
                <span className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-1.5 text-xs font-semibold text-primary-soft-foreground shadow-sm ring-1 ring-border/70">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-50" />
                    <span className="relative inline-flex size-2 rounded-full bg-primary" />
                  </span>
                  Menunggu pembayaran
                </span>
                <div className="rounded-[1.5rem] bg-white p-3.5 shadow-[var(--shadow-lift)] ring-1 ring-black/5">
                  <QRCodeCanvas
                    ref={canvas}
                    value={qr}
                    size={240}
                    marginSize={3}
                    level="M"
                    className="max-w-full rounded-xl"
                    role="img"
                    aria-label="QR pembayaran"
                  />
                </div>
                <p className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-4 py-2 text-sm font-semibold text-primary-soft-foreground">
                  <Clock3 className="size-4" aria-hidden="true" />
                  Sisa waktu bayar:{" "}
                  {Math.ceil(clock.remaining(value.expires_at) / 1000)} detik
                </p>
                <Button
                  variant="outline"
                  className="w-full max-w-xs"
                  onClick={() => {
                    const image = canvas.current;
                    if (!image || clock.remaining(value.expires_at) <= 0)
                      return;
                    const link = document.createElement("a");
                    link.href = image.toDataURL("image/png");
                    link.download = "pembayaran-qris.png";
                    link.click();
                  }}
                >
                  <Download className="size-4" aria-hidden="true" />
                  Unduh QR
                </Button>
                <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                  QR yang diunduh tetap memiliki tenggat provider. Jangan
                  membayar setelah batas waktu.
                </p>
              </section>
            ) : screen === "payment" ? (
              <div
                role="status"
                className="flex flex-col items-center gap-4 rounded-2xl border border-primary/20 bg-primary-soft/60 p-8 text-center"
              >
                <span className="flex size-13 items-center justify-center rounded-2xl bg-card text-primary shadow-sm">
                  <LoaderCircle
                    className="size-5 animate-spin"
                    aria-hidden="true"
                  />
                </span>
                <p className="max-w-sm text-sm leading-relaxed font-medium text-primary-soft-foreground">
                  {value.payment_state === "succeeded"
                    ? "Pembayaran diterima; sedang menyiapkan akun."
                    : "Sedang memverifikasi pembayaran. Jangan membayar lagi atau membuat pembayaran baru."}
                </p>
              </div>
            ) : null}
            {screen === "support" ? (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning-soft p-4 text-sm leading-relaxed text-foreground"
              >
                <TriangleAlert
                  className="mt-0.5 size-4 shrink-0 text-warning"
                  aria-hidden="true"
                />
                <p>
                  {value.fulfillment_state === "failed"
                    ? "Pembayaran dan pemberian akun adalah status terpisah. Pemberian akun gagal; tidak dibuat ulang otomatis."
                    : value.fulfillment_state === "unknown"
                      ? "Hasil pemberian akun belum pasti. Tidak ada percobaan pembuatan ulang."
                      : "Akses tidak tersedia atau pembayaran belum terkonfirmasi."}{" "}
                  Simpan referensi dan screenshot, lalu hubungi WhatsApp bantuan.
                </p>
              </div>
            ) : null}
            {value.ap_id ? (
              <section
                aria-label="Kode transaksi AP"
                className="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-primary-soft p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-bold tracking-[0.18em] text-primary-soft-foreground/75 uppercase">
                    Kode pembelian
                  </p>
                  <p className="mt-1.5 font-mono text-base font-semibold tracking-wider break-all text-primary-soft-foreground sm:text-lg">
                    {value.ap_id}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="w-fit shrink-0 border-primary/25 bg-card text-primary-soft-foreground hover:bg-card/80"
                  onClick={copy}
                >
                  <Copy className="size-4" aria-hidden="true" />
                  Salin kode AP
                </Button>
                {copied ? (
                  <p role="status" className="text-xs font-semibold text-success">
                    Kode AP disalin
                  </p>
                ) : null}
              </section>
            ) : null}
            {screen === "preview" ? (
              <>
                <div className="rounded-2xl border border-primary/20 bg-primary-soft/55 p-4 sm:p-5">
                  <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-primary-soft-foreground uppercase">
                    <ShieldCheck
                      className="size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    Sebelum membuka akun
                  </p>
                  <ol className="mt-3.5 flex flex-col gap-3">
                    {accessNotes(value.access_window_minutes).map((note, index) => (
                      <li
                        key={note}
                        className="flex items-start gap-3 text-sm leading-relaxed text-foreground"
                      >
                        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-card font-heading text-[11px] font-bold text-primary-soft-foreground shadow-sm ring-1 ring-primary/15">
                          {index + 1}
                        </span>
                        <span>{note}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border/70 bg-surface/60 p-4 text-sm leading-relaxed text-foreground transition-colors hover:border-primary/30">
                  <input
                    type="checkbox"
                    checked={accepted}
                    onChange={(e) => setAccepted(e.target.checked)}
                    className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                  />
                  <span>
                    Saya sudah menyimpan kode AP dan memahami panduan di atas.
                  </span>
                </label>
                <Button
                  size="lg"
                  className="w-full sm:w-fit"
                  disabled={!accepted || opening}
                  onClick={open}
                >
                  {opening ? (
                    <LoaderCircle
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <KeyRound className="size-4" aria-hidden="true" />
                  )}
                  Lihat akun
                </Button>
              </>
            ) : null}
            {screen !== "payment" ? (
              <p className="flex items-start gap-2 rounded-xl bg-surface/70 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                <ReceiptText
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <span className="break-all">
                  Referensi bantuan: {value.support_reference}
                </span>
              </p>
            ) : null}
            {error ? (
              <p
                role="alert"
                className="rounded-xl border border-destructive/25 bg-destructive-soft px-3.5 py-3 text-xs leading-relaxed font-medium text-destructive"
              >
                {error}
              </p>
            ) : null}
          </CardContent>
        </Card>

        {screen === "payment" ? (
          <Card className="h-fit overflow-hidden lg:sticky lg:top-28">
            <CardHeader className="pb-1">
              <CardTitle>
                <h3 className="text-lg">Rincian pembayaran</h3>
              </CardTitle>
              <CardDescription>
                {value.snapshot.name} · {value.snapshot.variant_name}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div
                className={
                  qr
                    ? "flex items-center gap-2.5 rounded-xl border border-primary/20 bg-primary-soft px-3.5 py-3 text-xs font-semibold text-primary-soft-foreground"
                    : "flex items-center gap-2.5 rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-3 text-xs font-semibold text-foreground"
                }
              >
                {qr ? (
                  <LockKeyhole className="size-4 shrink-0" aria-hidden="true" />
                ) : (
                  <LoaderCircle
                    className="size-4 shrink-0 animate-spin"
                    aria-hidden="true"
                  />
                )}
                {qr
                  ? "Selesaikan pembayaran sebelum batas waktu."
                  : "Status pembayaran sedang diperiksa."}
              </div>
              <p className="flex items-center justify-between gap-3 rounded-xl bg-surface/70 px-3.5 py-2.5 text-sm font-medium text-foreground">
                Pembayaran: {status}
              </p>
              {value.merchant_name ? (
                <p className="flex items-center justify-between gap-3 rounded-xl bg-surface/70 px-3.5 py-2.5 text-sm font-medium text-foreground">
                  Merchant: {value.merchant_name}
                </p>
              ) : null}
              <div className="mt-1 flex flex-col gap-2.5 rounded-xl border border-border/60 p-3.5 text-sm">
                <p className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Harga pokok</span>
                  <span className="font-semibold">
                    {rupiah(value.principal)}
                  </span>
                </p>
                <p className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Kode unik</span>
                  <span className="font-semibold">
                    {value.unique_code ?? "menunggu"}
                  </span>
                </p>
              </div>
              <p className="flex items-center justify-between gap-3 rounded-xl bg-primary-soft px-4 py-3.5 font-heading text-base font-bold text-primary-soft-foreground">
                Total bayar:{" "}
                {value.total === null ? "menunggu" : rupiah(value.total)}
              </p>
              <p className="flex items-start gap-2 px-1 pt-1 text-xs leading-relaxed break-all text-muted-foreground">
                <ReceiptText
                  className="mt-0.5 size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>Referensi bantuan: {value.support_reference}</span>
              </p>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </>
  );
}
