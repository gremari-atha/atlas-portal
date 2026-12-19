import { createRootRoute, Outlet } from "@tanstack/react-router";
import { Store, TriangleAlert } from "lucide-react";

export const Route = createRootRoute({
  component: () => <Outlet />,
  notFoundComponent: () => (
    <main className="flex min-h-screen items-center justify-center p-6">
      <section className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border border-border/70 bg-card p-7 text-center shadow-[var(--shadow-lift)]">
        <span className="flex size-13 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Store className="size-6" aria-hidden="true" />
        </span>
        <div className="space-y-1.5">
          <h1 className="font-heading text-xl font-bold tracking-tight">
            Portal tidak ditemukan
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Periksa kembali alamat portal yang kamu buka.
          </p>
        </div>
      </section>
    </main>
  ),
  errorComponent: () => (
    <main
      role="alert"
      className="flex min-h-screen items-center justify-center p-6"
    >
      <section className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border border-border/70 bg-card p-7 text-center shadow-[var(--shadow-lift)]">
        <span className="flex size-13 items-center justify-center rounded-2xl bg-destructive-soft text-destructive">
          <TriangleAlert className="size-6" aria-hidden="true" />
        </span>
        <div className="space-y-1.5">
          <h1 className="font-heading text-xl font-bold tracking-tight">
            Halaman belum dapat dimuat
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Silakan muat ulang halaman beberapa saat lagi.
          </p>
        </div>
      </section>
    </main>
  ),
});
