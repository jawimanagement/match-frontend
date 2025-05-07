import { useApp } from "@/hooks/appStore";
import { useAuth } from "@/hooks/authStore";
import axios from "axios";

export const axiosInit = async () => {
    const { host } = useApp((state) => state.apiURL);
    const init = axios.create({
        baseURL: `http://${host}/api/`,
        validateStatus: (status) => {
            return status >= 200 && status < 500;
        },
    });

    init.interceptors.request.use(
        async (config) => {
            const { authToken } = useAuth.getState();
            if (authToken) {
                config.headers['Authorization'] = `Bearer ${authToken}`;
            }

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