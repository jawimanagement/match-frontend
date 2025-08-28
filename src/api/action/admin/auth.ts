import getAdminApiInstance from "@/api/admin.apiClient";
import { DataResponse, SuccessResponse } from "./utils";

const login = async ({ username, password, remember }: { username: string, password: string, remember: boolean }) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("auth/login", { username, password, remember });
        return response.data as DataResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const logout = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("auth/logout", { id });
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const terminateSession = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("auth/terminate-session", { id });
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const authActions = {
    login,
    logout,
    terminateSession,
}

export default authActions;