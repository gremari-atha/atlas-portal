import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { PortalClient, PortalError } from "@/lib/client";
import { getConfig } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { StoreContext } from "@/lib/store-context";
import { Store } from "lucide-react";
export const Route = createFileRoute("/$slug")({ component: StoreLayout });
function StoreLayout() {
  const { slug } = Route.useParams();
  const api = useMemo(() => new PortalClient(slug), [slug]);
  const query = useQuery({
    queryKey: ["config", slug],
    queryFn: ({ signal }) => getConfig(api, signal),
    retry: false,
    refetchOnWindowFocus: true,
    refetchInterval: 10000,
  });
  const [session, setSession] = useState<{
    slug: string;
    ready: boolean;
    error?: string;
  }>({ slug, ready: false });
  const [working, setWorking] = useState(false);
  const initialize = async () => {
    setWorking(true);
    try {
      await api.initialize();
      setSession({ slug, ready: true });
    } catch (error) {
      setSession({
        slug,
        ready: false,
        error:
          error instanceof PortalError
            ? error.message
            : "Sesi belum siap. Coba inisialisasi ulang.",
      });
    } finally {
      setWorking(false);
    }
  };
  useEffect(() => {
    let live = true;
    setSession({ slug, ready: false });
    api
      .initialize()
      .then(() => {
        if (live) setSession({ slug, ready: true });
      })
      .catch((error) => {
        if (live)
          setSession({
            slug,
            ready: false,
            error:
              error instanceof PortalError
                ? error.message
                : "Sesi belum siap. Coba inisialisasi ulang.",
          });
      });
    return () => {
      live = false;
    };
  }, [api, slug]);
  useEffect(() => {
    if (query.data) {
      document.documentElement.classList.toggle(
        "dark",
        query.data.theme === "dark",
      );
      document.title = query.data.brand_name || "Atlas Portal";
    }
  }, [query.data]);
  if (query.isPending)
    return (
      <main className="p-6" role="status">
        Memuat portal…
      </main>
    );
  if (query.error)
    return (
      <main className="p-6" role="alert">
        {query.error instanceof PortalError
          ? query.error.message
          : "Portal belum dapat dimuat."}
        <Button onClick={() => query.refetch()}>Baca ulang</Button>
      </main>
    );
  const config = query.data;
  const ready = session.slug === slug && session.ready;
  return (
    <StoreContext.Provider value={{ api, config, ready }}>
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 p-4 sm:p-6">
        <header className="flex min-w-0 items-center gap-3 border-b pb-5">
          {config.logo_url ? (
            <img
              className="size-12 rounded object-contain"
              src={config.logo_url}
              alt={`Logo ${config.brand_name}`}
            />
          ) : (
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Store className="size-5" />
            </span>
          )}
          <div>
            <h1 className="min-w-0 break-words font-heading text-sm font-semibold">
              {config.brand_name || "Atlas Portal"}
            </h1>
            <p className="text-xs text-muted-foreground">Portal pembelian</p>
          </div>
        </header>
        {!ready ? (
          <section aria-label="Sesi browser" className="flex flex-col gap-2">
            <p role="status">{session.error ?? "Menyiapkan cookie browser…"}</p>
            <Button
              disabled={working || !api.session.supported}
              onClick={initialize}
            >
              Inisialisasi browser
            </Button>
          </section>
        ) : (
          <p className="sr-only" role="status">
            Browser siap
          </p>
        )}
        <main className="flex min-w-0 flex-1 flex-col gap-6">
          <Outlet />
        </main>
        <footer className="flex flex-col gap-2 border-t py-4 text-sm">
          <p>Perlu bantuan? Simpan referensi dan screenshot status ini.</p>
          {/^\+[1-9]\d{7,14}$/.test(config.whatsapp) ? (
            <a
              className="underline"
              href={`https://wa.me/${config.whatsapp.slice(1)}`}
              target="_blank"
              rel="noreferrer"
            >
              Bantuan WhatsApp
            </a>
          ) : (
            <p>Hubungi penjual untuk bantuan.</p>
          )}
        </footer>
      </div>
    </StoreContext.Provider>
  );
}
