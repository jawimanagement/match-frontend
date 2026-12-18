import type { AxiosInstance } from "axios";
import { axiosInit } from "@/infrastructure/api/config";

let apiInstance: AxiosInstance | null = null;

const getApiInstance = async (): Promise<AxiosInstance> => {
  if (!apiInstance) {
    apiInstance = await axiosInit();
  }
  return apiInstance;
};

export default getApiInstance;
