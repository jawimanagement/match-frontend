import getAdminApiInstance from "@/api/admin.apiClient";
import { SuccessResponse } from "./utils";

export interface SaveDrawParams {
    groupID: string[];
    detail: { kategoriId: string, golonganId: string, genderId: string, eventId: string, kelasId?: string };
}

const battle = {
    async save(params: SaveDrawParams) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("lotting/battle/save", params);
            return response.data as SuccessResponse;
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
    async remove(id: string) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("lotting/battle/delete", { id });
            return response.data as SuccessResponse;
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    }
}

const pool = {
    async save(params: SaveDrawParams) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("lotting/pool/save", params);
            return response.data as SuccessResponse;
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
    async remove(id: string) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("lotting/pool/delete", { id });
            return response.data as SuccessResponse;
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    }
}


const lottingActions = {
    battle,
    pool,
}

export default lottingActions;