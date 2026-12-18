import type { QueryClient } from "@tanstack/react-query";
import type { QueryPrefix } from "@/application/v2/contracts";

export const currentUserKey = ["auth", "me"] as const;

/** Mark every collection, table page, detail and picker beneath each prefix stale. */
export async function invalidateV2(
  client: QueryClient,
  prefixes: readonly QueryPrefix[],
  refetchType: "active" | "none" = "active",
) {
  await Promise.all(
    prefixes.map((prefix) =>
      client.invalidateQueries({ queryKey: [prefix], refetchType }),
    ),
  );
}

/** Remove prior account data from the dedicated query cache. */
export function clearPrivateV2Queries(client: QueryClient) {
  client.removeQueries({
    predicate: (query) =>
      !["auth", "openapi", "health"].includes(String(query.queryKey[0])),
  });
}
