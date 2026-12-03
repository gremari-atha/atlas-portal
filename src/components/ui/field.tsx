// Copied dashboard field layout, without the tenant form/auth shell.
import type * as React from "react";
import { Label as Primitive } from "radix-ui";
import { cn } from "@/lib/utils";
export function FieldGroup({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-group"
      className={cn(
        "group/field-group @container/field-group flex w-full flex-col gap-5",
        className,
      )}
      {...props}
    />
  );
}
export function Field({
  className,
  ...props
}: React.ComponentProps<"fieldset">) {
  return (
    <fieldset
      data-slot="field"
      className={cn(
        "group/field flex w-full min-w-0 flex-col gap-2 data-[invalid=true]:text-destructive",
        className,
      )}
      {...props}
    />
  );
}
export function FieldLabel({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root
      data-slot="field-label"
      className={cn(
        "flex w-fit gap-2 text-xs leading-snug group-data-[disabled=true]/field:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
