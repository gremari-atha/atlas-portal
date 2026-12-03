import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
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
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Rincian pembelian</h2>
        </CardTitle>
        <CardDescription>
          Periksa produk dan aturan sebelum membuat pembayaran.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? <p role="alert">{error}</p> : null}
        {!item ? (
          <p role="status">Memuat produk…</p>
        ) : (
          <>
            <h3>{item.name}</h3>
            {!item.available || quote?.available === false ? (
              <p role="status">
                Stok habis. Baca ulang katalog atau hubungi bantuan.
              </p>
            ) : null}
            <p>
              {item.variant_name} · {durationLabel(item.duration)}
            </p>
            <p>Harga dasar: {rupiah(quote?.base_price ?? item.base_price)}</p>
            {quote ? (
              <p>Harga setelah promo: {rupiah(quote.principal)}</p>
            ) : null}
            {(quote?.rules ?? item.rules).length ? (
              <section aria-label="Aturan pembelian">
                <h3>Aturan pembelian</h3>
                <ol className="list-inside list-decimal">
                  {(quote?.rules ?? item.rules).map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ol>
              </section>
            ) : null}
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="customer-name">Nama pelanggan</FieldLabel>
                <Input
                  id="customer-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                  required
                  autoComplete="name"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="promo-code">Kode promo</FieldLabel>
                <Input
                  id="promo-code"
                  value={promo}
                  onChange={(e) => setPromo(e.target.value)}
                  maxLength={12}
                />
              </Field>
            </FieldGroup>
            <div className="flex flex-wrap gap-2">
              <Button disabled={!ready || working} onClick={() => apply(promo)}>
                Terapkan Promo
              </Button>
              {quote?.promo ? (
                <Button
                  variant="outline"
                  disabled={working}
                  onClick={() => apply("")}
                >
                  Hapus promo
                </Button>
              ) : null}
            </div>
            <p>
              {quote?.promo
                ? `Promo aktif: ${quote.promo.code}`
                : "Tanpa promo"}
            </p>
            {quote?.promo && promo.toUpperCase() !== quote.promo.code ? (
              <p role="status">
                Input promo berubah; harga masih memakai promo aktif di atas.
                Terapkan atau hapus sebelum Bayar.
              </p>
            ) : null}
          </>
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        <Button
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
          Bayar
        </Button>
        {uncertain ? (
          <Button disabled={working} variant="outline" onClick={resume}>
            Periksa pembelian berjalan
          </Button>
        ) : null}
        <Button asChild variant="outline">
          <Link to="/$slug" params={{ slug: api.slug }}>
            Batal
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
