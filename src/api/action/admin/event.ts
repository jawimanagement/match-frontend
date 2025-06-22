import getAdminApiInstance from "@/api/admin.apiClient";
import { DataResponse, SuccessResponse } from "./utils";

const all = async () => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.get("event/all");
        return response.data as DataResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const info = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/info", { id });
        return response.data as DataResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const update = async (params: { arena: string; certificatePrefix: string; date: string[]; id: string; name: string; }) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/update", params);
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const resetData = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/reset-data", { id });
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const importData = async ({ id, file }: { id: string, file: { content: string, size: number, extension: string } }) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/import-data", { id, file });
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const eventActions = {
    all,
    info,
    update,
    resetData,
    importData,
}

export default eventActions;