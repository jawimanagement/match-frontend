import axios, { type AxiosInstance } from "axios";

interface ClientOptions {
  baseURL: string;
  postContentType: "application/json" | "application/x-www-form-urlencoded";
  getAuthToken?: () => string | null;
}

/** Both existing APIs treat only HTTP 200 as a successful application response. */
export function createClient(options: ClientOptions): AxiosInstance {
  const client = axios.create({
    baseURL: options.baseURL,
    validateStatus: status => status >= 200 && status < 500,
  });

  client.interceptors.request.use(config => {
    const token = options.getAuthToken?.();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  client.interceptors.response.use(
    response => response.status === 200
      ? response
      : Promise.reject(response.data?.message),
    (error: unknown) => {
      if (axios.isAxiosError(error)) {
        return Promise.reject(error.response?.data?.message ?? error.message);
      }
      return Promise.reject(error);
    },
  );

  client.defaults.headers.common["Content-Type"] = "application/json";
  client.defaults.headers.get["Content-Type"] = "application/json";
  client.defaults.headers.post["Content-Type"] = options.postContentType;
  return client;
}
