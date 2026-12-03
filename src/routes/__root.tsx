import { createRootRoute, Outlet } from "@tanstack/react-router";
export const Route = createRootRoute({
  component: () => <Outlet />,
  notFoundComponent: () => (
    <main className="mx-auto max-w-xl p-6">
      <h1>Portal tidak ditemukan</h1>
    </main>
  ),
  errorComponent: () => (
    <main role="alert" className="p-6">
      Halaman belum dapat dimuat. Silakan muat ulang.
    </main>
  ),
});
