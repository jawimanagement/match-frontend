import { useQuery, useQueryClient } from "@tanstack/react-query";
import { V2ApiError } from "@/application/v2/contracts";
import { clearPrivateV2Queries, currentUserKey } from "./query-cache";
import { useV2Api, useV2Write } from "./queries";
import { useScoringChanges } from "./useScoringChanges";

export function useWorkspaceSession(onSignOut: () => void) {
  const api = useV2Api();
  const client = useQueryClient();
  const session = useQuery({
    queryKey: currentUserKey,
    queryFn: async ({ signal }) => {
      try {
        return await api.auth.me(signal);
      } catch (error) {
        if (error instanceof V2ApiError && error.status === 401) return null;
        throw error;
      }
    },
  });

  useScoringChanges(Boolean(session.data));
  const logout = useV2Write(api.auth.logout, () => {
    clearPrivateV2Queries(client);
    client.setQueryData(currentUserKey, null);
    onSignOut();
  });

  return { session, logout };
}
