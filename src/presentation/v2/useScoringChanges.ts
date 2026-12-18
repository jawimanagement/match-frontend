import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { prefixesForKinds, synchronizedResources } from "@/application/v2/cache";
import type { QueryPrefix } from "@/application/v2/contracts";
import { useV2Api } from "./queries";
import { invalidateV2 } from "./query-cache";

/** Refresh synchronized reads after committed incoming changes. Notices within 400 ms coalesce into one
 * invalidation; active views refetch, idle ones only become stale. A resync refreshes every synchronized view. */
export function useScoringChanges(enabled: boolean) {
  const api = useV2Api();
  const client = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    const pending = new Set<QueryPrefix>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    /** Queue prefixes and flush them once per short window. */
    const queue = (prefixes: readonly QueryPrefix[]) => {
      for (const prefix of prefixes) pending.add(prefix);
      if (timer || pending.size === 0) return;
      timer = setTimeout(() => {
        timer = undefined;
        const batch = [...pending];
        pending.clear();
        void invalidateV2(client, batch);
      }, 400);
    };
    const unsubscribe = api.changes.subscribe({
      change: change => queue(prefixesForKinds(change.kinds)),
      resync: () => queue(synchronizedResources),
    });
    return () => { unsubscribe(); if (timer) clearTimeout(timer); };
  }, [api, client, enabled]);
}
