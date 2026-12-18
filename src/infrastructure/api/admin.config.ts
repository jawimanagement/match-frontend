import { createClient } from "./createClient";
import { getApiSettings } from "./settings";

export default async function createAdminClient() {
  return createClient({
    baseURL: import.meta.env.VITE_ADMIN_API_URL,
    postContentType: "application/json",
    getAuthToken: () => getApiSettings().getAuthToken(),
  });
}
