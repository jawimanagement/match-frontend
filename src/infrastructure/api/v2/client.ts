import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";
import { V2ApiError, type DataTableRequest } from "@/application/v2/contracts";

type RequestConfig = AxiosRequestConfig & {
  v2Generation?: number;
  v2Retried?: boolean;
};
interface ErrorEnvelope {
  message?: string;
  error?: string;
  request_id?: string;
}
interface ClientOptions {
  baseURL: string;
  readCsrf: () => string | undefined;
  onSessionLost?: () => void;
  onRefresh?: () => void;
}

/** Resolve the v2 API independently of the existing scoring and admin clients. */
export function v2BaseURL(
  configured: string | undefined,
  page: Location,
): string {
  const url = new URL(configured || page.origin, page.origin);
  if (!configured) {
    url.port = "3001";
    url.pathname = "/v2";
  }
  return url.href.replace(/\/$/, "");
}

/** Read only the CSRF cookie. The browser handles the HttpOnly session cookies. */
export function readCsrfCookie(cookies: string): string | undefined {
  const value = cookies
    .split(/;\s*/)
    .find((cookie) => cookie.startsWith("v2_csrf="))
    ?.slice("v2_csrf=".length);
  if (!value) return undefined;
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

/** Keep v2 cookies and refresh handling confined to the dedicated Axios instance. */
export function createV2Client(options: ClientOptions): AxiosInstance {
  const client = axios.create({
    baseURL: options.baseURL,
    withCredentials: true,
    timeout: 15_000,
  });
  let generation = 0;
  let refresh: Promise<void> | undefined;

  client.interceptors.request.use((config) => {
    const method = config.method?.toLowerCase();
    (config as RequestConfig).v2Generation = generation;
    if (["post", "put", "patch", "delete"].includes(method ?? "")) {
      const csrf = options.readCsrf();
      if (csrf) config.headers.set("X-CSRF-Token", csrf);
      else config.headers.delete("X-CSRF-Token");
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
      if (!axios.isAxiosError<ErrorEnvelope>(error) || axios.isCancel(error))
        throw error;
      const status = error.response?.status;
      const config = error.config as RequestConfig | undefined;
      const authMutation = /^\/?auth\/(login|refresh|logout)$/.test(
        config?.url ?? "",
      );
      if (
        status === 401 &&
        config &&
        !authMutation &&
        !config.signal?.aborted
      ) {
        if (!config.v2Retried && options.readCsrf()) {
          if (config.v2Generation === generation && !refresh) {
            refresh = client
              .post("/auth/refresh")
              .then(() => {
                generation++;
                options.onRefresh?.();
              })
              .finally(() => {
                refresh = undefined;
              });
          }
          try {
            await refresh;
          } catch (failure) {
            if (failure instanceof V2ApiError && failure.status === 401)
              options.onSessionLost?.();
            throw failure;
          }
          return client.request({
            ...config,
            v2Retried: true,
          } as RequestConfig);
        }
        options.onSessionLost?.();
      }
      const payload = error.response?.data;
      throw new V2ApiError(
        payload?.message || error.message,
        status,
        payload?.error,
        payload?.request_id,
      );
    },
  );
  return client;
}

/** Preserve explicit query parameters, optionally encode a datatable request, and unwrap successful v2 envelopes. */
export async function requestData<T>(
  client: AxiosInstance,
  config: AxiosRequestConfig,
  params?: DataTableRequest,
): Promise<T> {
  const response = await client.request<{
    success: boolean;
    message: string;
    data: T;
  }>({
    ...config,
    ...(params === undefined ? {} : { params: { datatable: JSON.stringify(params) } }),
  });
  if (response.data?.success !== true)
    throw new V2ApiError(
      response.data?.message || "Unexpected API response",
      response.status,
    );
  return response.data.data;
}
