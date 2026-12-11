import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useStore } from "@/lib/store-context";
import { PortalError } from "@/lib/client";
import { Button } from "@/components/ui/button";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
export function ClaimForm() {
  const { api, ready } = useStore();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  return (
    <Card className="border border-border/60 shadow-sm">
      <CardHeader>
        <CardTitle>
          <h2>Sudah punya kode transaksi AP?</h2>
        </CardTitle>
        <CardDescription>
          Lanjutkan informasi pembelian yang sudah diberikan, tanpa membuat akun
          baru.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-3"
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
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="claim-ap">Kode transaksi AP</FieldLabel>
              <Input
                id="claim-ap"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                maxLength={28}
                autoComplete="off"
                spellCheck={false}
                required
              />
            </Field>
          </FieldGroup>
          {error ? <p role="alert">{error}</p> : null}
          <Button
            type="submit"
            disabled={
              !ready ||
              working ||
              !/^AP[A-Z2-7]{26}$/.test(code.trim().toUpperCase())
            }
          >
            Lanjutkan dengan AP
          </Button>
        </form>
      </CardContent>
      <CardFooter>
        <p>
          Kode hanya dikirim dalam body permintaan, tidak pada alamat halaman.
        </p>
      </CardFooter>
    </Card>
  );
}
