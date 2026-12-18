import { createClient } from "./createClient";
import { getApiSettings } from "./settings";

export const axiosInit = async () => createClient({
  baseURL: `http://${getApiSettings().getScoringHost()}/api/`,
  postContentType: "application/x-www-form-urlencoded",
});
