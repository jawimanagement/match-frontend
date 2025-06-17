import { useApp } from "@/hooks/appStore";
import axios from "axios";

/**
 * Asynchronously retrieves the current API URL from the application state.
 *
 * @returns {Promise<string>} A promise that resolves to the API URL.
 */
const getApiURL = async () => {
    return new Promise((resolve) => {
        const { apiURL } = useApp.getState();
        resolve(apiURL);
    });
}

export const axiosInit = async () => {
    // const { authToken } = useAuth.getState();
    const apiURL = await getApiURL();
    const init = axios.create({
        baseURL: `http://${apiURL}/api/`,
        validateStatus: (status) => {
            return status >= 200 && status < 500;
        },
    });

    init.interceptors.request.use(
        async (config) => {
            // if (authToken) {
            //     // config.headers['X-Authorization'] = `Bearer ${authToken}`;
            // }

            return config;
        },
        async (error) => {
            return Promise.reject(error);
        }
    );

    init.interceptors.response.use(
        // return all response
        async (response) => {

            if (response.status === 401) {
                // triggerUnauthorized();
                return Promise.reject(response.data?.message);
            }

            if (response.status !== 200) {
                console.log({ err: response.data });
                return Promise.reject(response.data?.message);
            }

            return response;
        },
        // return only error message
        async (error) => {

            if (error.status === 500) {
                return Promise.reject(error.message);
            }

            if (error?.response?.data) {
                return Promise.reject(error.response.data.message);
            } else {
                if (error?.response?.message) return Promise.reject(error?.response?.message)
                if (error?.message) return Promise.reject(error?.message)
            }
        }
    );

    init.defaults.headers.post['Content-Type'] = "application/x-www-form-urlencoded";
    init.defaults.headers.get['Content-Type'] = "application/json";
    init.defaults.headers.common['Content-Type'] = "application/json";

    return init;
}