/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { V2Api, Write } from "@/application/v2/contracts";
import { invalidateV2 } from "./query-cache";

const ApiContext = createContext<V2Api | null>(null);

/** Provide application ports to the v2 views without importing infrastructure. */
export function V2ApiProvider({
  api,
  children,
}: {
  api: V2Api;
  children: ReactNode;
}) {
  return <ApiContext.Provider value={api}>{children}</ApiContext.Provider>;
}

/** Read the ports assembled by the app composition root. */
export function useV2Api() {
  const api = useContext(ApiContext);
  if (!api) throw new Error("Missing v2 API provider");
  return api;
}

/** Refresh active reads and mark inactive reads stale under the affected prefixes. */
export function useV2Write<I, O>(
  action: Write<I, O> | undefined,
  afterSuccess?: (output: O) => Promise<unknown> | void,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: I) => {
      if (!action) throw new Error("This action is unavailable");
      return action.execute(input);
    },
    onSuccess: async (output) => {
      await afterSuccess?.(output);
      await invalidateV2(client, action?.invalidates ?? []);
    },
  });
}

/** Load field definitions from the same OpenAPI document used by Swagger. */
export function useV2OpenApi() {
  const api = useV2Api();
  return useQuery({
    queryKey: ["openapi"],
    queryFn: ({ signal }) => api.openapi(signal),
    staleTime: 5 * 60_000,
  });
}
