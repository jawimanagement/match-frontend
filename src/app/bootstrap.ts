import { configureRealtimeConnection } from "@/application/ports/realtime";
import { connect } from "@/infrastructure/realtime/connect";
import { configureHttpClients } from "@/application/ports/http";
import getScoringClient from "@/infrastructure/api/apiClient";
import getAdminClient from "@/infrastructure/api/admin.apiClient";
import { configureApiSettings } from "@/infrastructure/api/settings";
import { useApp } from "@/presentation/stores/appStore";
import { useAuth } from "@/presentation/stores/authStore";

export function bootstrap(): void {
  configureRealtimeConnection(connect);
  configureApiSettings({
    getScoringHost: () => useApp.getState().apiURL,
    getAuthToken: () => useAuth.getState().authToken,
  });
  configureHttpClients({ scoring: getScoringClient, admin: getAdminClient });
}
