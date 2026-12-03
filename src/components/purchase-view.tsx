import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { QRCodeCanvas } from "qrcode.react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { rupiah } from "@/lib/catalog";
import { purchaseScreen, type PurchaseView } from "@/lib/purchase";
import type { ServerClock } from "@/lib/clock";
import { PortalError } from "@/lib/client";
import { useStore } from "@/lib/store-context";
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
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>
            {screen === "preview"
              ? "Simpan kode pembelian"
              : screen === "support"
                ? "Bantuan pembelian"
                : "Status pembayaran"}
          </h2>
        </CardTitle>
        <CardDescription>
          {value.snapshot.name} · {value.snapshot.variant_name}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p>Pembayaran: {status}</p>
        <p>Pemberian akun: {value.fulfillment_state}</p>
        <p className="break-all">
          Referensi bantuan: {value.support_reference}
        </p>
        {value.merchant_name ? <p>Merchant: {value.merchant_name}</p> : null}
        <p>Harga pokok: {rupiah(value.principal)}</p>
        <p>Kode unik: {value.unique_code ?? "menunggu"}</p>
        <p>
          Total Notipay:{" "}
          {value.total === null ? "menunggu" : rupiah(value.total)}
        </p>
        {qr ? (
          <section aria-label="Pembayaran QR" className="flex flex-col gap-3">
            <QRCodeCanvas
              ref={canvas}
              value={qr}
              size={256}
              marginSize={4}
              level="M"
              className="max-w-full"
              role="img"
              aria-label="QR pembayaran"
            />
            <p>
              Sisa waktu bayar:{" "}
              {Math.ceil(clock.remaining(value.expires_at) / 1000)} detik
            </p>
            <Button
              onClick={() => {
                const image = canvas.current;
                if (!image || clock.remaining(value.expires_at) <= 0) return;
                const link = document.createElement("a");
                link.href = image.toDataURL("image/png");
                link.download = "pembayaran-qris.png";
                link.click();
              }}
            >
              Unduh QR
            </Button>
            <p>
              QR yang diunduh tetap memiliki tenggat provider. Jangan membayar
              setelah batas waktu.
            </p>
          </section>
        ) : screen === "payment" ? (
          <p role="status">
            {value.payment_state === "succeeded"
              ? "Pembayaran diterima; sedang menyiapkan akun."
              : "Sedang memverifikasi pembayaran. Jangan membayar lagi atau membuat pembayaran baru."}
          </p>
        ) : null}
        {screen === "support" ? (
          <p role="alert">
            {value.fulfillment_state === "failed"
              ? "Pembayaran dan pemberian akun adalah status terpisah. Pemberian akun gagal; tidak dibuat ulang otomatis."
              : value.fulfillment_state === "unknown"
                ? "Hasil pemberian akun belum pasti. Tidak ada percobaan pembuatan ulang."
                : "Akses tidak tersedia atau pembayaran belum terkonfirmasi."}{" "}
            Simpan referensi dan screenshot, lalu hubungi WhatsApp bantuan.
          </p>
        ) : null}
        {value.ap_id ? (
          <section aria-label="Kode transaksi AP">
            <p className="break-all font-mono">{value.ap_id}</p>
            <Button onClick={copy}>Salin kode AP</Button>
            {copied ? <p role="status">Kode AP disalin</p> : null}
          </section>
        ) : null}
        {screen === "preview" ? (
          <>
            <p>
              Masa aktif akun sudah berjalan sejak akun diberikan. Informasi
              akun hanya dapat dibuka sekali selama sepuluh menit di browser
              yang sama, tidak melewati masa aktif user atau satu tahun sejak
              transaksi.
            </p>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
              />
              Saya sudah menyimpan AP dan memahami batas akses.
            </label>
            <Button disabled={!accepted || opening} onClick={open}>
              Lihat akun
            </Button>
          </>
        ) : null}
        {error ? <p role="alert">{error}</p> : null}
      </CardContent>
      <CardFooter>
        <Button asChild variant="outline">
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
            Kembali ke katalog
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
