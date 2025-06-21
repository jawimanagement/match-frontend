import getAdminApiInstance from "@/api/admin.apiClient";

const all = async () => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.get("event/all");
        return response.data;
    } catch (error: any) {
        throw new Error(error);
    }
}

const info = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/info", { id });
        return response.data;
    } catch (error: any) {
        throw new Error(error);
    }
}

const update = async (params: { arena: string; certificatePrefix: string; date: string[]; id: string; name: string; }) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/update", params);
        return response.data;
    } catch (error: any) {
        throw new Error(error);
    }
}

const resetData = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/reset-data", { id });
        return response.data;
    } catch (error: any) {
        throw new Error(error);
    }
}

const eventActions = {
    all,
    info,
    update,
    resetData,
}

export default eventActions;