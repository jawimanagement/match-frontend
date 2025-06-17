import getAdminApiInstance from "@/api/admin.apiClient";

const login = async ({ username, password }: { username: string, password: string }) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("auth/login", { username, password });
        return response.data;
    } catch (error: any) {
        throw new Error(error);
    }
}

const logout = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("auth/logout", { id });
        return response.data;
    } catch (error: any) {
        throw new Error(error);
    }
}

const terminateSession = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("auth/terminate-session", { id });
        return response.data;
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