import getAdminApiInstance from "@/api/admin.apiClient";
import { KontingenProps } from "@/models/kontingenModel";
import { DataResponse, SuccessResponse } from "./utils";

const save = async (params: { [k in keyof KontingenProps]: any }) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post('event/kontingen/save', params);
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const remove = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/kontingen/delete", { id });
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const getByEvent = async (eventId: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/kontingen/get-by-event", { eventId });
        return response.data as DataResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const updateStatus = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/kontingen/update-status", { id });
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const kontingenAction = {
    save,
    remove,
    getByEvent,
    updateStatus,
}

export default kontingenAction;