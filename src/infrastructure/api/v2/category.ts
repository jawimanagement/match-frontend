import type { AxiosInstance } from "axios";
import { resourceApi } from "./resource";

/** Adapt category CRUD and reads to the v2 category prefix. */
export function categoryApi(client: AxiosInstance) {
  return resourceApi(client, "category", { path: "/category" });
}
