import type { AxiosInstance } from "axios";
import type { DeliveryProgress, DatabaseSourceTable, DatabaseIntegrationDetail, DatabaseConnectionTest, LogServiceApi, LogServiceStatus } from "@/application/v2/log-service";
import { requestData } from "./client";
import { peerConfigurationApi } from "./peer-configuration";

/** Use the authenticated scoring backend; the browser never connects to the worker directly. */
export function logServiceApi(client: AxiosInstance): LogServiceApi {
  return {
    peers: peerConfigurationApi(client),
    activate: { invalidates: ["log_service"], execute: ({ id, revision_id }) => requestData(client, { method: "POST", url: `/log/service/databases/${encodeURIComponent(id)}/activate`, data: { revision_id }, timeout: 30000 }) },
    disable: { invalidates: ["log_service"], execute: id => requestData(client, { method: "POST", url: `/log/service/databases/${encodeURIComponent(id)}/disable`, data: {} }) },
    retry: { invalidates: ["log_service"], execute: id => requestData(client, { method: "POST", url: `/log/service/deliveries/${encodeURIComponent(id)}/retry`, data: {} }) },
    deliveries: signal => requestData<DeliveryProgress[]>(client, { url: "/log/service/deliveries", signal }),
    tables: signal => requestData<DatabaseSourceTable[]>(client, { url: "/log/service/databases/tables", signal, timeout: 30000 }),
    database: (id, signal) => requestData<DatabaseIntegrationDetail>(client, { url: `/log/service/databases/${encodeURIComponent(id)}`, signal, timeout: 30000 }),
    testDatabase: { invalidates: ["log_service"], execute: data => requestData<DatabaseConnectionTest>(client, { method: "POST", url: "/log/service/databases/test", data, timeout: 30000 }) },
    saveDatabase: { invalidates: ["log_service"], execute: data => requestData<DatabaseIntegrationDetail>(client, { method: "POST", url: "/log/service/databases", data, timeout: 30000 }) },
    status: signal => requestData<LogServiceStatus>(client, { url: "/log/service", signal }),
    control: {
      invalidates: ["log_service"],
      execute: data => requestData<LogServiceStatus>(client, { method: "PUT", url: "/log/service/control", data }),
    },
  };
}
