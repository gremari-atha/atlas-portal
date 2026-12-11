import { createFileRoute } from "@tanstack/react-router";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { useStore } from "@/lib/store-context";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getCatalog, rupiah, durationLabel } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { ClaimForm } from "@/components/claim-form";
import { ImageIcon } from "lucide-react";
export const Route = createFileRoute("/$slug/")({ component: CatalogPage });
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
  return (
    <>
      <ClaimForm />
      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="font-heading text-2xl font-bold">Katalog produk</h2>
          </CardTitle>
          <CardDescription>
            Pilih produk yang sesuai dengan kebutuhanmu.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {active.data ? (
            <Button asChild variant="outline">
              <Link
                to="/$slug/checkouts/$checkoutId"
                params={{ slug: api.slug, checkoutId: active.data.id }}
              >
                Lanjutkan pembelian
              </Link>
            </Button>
          ) : null}
          {!config.sales_enabled || query.data?.items.length === 0 ? (
            <p>Saat ini tidak ada produk yang bisa dibeli.</p>
          ) : query.isPending ? (
            <p role="status">Memuat produk…</p>
          ) : query.error ? (
            <p role="alert">
              Katalog belum dapat dimuat.{" "}
              <Button onClick={() => query.refetch()}>
                Baca ulang katalog
              </Button>
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {query.data?.items.map((item) => (
                <Card
                  key={item.id}
                  className="border border-border/60 shadow-sm"
                >
                  <CardHeader>
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="aspect-[16/10] w-full rounded-lg bg-muted object-contain"
                      />
                    ) : (
                      <div className="flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-lg bg-muted text-muted-foreground">
                        <ImageIcon className="size-8 opacity-40" />
                        <span>Tanpa gambar produk</span>
                      </div>
                    )}
                    {item.available ? (
                      <span className="mt-3 w-fit rounded-md bg-secondary px-2 py-1 text-xs">
                        Tersedia
                      </span>
                    ) : null}
                    <CardTitle>
                      <h3 className="text-base font-semibold">{item.name}</h3>
                    </CardTitle>
                    <CardDescription>
                      {item.variant_name} · {durationLabel(item.duration)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">Harga</p>
                    <p className="text-base font-bold">
                      {rupiah(item.base_price)}
                    </p>
                    {!item.available ? <p>Stok habis</p> : null}
                  </CardContent>
                  <CardFooter>
                    <Button asChild disabled={!item.available || !ready}>
                      <Link
                        to="/$slug/listings/$listingId"
                        params={{ slug: api.slug, listingId: item.id }}
                        disabled={!item.available || !ready}
                      >
                        Pilih produk {item.name}
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
          {query.data && query.data.pages > 1 ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Sebelumnya
              </Button>
              <span>
                {page}/{query.data.pages}
              </span>
              <Button
                variant="outline"
                disabled={page >= query.data.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Berikutnya
              </Button>
            </div>
          ) : null}
        </CardContent>
        <CardFooter>
          <p className="text-sm text-muted-foreground">
            Pembayaran dan akses pembelian lama tetap dapat dilanjutkan.
          </p>
        </CardFooter>
      </Card>
    </>
  );
}
