import getApiInstance from "../apiClient"

export const loginAction = async (params) => {
    const api = await getApiInstance();
    try {
        const response = await api.post("/auth/login", params);
        return response.data;
    } catch (error) {
        throw new Error(error);
    }
}