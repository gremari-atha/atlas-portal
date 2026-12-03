import { useEffect, useState } from "react";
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
        <CardTitle>
          <h2>Inbox</h2>
        </CardTitle>
        <CardDescription>
          Hanya email sejak jendela ini dibuka dan subject yang diizinkan.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {error ? <p role="alert">{error}</p> : null}
        {!data && !error ? <p role="status">Memuat inbox…</p> : null}
        {data?.messages.length === 0 ? <p>Belum ada pesan.</p> : null}
        {data?.messages.map((message) => (
          <section
            key={message.id}
            className="flex min-w-0 flex-col gap-2 border-b py-3"
          >
            <h3>{message.subject}</h3>
            <p>{new Date(message.received_at).toLocaleString("id-ID")}</p>
            {message.extract_method.toUpperCase() === "RAW" ? (
              <Button
                variant="outline"
                onClick={() => {
                  if (live()) setRaw(message.id);
                }}
              >
                Lihat RAW {message.subject}
              </Button>
            ) : (
              <>
                <p className="whitespace-pre-wrap break-all">{message.value}</p>
                <Button
                  variant="outline"
                  onClick={async () => {
                    if (!live()) return;
                    try {
                      await navigator.clipboard.writeText(message.value ?? "");
                    } catch {
                      setError("Salin pesan secara manual selama akses aktif.");
                    }
                  }}
                >
                  Salin pesan
                </Button>
              </>
            )}
          </section>
        ))}
        <Dialog
          open={!!raw && live()}
          onOpenChange={(v) => {
            if (!v) setRaw(undefined);
          }}
        >
          <DialogContent>
            <DialogTitle>Email RAW</DialogTitle>
            <DialogDescription>
              Dokumen terisolasi tanpa script, resource eksternal, atau izin
              navigasi.
            </DialogDescription>
            {raw && live() ? (
              <iframe
                title="Isi email RAW"
                className="h-80 w-full border"
                sandbox=""
                referrerPolicy="no-referrer"
                src={api.rawURL(id, raw)}
              />
            ) : null}
          </DialogContent>
        </Dialog>
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        {before ? (
          <Button variant="outline" onClick={() => setBefore("")}>
            Pesan terbaru
          </Button>
        ) : null}
        {data?.messages.length === 50 ? (
          <Button
            variant="outline"
            onClick={() => setBefore(data.messages.at(-1)?.id ?? "")}
          >
            Pesan lebih lama
          </Button>
        ) : null}
      </CardFooter>
    </Card>
  );
}
