import getAdminApiInstance from "@/api/admin.apiClient";
import { DataResponse, SuccessResponse } from "./utils";

export interface EditPropertiesParams {
    round: number | null;
    min: string | null;
    sec: string | null;
    id: string[];
}

const editPorperties = async (params: EditPropertiesParams) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/detail/edit-properties", params);

        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const all = async () => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.get("event/detail/all");

        return response.data as DataResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const eventDetailActions = {
    editPorperties,
    all,
}

export default eventDetailActions;