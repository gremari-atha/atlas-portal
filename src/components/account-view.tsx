import { useCallback, useEffect, useRef, useState } from "react";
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
      <p role="alert">
        Waktu akses informasi akun telah habis atau tidak tersedia untuk browser
        ini. Informasi login, email dan OTP disembunyikan. Hubungi bantuan
        WhatsApp.
      </p>
    );
  return (
    <>
      {error ? (
        <p role="alert">
          {error}{" "}
          <Button variant="outline" onClick={() => setRevision((v) => v + 1)}>
            Baca ulang informasi
          </Button>
        </p>
      ) : null}
      {value ? (
        <>
          <p role="timer">
            Sisa akses informasi: {Math.ceil(vault.current.remaining() / 1000)}{" "}
            detik. Tenggat tidak dimulai ulang.
          </p>
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>Informasi akun</h2>
              </CardTitle>
              <CardDescription>
                Hanya untuk masa akses pembelian ini.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="break-all">Login: {value.login}</p>
              <Button onClick={() => copy(value.login)}>Salin login</Button>
              <p className="break-all">Password: {value.password}</p>
              <Button onClick={() => copy(value.password)}>
                Salin password
              </Button>
              <p>Profil: {value.profile}</p>
              {value.metadata ? (
                <p className="break-words">{value.metadata}</p>
              ) : null}
            </CardContent>
            <CardFooter>
              <p>Jangan membagikan informasi akun atau OTP.</p>
            </CardFooter>
          </Card>
          {value.login_steps.length ? (
            <Card>
              <CardHeader>
                <CardTitle>
                  <h2>Panduan login</h2>
                </CardTitle>
                <CardDescription>
                  Ikuti langkah secara berurutan.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="flex flex-col gap-4">
                  {value.login_steps.map((step, index) => (
                    <li key={index} className="flex flex-col gap-2">
                      {step.image_url ? (
                        <img
                          src={step.image_url}
                          alt={`Panduan ${index + 1}`}
                          className="max-w-full object-contain"
                        />
                      ) : null}
                      <h3>
                        {index + 1}. {step.title}
                      </h3>
                      <p className="whitespace-pre-wrap">{step.description}</p>
                    </li>
                  ))}
                </ol>
              </CardContent>
              <CardFooter>
                <p>Hubungi bantuan jika panduan belum menyelesaikan kendala.</p>
              </CardFooter>
            </Card>
          ) : null}
          {value.enable_inbox ? (
            <InboxContent id={checkoutId} live={live} />
          ) : null}
          {value.enable_otp ? <OTPContent id={checkoutId} live={live} /> : null}
        </>
      ) : (
        <p role="status">Memuat informasi akun…</p>
      )}
    </>
  );
}
