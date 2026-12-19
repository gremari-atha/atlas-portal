import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Image as ImageIcon,
  KeyRound,
  MessageCircle,
  PackageOpen,
  QrCode,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { useStore } from "@/lib/store-context";
import { getCatalog, rupiah, durationLabel } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { ClaimForm } from "@/components/claim-form";

export const Route = createFileRoute("/$slug/")({ component: CatalogPage });

const steps = [
  {
    icon: ShoppingBag,
    title: "Pilih produk",
    description: "Bandingkan produk dan masa aksesnya.",
  },
  {
    icon: QrCode,
    title: "Bayar via QRIS",
    description: "Selesaikan pembayaran dari aplikasi favoritmu.",
  },
  {
    icon: KeyRound,
    title: "Buka akses",
    description: "Ikuti panduan di halaman pembayaran.",
  },
];

function CatalogPage() {
  const { config, api, ready } = useStore();
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["catalog", api.slug, page, config.sales_enabled],
    queryFn: ({ signal }) => getCatalog(api, page, signal),
    enabled: config.sales_enabled,
    refetchOnWindowFocus: true,
    refetchInterval: 10000,
  });
  const active = useQuery({
    queryKey: ["active", api.slug],
    queryFn: async ({ signal }) => {
      const result = await api.read<{ data: { id: string } | null }>(
        "/checkouts/active",
        signal,
      );
      return result.data ? { id: result.data.id } : null;
    },
    enabled: ready,
  });
  const helpURL = /^\+[1-9]\d{7,14}$/.test(config.whatsapp)
    ? `https://wa.me/${config.whatsapp.slice(1)}`
    : null;
  return (
    <>
      <section className="relative overflow-hidden rounded-[1.75rem] border border-border/70 bg-gradient-to-br from-hero-from via-background to-hero-to p-6 shadow-[var(--shadow)] sm:p-9 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-20 size-80 rounded-full bg-hero-glow blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 left-1/3 size-72 rounded-full bg-hero-glow-2 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_68%)] [background-size:44px_44px]"
        />
        <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/75 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.16em] text-primary-soft-foreground uppercase shadow-sm backdrop-blur">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Produk digital
            </span>
            <h2 className="mt-5 max-w-2xl font-heading text-3xl leading-[1.08] font-bold tracking-tight text-balance text-foreground sm:text-4xl lg:text-[2.9rem]">
              Produk digital pilihan, akses langsung di satu tempat.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Temukan produk yang kamu butuhkan, bayar dengan QRIS, lalu ikuti
              panduan aksesnya. Semua langkah ada di halaman ini.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-card/75 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm ring-1 ring-border/70 backdrop-blur">
                <QrCode className="size-3.5 text-primary" aria-hidden="true" />
                Pembayaran QRIS
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-card/75 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm ring-1 ring-border/70 backdrop-blur">
                <ShieldCheck
                  className="size-3.5 text-primary"
                  aria-hidden="true"
                />
                Akses terpandu
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-card/75 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm ring-1 ring-border/70 backdrop-blur">
                <MessageCircle
                  className="size-3.5 text-primary"
                  aria-hidden="true"
                />
                {helpURL ? "Bantuan WhatsApp" : "Bantuan penjual"}
              </span>
            </div>
          </div>
          <div className="relative hidden lg:block">
            <div
              aria-hidden="true"
              className="absolute -inset-5 rounded-[2.25rem] bg-card/35 blur-2xl"
            />
            <div className="relative rounded-[1.75rem] border border-white/60 bg-card/80 p-5 shadow-[var(--shadow-lift)] backdrop-blur-xl dark:border-white/10">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-bold tracking-[0.18em] text-muted-foreground uppercase">
                  Alur pembelian
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-semibold text-success">
                  <span className="size-1.5 rounded-full bg-success" />
                  Terpandu
                </span>
              </div>
              <ol className="mt-5 flex flex-col gap-3">
                {steps.map((step, index) => (
                  <li key={step.title} className="flex items-center gap-3.5">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                      <step.icon className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground">
                        <span className="mr-1.5 font-mono text-[11px] font-semibold text-muted-foreground">
                          0{index + 1}
                        </span>
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-surface p-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Zap className="size-4.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Satu halaman untuk semuanya
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                    Pembayaran, kode transaksi, dan akses tersimpan rapi.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {active.data ? (
        <section className="flex flex-col gap-4 rounded-2xl border border-primary/25 bg-primary-soft/80 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card text-primary shadow-sm">
              <ReceiptText className="size-4.5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-primary-soft-foreground">
                Ada pembelian yang belum selesai
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-primary-soft-foreground/75">
                Lanjutkan pembayaran tanpa membuat pesanan baru.
              </p>
            </div>
          </div>
          <Button
            asChild
            variant="outline"
            className="w-full border-primary/25 bg-card text-primary-soft-foreground hover:bg-card/80 sm:w-auto"
          >
            <Link
              to="/$slug/checkouts/$checkoutId"
              params={{ slug: api.slug, checkoutId: active.data.id }}
            >
              Lanjutkan pembelian
            </Link>
          </Button>
        </section>
      ) : null}

      <ClaimForm />

      <section id="katalog" className="scroll-mt-28">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
              Etalase
            </p>
            <h2 className="mt-2 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Katalog produk
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Pilih produk digital yang paling sesuai dengan kebutuhanmu.
            </p>
          </div>
          {config.sales_enabled && query.data?.items.length ? (
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border/70 bg-card px-3.5 py-2 text-xs font-medium text-muted-foreground shadow-sm">
              <ShoppingBag
                className="size-3.5 text-primary"
                aria-hidden="true"
              />
              {query.data.pages > 1
                ? `Halaman ${page} dari ${query.data.pages}`
                : `${query.data.items.length} produk tersedia`}
            </span>
          ) : null}
        </div>

        {!config.sales_enabled || query.data?.items.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-[1.5rem] border border-dashed border-border bg-card/70 px-6 py-14 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <PackageOpen className="size-6" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <p className="font-heading text-lg font-bold tracking-tight text-foreground">
                Saat ini tidak ada produk yang bisa dibeli.
              </p>
              <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
                Katalog sedang diperbarui. Kamu tetap bisa membuka pembelian
                lama dengan kode transaksi di bawah.
              </p>
            </div>
          </div>
        ) : query.isPending ? (
          <>
            <p role="status" className="sr-only">
              Memuat produk…
            </p>
            <div
              aria-hidden="true"
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {[0, 1, 2].map((key) => (
                <div
                  key={key}
                  className="flex animate-pulse flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-2"
                >
                  <div className="aspect-[16/10] rounded-[1rem] bg-muted" />
                  <div className="space-y-3 p-4">
                    <div className="h-5 w-24 rounded-full bg-muted" />
                    <div className="h-6 w-3/4 rounded-lg bg-muted" />
                    <div className="h-4 w-1/2 rounded-lg bg-muted" />
                    <div className="mt-4 h-11 w-full rounded-xl bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : query.error ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-4 rounded-2xl border border-destructive/25 bg-destructive-soft p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <TriangleAlert
                className="mt-0.5 size-5 shrink-0 text-destructive"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-foreground">
                Katalog belum dapat dimuat.
              </p>
            </div>
            <Button
              variant="outline"
              className="w-fit shrink-0"
              onClick={() => query.refetch()}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Baca ulang katalog
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {query.data?.items.map((item) => {
              const duration = durationLabel(item.duration);
              return (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[var(--shadow)] transition-all duration-300 hover:-translate-y-1 hover:border-primary/25 hover:shadow-[var(--shadow-lift)]"
                >
                  <div className="relative m-2 mb-0 overflow-hidden rounded-[1rem] bg-surface">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.035]"
                      />
                    ) : (
                      <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2.5 bg-[radial-gradient(circle_at_25%_20%,var(--primary-soft),transparent_58%),radial-gradient(circle_at_82%_82%,var(--hero-glow),transparent_52%)] text-muted-foreground">
                        <span className="flex size-12 items-center justify-center rounded-2xl bg-card/80 text-primary shadow-sm">
                          <ImageIcon className="size-5" aria-hidden="true" />
                        </span>
                        <span className="text-xs font-medium">
                          Tanpa gambar produk
                        </span>
                      </div>
                    )}
                    <span
                      className={
                        item.available
                          ? "absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-success-soft/95 px-2.5 py-1 text-[11px] font-semibold text-success shadow-sm backdrop-blur"
                          : "absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-destructive-soft/95 px-2.5 py-1 text-[11px] font-semibold text-destructive shadow-sm backdrop-blur"
                      }
                    >
                      <span
                        className={
                          item.available
                            ? "size-1.5 rounded-full bg-success"
                            : "size-1.5 rounded-full bg-destructive"
                        }
                      />
                      {item.available ? "Tersedia" : "Stok habis"}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col px-5 pt-4 pb-5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {duration ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-medium text-primary-soft-foreground">
                          <Clock3 className="size-3" aria-hidden="true" />
                          {duration}
                        </span>
                      ) : null}
                      {item.tags.map((tag, index) => (
                        <span
                          key={`${tag}-${index}`}
                          className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <h3 className="mt-3 font-heading text-lg leading-snug font-bold tracking-tight text-foreground">
                      {item.name}
                    </h3>
                    <div className="mt-auto flex items-end justify-between gap-3 pt-5">
                      <div>
                        <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                          Harga
                        </p>
                        <p className="mt-1 font-heading text-xl font-bold tracking-tight text-foreground">
                          {rupiah(item.base_price)}
                        </p>
                      </div>
                    </div>
                    <Button
                      asChild
                      size="lg"
                      variant={item.available ? "default" : "secondary"}
                      disabled={!item.available || !ready}
                      className="mt-4 w-full justify-between rounded-xl px-4"
                    >
                      <Link
                        to="/$slug/listings/$listingId"
                        params={{ slug: api.slug, listingId: item.id }}
                        disabled={!item.available || !ready}
                      >
                        Pilih produk {item.name}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {query.data && query.data.pages > 1 ? (
          <div className="mt-7 flex items-center justify-between gap-3 border-t border-border/60 pt-6">
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
              Sebelumnya
            </Button>
            <span className="rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-muted-foreground">
              {page} / {query.data.pages}
            </span>
            <Button
              variant="outline"
              disabled={page >= query.data.pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Berikutnya
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        ) : null}
      </section>
    </>
  );
}
