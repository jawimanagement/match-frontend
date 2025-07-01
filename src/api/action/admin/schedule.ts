import getAdminApiInstance from "@/api/admin.apiClient";
import { DataResponse, SuccessResponse } from "./utils";

export interface EditPropertiesParams {
    arena: number | null;
    sesi: number | null;
    date: string | null;
    id: string[];
}

const battle = {
    async save(params: { [s: string]: any }) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/battle/save", params);
            return response.data as SuccessResponse;
        } catch (error: any) {
            throw new Error(error);
        }
    },
    async setWinner(params: { id: string, winBy: number, corner: number }) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/battle/set-winner", params);
            return response.data as SuccessResponse;
        } catch (error: any) {
            throw new Error(error);
        }
    },
}

const pool = {
    async save(params: { [s: string]: any }) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/pool/save", params);
            return response.data as SuccessResponse;
        } catch (error: any) {
            throw new Error(error);
        }
    },
}

const all = {
    async info(id: string) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/all/info", { id });
            return response.data as DataResponse;
        } catch (error: any) {
            throw new Error(error);
        }
    },
    async remove(id: string) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/all/delete", { id });
            return response.data as SuccessResponse;
        } catch (error: any) {
            throw new Error(error);
        }
    },
    async editProperties(params: EditPropertiesParams) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/battle/edit-properties", params);
            return response.data as SuccessResponse;
        } catch (error: any) {
            throw new Error(error);
        }
    },
    async moveOrdering(id: string[]) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/battle/move-ordering", { id });
            return response.data as SuccessResponse;
        } catch (error: any) {
            throw new Error(error);
        }
    },
}

const scheduleActions = {
    battle,
    pool,
    all,
}

export default scheduleActions;