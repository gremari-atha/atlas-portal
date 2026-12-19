import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Ticket } from "lucide-react";
import { useStore } from "@/lib/store-context";
import { PortalError } from "@/lib/client";
import { Button } from "@/components/ui/button";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function ClaimForm() {
  const { api, ready } = useStore();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  return (
    <section
      aria-labelledby="claim-heading"
      className="rounded-2xl border border-border/70 bg-card p-5 shadow-[var(--shadow)] sm:p-6"
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-center lg:gap-10">
        <div className="flex items-start gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <Ticket className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="claim-heading"
              className="font-heading text-lg font-bold tracking-tight text-foreground"
            >
              Sudah punya kode transaksi AP?
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Buka kembali informasi pembelian yang sudah diberikan, tanpa
              membuat akun baru.
            </p>
          </div>
        </div>
        <form
          className="flex min-w-0 flex-col gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (working || !ready) return;
            setWorking(true);
            setError("");
            try {
              const result = await api.mutate<{ data: { id: string } }>(
                "/claims",
                { transaction_id: code.trim().toUpperCase() },
              );
              setCode("");
              await navigate({
                to: "/$slug/checkouts/$checkoutId",
                params: { slug: api.slug, checkoutId: result.data.id },
              });
            } catch (e) {
              setError(
                e instanceof PortalError
                  ? e.message
                  : "Klaim belum dapat diproses.",
              );
            } finally {
              setWorking(false);
            }
          }}
        >
          <FieldGroup className="gap-2">
            <Field className="gap-1.5">
              <FieldLabel
                htmlFor="claim-ap"
                className="text-xs font-medium text-muted-foreground"
              >
                Kode transaksi AP
              </FieldLabel>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="claim-ap"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  maxLength={28}
                  autoComplete="off"
                  spellCheck={false}
                  required
                  placeholder="AP…"
                  className="font-mono tracking-wide uppercase placeholder:font-sans placeholder:tracking-normal placeholder:normal-case sm:flex-1"
                />
                <Button
                  type="submit"
                  className="w-full sm:w-auto sm:shrink-0"
                  disabled={
                    !ready ||
                    working ||
                    !/^AP[A-Z2-7]{26}$/.test(code.trim().toUpperCase())
                  }
                >
                  Lanjutkan dengan AP
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </Field>
          </FieldGroup>
          {error ? (
            <p
              role="alert"
              className="rounded-lg bg-destructive-soft px-3 py-2 text-xs leading-relaxed font-medium text-destructive"
            >
              {error}
            </p>
          ) : null}
        </form>
      </div>
      <p className="mt-4 border-t border-border/60 pt-3.5 text-xs leading-relaxed text-muted-foreground">
        Kode transaksi hanya digunakan untuk membuka akses pembelian ini.
      </p>
    </section>
  );
}
