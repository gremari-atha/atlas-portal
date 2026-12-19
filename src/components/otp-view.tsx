import { useEffect, useRef, useState } from "react";
import { Copy, KeyRound, RefreshCw, ShieldCheck } from "lucide-react";
import { OTP, type OTPView } from "@/lib/access";
import { ServerClock } from "@/lib/clock";
import { PortalError } from "@/lib/client";
import { useStore } from "@/lib/store-context";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";

export function OTPContent({ id, live }: { id: string; live: () => boolean }) {
  const { api } = useStore();
  const clock = useRef(new ServerClock());
  const operation = useRef<string | undefined>(undefined);
  const copyRequest = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => copyRequest.current?.abort(), []);
  const [code, setCode] = useState<OTPView>();
  const [error, setError] = useState("");
  const [disabled, setDisabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [, render] = useState(0);
  useEffect(() => {
    if (disabled) return;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      if (!live()) return;
      const started = performance.now();
      try {
        const result = await api.read<{ data: unknown }>(
          `/checkouts/${id}/otp`,
          abort.signal,
        );
        if (abort.signal.aborted || !live()) return;
        const value = OTP.parse(result.data);
        clock.current.observe(value.server_time, started);
        setCode(value);
        setError("");
        if (value.period_end)
          timer = setTimeout(
            refresh,
            Math.max(100, clock.current.remaining(value.period_end) + 30),
          );
      } catch (e) {
        if (abort.signal.aborted) return;
        setCode(undefined);
        setError(e instanceof PortalError ? e.message : "OTP belum tersedia.");
        if (e instanceof PortalError && e.code === "otp_disabled")
          setDisabled(true);
        else if (live()) timer = setTimeout(refresh, 5000);
      }
    };
    void refresh();
    return () => {
      abort.abort();
      clearTimeout(timer);
      setCode(undefined);
      operation.current = undefined;
    };
  }, [api, id, disabled, live]);
  useEffect(() => {
    const timer = setInterval(() => {
      render((v) => v + 1);
    }, 250);
    return () => clearInterval(timer);
  }, []);
  async function copy() {
    if (busy || !live()) return;
    setBusy(true);
    setError("");
    operation.current ??= crypto.randomUUID();
    const abort = new AbortController();
    copyRequest.current = abort;
    const started = performance.now();
    try {
      const result = await api.mutate<{ data: unknown }>(
        `/checkouts/${id}/otp/copy`,
        { operation_id: operation.current },
        { signal: abort.signal },
      );
      if (abort.signal.aborted || !live()) return;
      const value = OTP.parse(result.data);
      clock.current.observe(value.server_time, started);
      if (
        value.otp_type !== "hotp" &&
        clock.current.remaining(value.period_end) <= 0
      ) {
        setCode(undefined);
        setError("Periode OTP sudah habis; tunggu kode baru.");
        return;
      }
      setCode(value);
      try {
        await navigator.clipboard.writeText(value.code);
        setError(
          "OTP disalin. Kode hasil operasi tetap ditampilkan untuk salin manual.",
        );
      } catch {
        setError(
          "Clipboard gagal. Salin kode hasil operasi ini secara manual; jangan konsumsi HOTP lagi.",
        );
      }
    } catch (e) {
      if (!abort.signal.aborted && live()) {
        setCode(undefined);
        setError(
          e instanceof PortalError
            ? e.message
            : "Respons copy belum diterima. Coba lagi memakai operasi yang sama.",
        );
      }
    } finally {
      setBusy(false);
    }
  }
  const visible =
    live() &&
    code &&
    (code.otp_type === "hotp" || clock.current.remaining(code.period_end) > 0);
  if (disabled) return null;
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <KeyRound className="size-4.5" aria-hidden="true" />
          </span>
          <div>
            <CardTitle>
              <h2 className="text-lg">OTP</h2>
            </CardTitle>
            <CardDescription className="mt-1">
              Gunakan kode ini saat diminta oleh layanan.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {visible ? (
          <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-primary/20 bg-primary-soft/70 p-5 text-center">
            <p className="text-[10px] font-bold tracking-[0.18em] text-primary-soft-foreground/75 uppercase">
              Kode OTP
            </p>
            <p className="font-mono text-3xl font-bold tracking-[0.22em] text-primary-soft-foreground sm:text-4xl">
              {code.code}
            </p>
            {code.otp_type !== "hotp" ? (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-semibold text-primary-soft-foreground shadow-sm">
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Sisa periode OTP:{" "}
                {Math.ceil(clock.current.remaining(code.period_end) / 1000)}{" "}
                detik
              </p>
            ) : (
              <p className="text-xs font-medium text-primary-soft-foreground/80">
                HOTP tidak memakai countdown.
              </p>
            )}
          </div>
        ) : (
          <p
            role="status"
            className="rounded-2xl border border-dashed border-border bg-surface/50 px-4 py-6 text-center text-sm text-muted-foreground"
          >
            OTP belum tersedia atau periode kode sudah habis.
          </p>
        )}
        {error ? (
          <p
            role="status"
            className="rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-3 text-xs leading-relaxed font-medium text-foreground"
          >
            {error}
          </p>
        ) : null}
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        <Button disabled={busy || !live()} onClick={copy}>
          <Copy className="size-4" aria-hidden="true" />
          {operation.current ? "Salin ulang operasi yang sama" : "Salin OTP"}
        </Button>
        {code?.otp_type === "hotp" && operation.current ? (
          <Button
            variant="outline"
            disabled={busy || !live()}
            onClick={() => {
              operation.current = undefined;
              setCode(undefined);
              setError("Operasi baru akan mengonsumsi HOTP berikutnya.");
            }}
          >
            Siapkan HOTP berikutnya
          </Button>
        ) : null}
        <span className="ml-auto hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:inline-flex">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          Jangan bagikan kode ini
        </span>
      </CardFooter>
    </Card>
  );
}
