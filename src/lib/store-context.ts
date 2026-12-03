import { createContext, useContext } from "react";
import type { PortalClient } from "./client";
import type { PortalConfig } from "./catalog";
export const StoreContext = createContext<{
  api: PortalClient;
  config: PortalConfig;
  ready: boolean;
} | null>(null);
export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("Store unavailable");
  return value;
}
