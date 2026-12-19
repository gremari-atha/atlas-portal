import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpenCheck,
  ClockAlert,
  Copy,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Timer,
  UserRound,
} from "lucide-react";
import { Account, type AccountView } from "@/lib/access";
import { AccessWindow } from "@/lib/access-window";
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
import { InboxContent } from "./inbox-view";
import { OTPContent } from "./otp-view";

export function AccountContent({ checkoutId }: { checkoutId: string }) {
  const { api } = useStore();
  const vault = useRef(new AccessWindow<AccountView>());
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);
  const [, render] = useState(0);
  const [revision, setRevision] = useState(0);
  const hadData = useRef(false);
  const live = useCallback(() => !!vault.current.read(), []);
  useEffect(() => {
    void revision; // Explicit user retry/visibility revalidation generation.
    if (expired || document.visibilityState === "hidden") return;
    hadData.current = false;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      const started = performance.now();
      try {
        const result = await api.read<{ data: unknown }>(
          `/checkouts/${checkoutId}/account`,
          abort.signal,
        );
        if (abort.signal.aborted) return;
        const data = Account.parse(result.data);
        const generation = vault.current.start(
          data.server_time,
          data.access_expires_at,
          started,
        );
        if (vault.current.accept(generation, data)) {
          hadData.current = true;
          setError("");
          render((v) => v + 1);
        } else {
          vault.current.clear();
          setExpired(true);
        }
      } catch (e) {
        if (abort.signal.aborted) return;
        setError(
          e instanceof PortalError
            ? e.message
            : "Informasi akun belum dapat dibaca.",
        );
        if (
          e instanceof PortalError &&
          [401, 403, 404, 409, 410].includes(e.status)
        ) {
          vault.current.clear();
          setExpired(true);
        }
      } finally {
        if (!abort.signal.aborted) timer = setTimeout(refresh, 5000);
      }
    };
    void refresh();
    return () => {
      abort.abort();
      clearTimeout(timer);
      vault.current.clear();
    };
  }, [api, checkoutId, revision, expired]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (hadData.current && vault.current.remaining() <= 0) {
        vault.current.clear();
        setExpired(true);
      }
      render((v) => v + 1);
    }, 250);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const hide = () => {
      hadData.current = false;
      vault.current.clear();
      render((v) => v + 1);
    };
    const visibility = () => {
      if (document.visibilityState === "hidden") hide();
      setRevision((v) => v + 1);
    };
    const show = () => setRevision((v) => v + 1);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
    };
  }, []);
  const value = expired ? undefined : vault.current.read();
  async function copy(text: string) {
    if (!vault.current.read()) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setError(
        "Clipboard tidak tersedia. Salin manual selama jendela masih aktif.",
      );
    }
  }
  if (expired)
    return (
      <Card className="mx-auto w-full max-w-xl">
        <CardContent className="flex flex-col items-center gap-4 py-4 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-warning-soft text-warning">
            <ClockAlert className="size-6" aria-hidden="true" />
          </span>
          <h2 className="font-heading text-2xl font-bold tracking-tight">
            Waktu akses telah habis
          </h2>
          <p
            role="alert"
            className="max-w-md text-sm leading-relaxed text-muted-foreground"
          >
            Waktu akses informasi akun telah habis atau tidak tersedia untuk
            browser ini. Informasi login, email dan OTP disembunyikan. Hubungi
            bantuan WhatsApp.
          </p>
        </CardContent>
      </Card>
    );
  return (
    <>
      {error ? (
        <div
          role="alert"
          className="mx-auto flex w-full max-w-4xl flex-col gap-3 rounded-2xl border border-destructive/25 bg-destructive-soft p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm leading-relaxed font-medium text-destructive">
            {error}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="w-fit shrink-0"
            onClick={() => setRevision((v) => v + 1)}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Baca ulang informasi
          </Button>
        </div>
      ) : null}
      {value ? (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
                Akses pembelian
              </p>
              <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Informasi akun
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Semua yang kamu butuhkan untuk mengakses pembelian ini.
              </p>
            </div>
            <p
              role="timer"
              className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-4 py-2 text-xs font-semibold text-primary-soft-foreground"
            >
              <Timer className="size-4 shrink-0" aria-hidden="true" />
              Sisa akses informasi:{" "}
              {Math.ceil(vault.current.remaining() / 1000)} detik. Tenggat tidak
              dimulai ulang.
            </p>
          </div>
          <Card>
            <CardHeader>
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <UserRound className="size-4.5" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle>
                    <h2 className="text-lg">Detail akun</h2>
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Hanya untuk masa akses pembelian ini.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-surface/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                    <KeyRound className="size-3.5" aria-hidden="true" />
                    Login
                  </p>
                  <p className="mt-1.5 font-mono text-sm font-semibold break-all text-foreground">
                    {value.login}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-fit shrink-0"
                  onClick={() => copy(value.login)}
                >
                  <Copy className="size-3.5" aria-hidden="true" />
                  Salin login
                </Button>
              </div>
              <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-surface/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    Password
                  </p>
                  <p className="mt-1.5 font-mono text-sm font-semibold break-all text-foreground">
                    {value.password}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-fit shrink-0"
                  onClick={() => copy(value.password)}
                >
                  <Copy className="size-3.5" aria-hidden="true" />
                  Salin password
                </Button>
              </div>
              <p className="rounded-xl border border-border/60 bg-surface/50 px-4 py-3 text-sm leading-relaxed">
                <span className="text-muted-foreground">Profil: </span>
                {value.profile}
              </p>
              {value.profile_metadata.length ? (
                <div className="flex flex-col gap-2">
                  {value.profile_metadata.map((entry, index) => (
                    <p
                      key={`${entry.title}-${index}`}
                      className="rounded-xl border border-border/60 bg-surface/50 px-4 py-3 text-sm leading-relaxed break-words"
                    >
                      <span className="font-semibold text-foreground">
                        {entry.title}:
                      </span>{" "}
                      <span className="text-muted-foreground">
                        {entry.value}
                      </span>
                    </p>
                  ))}
                </div>
              ) : null}
            </CardContent>
            <CardFooter className="gap-2.5">
              <ShieldCheck
                className="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Jangan membagikan informasi akun atau OTP.
              </p>
            </CardFooter>
          </Card>
          {value.login_steps.length ? (
            <Card>
              <CardHeader>
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <BookOpenCheck className="size-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <CardTitle>
                      <h2 className="text-lg">Panduan login</h2>
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Ikuti langkah secara berurutan.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <ol className="flex flex-col gap-4">
                  {value.login_steps.map((step, index) => (
                    <li
                      key={index}
                      className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-surface/50 p-4 sm:p-5"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary font-heading text-xs font-bold text-primary-foreground shadow-sm">
                          {index + 1}
                        </span>
                        <h3 className="font-heading text-base font-bold tracking-tight text-foreground">
                          {step.title}
                        </h3>
                      </div>
                      {step.image_url ? (
                        <img
                          src={step.image_url}
                          alt={`Panduan ${index + 1}`}
                          className="max-w-full rounded-xl border border-border/60 object-contain"
                        />
                      ) : null}
                      <p className="text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
                        {step.description}
                      </p>
                    </li>
                  ))}
                </ol>
              </CardContent>
              <CardFooter>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Hubungi bantuan jika panduan belum menyelesaikan kendala.
                </p>
              </CardFooter>
            </Card>
          ) : null}
          {value.enable_inbox ? (
            <InboxContent id={checkoutId} live={live} />
          ) : null}
          {value.enable_otp ? <OTPContent id={checkoutId} live={live} /> : null}
        </div>
      ) : (
        <div className="mx-auto w-full max-w-4xl">
          <p role="status" className="sr-only">
            Memuat informasi akun…
          </p>
          <div
            aria-hidden="true"
            className="flex animate-pulse flex-col gap-4 rounded-2xl border border-border/70 bg-card p-6"
          >
            <div className="h-7 w-44 rounded-lg bg-muted" />
            <div className="h-4 w-64 rounded-lg bg-muted" />
            <div className="mt-2 h-24 w-full rounded-2xl bg-muted" />
            <div className="h-24 w-full rounded-2xl bg-muted" />
          </div>
        </div>
      )}
    </>
  );
}
