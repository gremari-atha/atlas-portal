import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { PortalClient, PortalError } from "@/lib/client";
import { getConfig } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { StoreContext } from "@/lib/store-context";
import {
  LoaderCircle,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Store,
  TriangleAlert,
} from "lucide-react";

export const Route = createFileRoute("/$slug")({ component: StoreLayout });

function PortalLoading() {
  return (
    <main
      role="status"
      className="flex min-h-screen flex-col items-center justify-center gap-3 p-6"
    >
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
      </span>
      <p className="text-sm font-medium text-muted-foreground">Memuat portal…</p>
    </main>
  );
}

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
      document.documentElement.dataset.palette = query.data.color_theme;
      document.title = query.data.brand_name || "Atlas Portal";
    }
  }, [query.data]);
  if (query.isPending) return <PortalLoading />;
  if (query.error)
    return (
      <main className="flex min-h-screen items-center justify-center p-4 sm:p-6">
        <section
          role="alert"
          className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border border-border/70 bg-card p-7 text-center shadow-[var(--shadow-lift)]"
        >
          <span className="flex size-13 items-center justify-center rounded-2xl bg-destructive-soft text-destructive">
            <TriangleAlert className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <h1 className="font-heading text-xl font-bold tracking-tight">
              Portal belum dapat dibuka
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {query.error instanceof PortalError
                ? query.error.message
                : "Portal belum dapat dimuat."}
            </p>
          </div>
          <Button onClick={() => query.refetch()}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Baca ulang
          </Button>
        </section>
      </main>
    );
  const config = query.data;
  const ready = session.slug === slug && session.ready;
  const helpURL = /^\+[1-9]\d{7,14}$/.test(config.whatsapp)
    ? `https://wa.me/${config.whatsapp.slice(1)}`
    : null;
  const brandName = config.brand_name || "Atlas Portal";
  return (
    <StoreContext.Provider value={{ api, config, ready }}>
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-6 lg:px-8">
            <Link
              to="/$slug"
              params={{ slug: api.slug }}
              className="group flex min-w-0 items-center gap-3 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-primary/25"
            >
              {config.logo_url ? (
                <img
                  className="size-10 shrink-0 rounded-xl bg-card object-contain p-1 shadow-sm ring-1 ring-border/70 transition-transform duration-300 group-hover:-rotate-2 sm:size-12"
                  src={config.logo_url}
                  alt={`Logo ${config.brand_name}`}
                />
              ) : (
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm sm:size-12">
                  <Store className="size-5" aria-hidden="true" />
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate font-heading text-base font-bold tracking-tight text-foreground sm:text-lg">
                  {brandName}
                </span>
                <span className="mt-0.5 block text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase sm:text-[11px]">
                  Toko produk digital
                </span>
              </span>
            </Link>
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden items-center gap-2 rounded-full border border-border/70 bg-card/70 px-3.5 py-2 text-xs font-medium text-muted-foreground lg:inline-flex">
                <ShieldCheck
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                Pembayaran QRIS
              </span>
              {helpURL ? (
                <a
                  href={helpURL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-border/70 bg-card px-3.5 text-xs font-semibold text-foreground shadow-sm transition-colors outline-none hover:border-primary/30 hover:bg-primary-soft hover:text-primary-soft-foreground focus-visible:ring-3 focus-visible:ring-primary/25"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  Bantuan
                </a>
              ) : null}
            </div>
          </div>
        </header>
        {!ready ? (
          <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6 lg:px-8">
            <section
              aria-label="Sesi browser"
              className="flex flex-col gap-3 rounded-2xl border border-primary/20 bg-primary-soft/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
            >
              <div className="flex items-start gap-3">
                <LoaderCircle
                  className="mt-0.5 size-4 shrink-0 animate-spin text-primary"
                  aria-hidden="true"
                />
                <p
                  role="status"
                  className="text-sm leading-relaxed font-medium text-primary-soft-foreground"
                >
                  {session.error ?? "Menyiapkan cookie browser…"}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="w-fit shrink-0 border-primary/25 bg-card text-primary-soft-foreground hover:bg-card/80"
                disabled={working || !api.session.supported}
                onClick={initialize}
              >
                Inisialisasi browser
              </Button>
            </section>
          </div>
        ) : (
          <p className="sr-only" role="status">
            Browser siap
          </p>
        )}
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-6 sm:gap-10 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
          <Outlet />
        </main>
        <footer className="mt-6 border-t border-border/70 bg-card/40">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Store className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm leading-relaxed font-medium text-foreground">
                  Perlu bantuan? Simpan referensi dan screenshot status ini.
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {brandName} · Pembelian produk digital
                </p>
              </div>
            </div>
            {helpURL ? (
              <a
                href={helpURL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 w-fit shrink-0 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors outline-none hover:bg-primary-strong focus-visible:ring-3 focus-visible:ring-primary/25"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                Bantuan WhatsApp
              </a>
            ) : (
              <p className="text-sm text-muted-foreground">
                Hubungi penjual untuk bantuan.
              </p>
            )}
          </div>
        </footer>
      </div>
    </StoreContext.Provider>
  );
}
