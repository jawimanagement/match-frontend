import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createV2Api } from "@/infrastructure/api/v2";
import { readCsrfCookie, v2BaseURL } from "@/infrastructure/api/v2/client";
import { V2ApiError } from "@/application/v2/contracts";
import { V2ApiProvider } from "@/presentation/v2/queries";
import {
  clearPrivateV2Queries,
  currentUserKey,
  invalidateV2,
} from "@/presentation/v2/query-cache";
import V2Workspace from "@/presentation/v2/Workspace";

/** Assemble the independent v2 client and cache at the route boundary. */
export default function V2WorkspaceRoute() {
  const [{ client, api }] = useState(() => {
    const client = new QueryClient({
      defaultOptions: {
        queries: {
          networkMode: "always",
          staleTime: 30_000,
          gcTime: 5 * 60_000,
          retry: (failures, error) =>
            failures < 1 &&
            (!(error instanceof V2ApiError) ||
              !error.status ||
              error.status >= 500),
        },
        mutations: { networkMode: "always", retry: false, gcTime: 0 },
      },
    });
    const api = createV2Api({
      baseURL: v2BaseURL(
        import.meta.env.VITE_ADMIN_V2_API_URL,
        window.location,
      ),
      readCsrf: () => readCsrfCookie(document.cookie),
      onSessionLost: () => {
        clearPrivateV2Queries(client);
        client.setQueryData(currentUserKey, null);
      },
      onRefresh: () => {
        void invalidateV2(client, ["auth", "sessions", "logs"], "none");
      },
    });
    return { client, api };
  });
  return (
    <QueryClientProvider client={client}>
      <V2ApiProvider api={api}>
        <V2Workspace />
      </V2ApiProvider>
    </QueryClientProvider>
  );
}
