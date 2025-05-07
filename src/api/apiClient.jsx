import { axiosInit } from "./config";

let apiInstance = null;

/**
 * Returns a single Axios instance.
 * @returns {Promise<import("axios").AxiosInstance>}
 */
const getApiInstance = async () => {
    if (!apiInstance) {
        apiInstance = await axiosInit();
    }
    return apiInstance;
};

export default getApiInstance;
