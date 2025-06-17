import axiosInstance from "./admin.config";

let apiInstance = null;

/**
 * Returns a single Axios instance.
 * @returns {Promise<import("axios").AxiosInstance>}
 */
const getAdminApiInstance = async () => {
    if (!apiInstance) {
        apiInstance = await axiosInstance();
    }
    return apiInstance;
};

export default getAdminApiInstance;
