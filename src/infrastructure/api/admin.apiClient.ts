import type { AxiosInstance } from "axios";
import createAdminClient from "./admin.config";

let apiInstance: AxiosInstance | null = null;
export default async function getAdminApiInstance(): Promise<AxiosInstance> {
  if (!apiInstance) apiInstance = await createAdminClient();
  return apiInstance;
}
