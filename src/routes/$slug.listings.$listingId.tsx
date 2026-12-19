import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Clock3,
  Info,
  ListChecks,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Tag,
  Ticket,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import { useStore } from "@/lib/store-context";
import {
  getListing,
  getQuote,
  rupiah,
  durationLabel,
  type Listing,
  type PriceQuote,
} from "@/lib/catalog";
import { PortalError } from "@/lib/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Purchase } from "@/lib/purchase";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/$slug/listings/$listingId")({
  component: QuotePage,
});

function QuotePage() {
  const { api, ready } = useStore();
  const { listingId } = Route.useParams();
  const [item, setItem] = useState<Listing>();
  const [quote, setQuote] = useState<PriceQuote>();
  const [promo, setPromo] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const navigate = Route.useNavigate();
  const intent = useRef<string | null>(null);
  const [uncertain, setUncertain] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("atlas.portal.customer-name");
      if (saved) setName(saved.slice(0, 100));
    } catch {
      /* Optional name recall only. */
    }
  }, []);
  useEffect(() => {
    const abort = new AbortController();
    setItem(undefined);
    setQuote(undefined);
    getListing(api, listingId, abort.signal)
      .then(setItem)
      .catch((e) => {
        if (!abort.signal.aborted)
          setError(
            e instanceof PortalError ? e.message : "Produk belum dapat dimuat.",
          );
      });
    return () => abort.abort();
  }, [api, listingId]);
  useEffect(() => {
    if (!ready) return;
    const abort = new AbortController();
    getQuote(api, listingId, "", abort.signal)
      .then(setQuote)
      .catch((e) => {
        if (!abort.signal.aborted)
          setError(
            e instanceof PortalError
              ? e.message
              : "Rincian harga belum dapat dimuat.",
          );
      });
    return () => abort.abort();
  }, [api, listingId, ready]);
  async function apply(code: string) {
    setWorking(true);
    setError("");
    try {
      const value = await getQuote(api, listingId, code);
      setQuote(value);
      setPromo(value.promo?.code ?? "");
    } catch (e) {
      setError(
        e instanceof PortalError ? e.message : "Promo belum dapat diterapkan.",
      );
    } finally {
      setWorking(false);
    }
  }
  async function pay() {
    if (!quote || working || intent.current || !ready) return;
    const key = crypto.randomUUID();
    intent.current = key;
    setWorking(true);
    setError("");
    try {
      const result = await api.mutate<{ data: unknown }>(
        "/checkouts",
        {
          listing_id: listingId,
          customer_name: name.trim(),
          promo_code: quote.promo?.code ?? "",
          quote_hash: quote.quote_hash,
        },
        { idempotencyKey: key },
      );
      const saved = Purchase.parse(result.data);
      await navigate({
        to: "/$slug/checkouts/$checkoutId",
        params: { slug: api.slug, checkoutId: saved.id },
      });
    } catch (e) {
      setError(
        e instanceof PortalError
          ? e.message
          : "Respons pembayaran belum diterima. Jangan buat pembayaran baru; periksa pembelian berjalan.",
      );
      if (e instanceof PortalError && e.code === "quote_changed") {
        const parsed = (await import("@/lib/catalog")).Quote.safeParse(e.data);
        if (parsed.success) setQuote(parsed.data);
        intent.current = null;
      } else if (
        e instanceof PortalError &&
        [
          "out_of_stock",
          "reservation_conflict",
          "sales_disabled",
          "promo_invalid",
          "price_invalid",
          "rate_limited",
          "invalid_checkout",
          "browser_required",
          "csrf_denied",
        ].includes(e.code)
      )
        intent.current = null;
      else if (
        e instanceof PortalError &&
        e.code === "active_checkout_exists" &&
        e.data &&
        typeof e.data === "object" &&
        "id" in e.data &&
        typeof e.data.id === "string"
      ) {
        await navigate({
          to: "/$slug/checkouts/$checkoutId",
          params: { slug: api.slug, checkoutId: e.data.id },
        });
      } else setUncertain(true);
    } finally {
      setWorking(false);
    }
  }
  async function resume() {
    setWorking(true);
    try {
      const value = await api.read<{ data: { id: string } | null }>(
        "/checkouts/active",
      );
      if (value.data)
        await navigate({
          to: "/$slug/checkouts/$checkoutId",
          params: { slug: api.slug, checkoutId: value.data.id },
        });
      else
        setError(
          "Pembelian belum terlihat. Hubungi bantuan sebelum membuat pembayaran baru.",
        );
    } catch (e) {
      setError(
        e instanceof PortalError ? e.message : "Status belum dapat dibaca.",
      );
    } finally {
      setWorking(false);
    }
  }
  const rules = quote?.rules ?? item?.rules ?? [];
  const price = quote?.base_price ?? item?.base_price ?? 0;
  const duration = item ? durationLabel(item.duration) : null;
  return (
    <>
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 w-fit rounded-full px-3"
      >
        <Link to="/$slug" params={{ slug: api.slug }}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali ke katalog
        </Link>
      </Button>
      <div>
        <p className="text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
          Detail produk
        </p>
        <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Periksa pilihanmu
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Pastikan produk dan aturannya sudah sesuai sebelum membuat pembayaran.
        </p>
      </div>
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-destructive-soft px-4 py-3.5 text-sm leading-relaxed font-medium text-destructive"
        >
          <TriangleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <p>{error}</p>
        </div>
      ) : null}
      {!item ? (
        <>
          <p role="status" className="sr-only">
            Memuat produk…
          </p>
          <div
            aria-hidden="true"
            className="grid animate-pulse gap-6 lg:grid-cols-[minmax(0,1fr)_380px]"
          >
            <div className="flex flex-col gap-6">
              <div className="h-56 rounded-2xl border border-border/70 bg-card" />
              <div className="h-40 rounded-2xl border border-border/70 bg-card" />
            </div>
            <div className="h-80 rounded-2xl border border-border/70 bg-card" />
          </div>
        </>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-6">
            <Card className="overflow-hidden">
              <div className="grid gap-5 px-5 sm:grid-cols-[200px_minmax(0,1fr)] sm:px-6">
                <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-border/60">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="aspect-[4/3] h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] h-full min-h-36 w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_30%_20%,var(--primary-soft),transparent_60%),radial-gradient(circle_at_80%_80%,var(--hero-glow),transparent_55%)] p-4 text-center text-xs font-medium text-muted-foreground">
                      Tanpa gambar produk
                    </div>
                  )}
                </div>
                <div className="flex min-w-0 flex-col">
                  <div className="flex flex-wrap items-center gap-2">
                    {duration ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-semibold text-primary-soft-foreground">
                        <Clock3 className="size-3.5" aria-hidden="true" />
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
                  <h3 className="mt-3 font-heading text-2xl leading-tight font-bold tracking-tight text-foreground">
                    {item.name}
                  </h3>
                  {item.variant_name ? (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.variant_name}
                    </p>
                  ) : null}
                  <div className="mt-auto pt-5">
                    <p className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                      Harga
                    </p>
                    <p className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground">
                      {rupiah(price)}
                    </p>
                  </div>
                  {!item.available || quote?.available === false ? (
                    <p
                      role="status"
                      className="mt-3 rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-2.5 text-xs leading-relaxed font-medium text-foreground"
                    >
                      Stok habis. Baca ulang katalog atau hubungi bantuan.
                    </p>
                  ) : null}
                </div>
              </div>
            </Card>
            {rules.length ? (
              <Card>
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <ListChecks className="size-4.5" aria-hidden="true" />
                    </span>
                    <div>
                      <CardTitle>
                        <h3>Aturan pembelian</h3>
                      </CardTitle>
                      <CardDescription className="mt-1">
                        Ditetapkan oleh penjual untuk produk ini.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <ol className="flex flex-col gap-2.5">
                    {rules.map((r, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 rounded-xl border border-border/60 bg-surface/60 p-3.5 text-sm leading-relaxed text-foreground"
                      >
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-card font-heading text-[11px] font-bold text-primary shadow-sm ring-1 ring-border/70">
                          {i + 1}
                        </span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            ) : null}
            <Card>
              <CardHeader>
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <UserRound className="size-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <CardTitle>
                      <h3>Informasi pembeli</h3>
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Masukkan nama dan kode promo jika ada.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                <FieldGroup className="gap-4">
                  <Field>
                    <FieldLabel htmlFor="customer-name">
                      Nama pelanggan
                    </FieldLabel>
                    <Input
                      id="customer-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={100}
                      required
                      autoComplete="name"
                      placeholder="Nama untuk pembelian ini"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="promo-code">Kode promo</FieldLabel>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Input
                        id="promo-code"
                        value={promo}
                        onChange={(e) => setPromo(e.target.value)}
                        maxLength={12}
                        placeholder="Contoh: HEMAT15"
                        className="uppercase placeholder:normal-case sm:flex-1"
                      />
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          className="flex-1 sm:flex-none"
                          disabled={!ready || working}
                          onClick={() => apply(promo)}
                        >
                          {working ? (
                            <LoaderCircle
                              className="size-4 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Ticket className="size-4" aria-hidden="true" />
                          )}
                          Terapkan Promo
                        </Button>
                        {quote?.promo ? (
                          <Button
                            variant="ghost"
                            disabled={working}
                            onClick={() => apply("")}
                          >
                            Hapus promo
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </Field>
                </FieldGroup>
                <div className="flex flex-col gap-2.5">
                  <p
                    className={
                      quote?.promo
                        ? "flex items-center gap-2 text-sm font-semibold text-success"
                        : "flex items-center gap-2 text-sm font-medium text-muted-foreground"
                    }
                  >
                    {quote?.promo ? (
                      <BadgeCheck className="size-4" aria-hidden="true" />
                    ) : (
                      <Tag className="size-4" aria-hidden="true" />
                    )}
                    {quote?.promo
                      ? `Promo aktif: ${quote.promo.code}`
                      : "Tanpa promo"}
                  </p>
                  {quote?.promo && promo.toUpperCase() !== quote.promo.code ? (
                    <p
                      role="status"
                      className="rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-3 text-xs leading-relaxed font-medium text-foreground"
                    >
                      Input promo berubah; harga masih memakai promo aktif di
                      atas. Terapkan atau hapus sebelum Bayar.
                    </p>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="h-fit overflow-hidden lg:sticky lg:top-28">
            <CardHeader className="pb-1">
              <CardTitle>
                <h3 className="text-lg">Ringkasan pembayaran</h3>
              </CardTitle>
              <CardDescription>
                Harga akhir dapat mencakup kode unik.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-muted-foreground">Harga produk</span>
                <strong className="font-semibold text-foreground">
                  {rupiah(price)}
                </strong>
              </div>
              {quote?.promo ? (
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="text-muted-foreground">Promo</span>
                  <span className="rounded-md bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">
                    {quote.promo.code}
                  </span>
                </div>
              ) : null}
              <div className="border-t border-dashed border-border" />
              <p className="flex items-center justify-between gap-4 rounded-xl bg-primary-soft px-3.5 py-3 text-sm font-bold text-primary-soft-foreground">
                <span>
                  Harga setelah promo:{" "}
                  {quote ? rupiah(quote.principal) : "Memuat…"}
                </span>
              </p>
              <p className="flex items-start gap-2.5 rounded-xl bg-surface/70 p-3.5 text-xs leading-relaxed text-muted-foreground">
                <Info
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>
                  Kode unik dan total pembayaran ditampilkan setelah pembayaran
                  dibuat.
                </span>
              </p>
            </CardContent>
            <CardFooter className="flex flex-col items-stretch gap-3">
              <Button
                size="lg"
                className="w-full justify-center"
                disabled={
                  !ready ||
                  working ||
                  uncertain ||
                  !name.trim() ||
                  !quote?.available ||
                  promo.toUpperCase() !== (quote.promo?.code ?? "")
                }
                onClick={pay}
              >
                {working ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : null}
                Bayar
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
              {uncertain ? (
                <Button
                  disabled={working}
                  variant="outline"
                  className="w-full"
                  onClick={resume}
                >
                  <RefreshCw className="size-4" aria-hidden="true" />
                  Periksa pembelian berjalan
                </Button>
              ) : null}
              <p className="flex items-center justify-center gap-1.5 text-center text-[11px] leading-relaxed text-muted-foreground">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Akses diberikan setelah pembayaran terverifikasi.
              </p>
            </CardFooter>
          </Card>
        </div>
      )}
    </>
  );
}
