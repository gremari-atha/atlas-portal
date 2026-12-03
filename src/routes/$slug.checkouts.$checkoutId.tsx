import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store-context";
import { readPurchase, type PurchaseView } from "@/lib/purchase";
import { ServerClock } from "@/lib/clock";
import { PurchaseContent } from "@/components/purchase-view";
import { PortalError } from "@/lib/client";
import { Button } from "@/components/ui/button";
import { AccountContent } from "@/components/account-view";
export const Route = createFileRoute("/$slug/checkouts/$checkoutId")({
  component: () => {
    const { checkoutId } = Route.useParams();
    return <PaymentPage key={checkoutId} />;
  },
});
function PaymentPage() {
  const { api, ready } = useStore();
  const { checkoutId } = Route.useParams();
  const [value, setValue] = useState<PurchaseView>();
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [, tick] = useState(0);
  const clock = useRef(new ServerClock());
  useEffect(() => {
    void revision; // Read-only user retry generation; never retries create.
    if (!ready) return;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    setValue(undefined);
    setError("");
    async function refresh() {
      const started = performance.now();
      try {
        const next = await readPurchase(api, checkoutId, abort.signal);
        if (abort.signal.aborted) return;
        clock.current.observe(next.server_time, started);
        setValue(next);
        setError("");
        if (next.fulfillment_state === "ready") {
          try {
            localStorage.setItem(
              "atlas.portal.customer-name",
              next.customer_name,
            );
          } catch {
            /* Name recall is optional; never save credentials or AP. */
          }
        }
      } catch (e) {
        if (
          !abort.signal.aborted &&
          e instanceof PortalError &&
          [401, 403, 404, 409, 410].includes(e.status)
        )
          setValue(undefined);
        if (!abort.signal.aborted)
          setError(
            e instanceof PortalError
              ? e.message
              : "Status belum dapat dibaca. Jangan membuat pembayaran baru.",
          );
      } finally {
        if (!abort.signal.aborted) timer = setTimeout(refresh, 2000);
      }
    }
    void refresh();
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [api, ready, checkoutId, revision]);
  useEffect(() => {
    const timer = setInterval(() => tick((v) => v + 1), 250);
    return () => clearInterval(timer);
  }, []);
  return (
    <>
      {error ? (
        <p role="alert">
          {error}{" "}
          <Button variant="outline" onClick={() => setRevision((v) => v + 1)}>
            Baca ulang status
          </Button>
        </p>
      ) : null}
      {value?.access.state === "open" ? (
        <AccountContent key={checkoutId} checkoutId={checkoutId} />
      ) : value ? (
        <PurchaseContent
          value={value}
          clock={clock.current}
          onOpened={() => setRevision((v) => v + 1)}
        />
      ) : (
        <p role="status">Memuat status pembelian…</p>
      )}
    </>
  );
}
