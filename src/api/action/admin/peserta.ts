import getAdminApiInstance from "@/api/admin.apiClient";

const info = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/info", { id });
        return response.data;
    } catch (error: any) {
        throw new Error(error);
    }
}

const save = async (params: any) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/save", params);
        return response.data;
    } catch (error: any) {
        throw new Error(error);
    }
}

const pesertaActions = {
    info,
    save,
}

export default pesertaActions;