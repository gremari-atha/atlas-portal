import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ClipboardCheck,
  Mail,
  MailOpen,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";
import { useStore } from "@/lib/store-context";
import { Inbox, type InboxView } from "@/lib/access";
import { PortalError } from "@/lib/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export function InboxContent({
  id,
  live,
}: {
  id: string;
  live: () => boolean;
}) {
  const { api } = useStore();
  const [data, setData] = useState<InboxView>();
  const [error, setError] = useState("");
  const [raw, setRaw] = useState<string>();
  const [before, setBefore] = useState("");
  const [disabled, setDisabled] = useState(false);
  useEffect(() => {
    if (disabled) return;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      if (!live()) return;
      try {
        const result = await api.read<{ data: unknown }>(
          `/checkouts/${id}/inbox${before ? `?before=${encodeURIComponent(before)}` : ""}`,
          abort.signal,
        );
        if (abort.signal.aborted || !live()) return;
        setData(Inbox.parse(result.data));
        setError("");
      } catch (e) {
        if (abort.signal.aborted) return;
        setData(undefined);
        setRaw(undefined);
        setError(
          e instanceof PortalError ? e.message : "Inbox belum dapat dimuat.",
        );
        if (e instanceof PortalError && e.code === "inbox_disabled")
          setDisabled(true);
      } finally {
        if (!abort.signal.aborted && live()) timer = setTimeout(refresh, 5000);
      }
    };
    void refresh();
    return () => {
      abort.abort();
      clearTimeout(timer);
      setData(undefined);
      setRaw(undefined);
    };
  }, [api, id, before, disabled, live]);
  if (disabled) return null;
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Mail className="size-4.5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>
                <h2 className="text-lg">Inbox</h2>
              </CardTitle>
              <CardDescription className="mt-1">
                Hanya email sejak jendela ini dibuka dan subject yang diizinkan.
              </CardDescription>
            </div>
          </div>
          {data?.messages.length ? (
            <span className="shrink-0 rounded-full bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
              {data.messages.length} pesan
            </span>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive-soft px-3.5 py-3 text-xs leading-relaxed font-medium text-destructive"
          >
            <TriangleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>{error}</p>
          </div>
        ) : null}
        {!data && !error ? (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl bg-surface/70 px-3.5 py-3 text-sm text-muted-foreground"
          >
            <RefreshCw
              className="size-4 animate-spin"
              aria-hidden="true"
            />
            Memuat inbox…
          </p>
        ) : null}
        {data?.messages.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-surface/50 px-4 py-8 text-center">
            <MailOpen className="size-5 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">
              Belum ada pesan.
            </p>
          </div>
        ) : null}
        {data?.messages.map((message) => (
          <article
            key={message.id}
            className="flex min-w-0 flex-col items-start gap-3 rounded-2xl border border-border/70 bg-surface/50 p-4"
          >
            <div className="flex w-full min-w-0 flex-col gap-1">
              <h3 className="font-heading text-sm font-bold tracking-tight text-foreground">
                {message.subject}
              </h3>
              <p className="text-[11px] font-medium text-muted-foreground">
                {new Date(message.received_at).toLocaleString("id-ID")}
              </p>
            </div>
            {message.extract_method.toUpperCase() === "RAW" ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (live()) setRaw(message.id);
                }}
              >
                <Mail className="size-3.5" aria-hidden="true" />
                Lihat email <span className="sr-only">{message.subject}</span>
              </Button>
            ) : (
              <>
                <p className="w-full rounded-xl border border-border/60 bg-card px-3.5 py-2.5 font-mono text-sm leading-relaxed font-semibold break-all text-foreground">
                  {message.value}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    if (!live()) return;
                    try {
                      await navigator.clipboard.writeText(message.value ?? "");
                    } catch {
                      setError("Salin pesan secara manual selama akses aktif.");
                    }
                  }}
                >
                  <ClipboardCheck className="size-3.5" aria-hidden="true" />
                  Salin pesan
                </Button>
              </>
            )}
          </article>
        ))}
        <Dialog
          open={!!raw && live()}
          onOpenChange={(v) => {
            if (!v) setRaw(undefined);
          }}
        >
          <DialogContent className="md:max-w-4xl">
            <div className="space-y-1.5">
              <DialogTitle className="font-heading text-lg font-bold tracking-tight">
                Konten Asli Email (RAW)
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                Dokumen terisolasi tanpa script, resource eksternal, atau izin
                navigasi.
              </DialogDescription>
            </div>
            {raw && live() ? (
              <iframe
                title="Isi email RAW"
                className="h-[60vh] w-full rounded-xl border border-border bg-white"
                sandbox=""
                referrerPolicy="no-referrer"
                src={api.rawURL(id, raw)}
              />
            ) : null}
          </DialogContent>
        </Dialog>
      </CardContent>
      {before || data?.messages.length === 50 ? (
        <CardFooter className="flex flex-wrap gap-2">
          {before ? (
            <Button variant="outline" size="sm" onClick={() => setBefore("")}>
              <ChevronLeft className="size-3.5" aria-hidden="true" />
              Pesan terbaru
            </Button>
          ) : null}
          {data?.messages.length === 50 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBefore(data.messages.at(-1)?.id ?? "")}
            >
              Pesan lebih lama
            </Button>
          ) : null}
        </CardFooter>
      ) : null}
    </Card>
  );
}
