import { toError } from "@/shared/errors";
import { getAdminClient as getAdminApiInstance } from "@/application/ports/http";
import { type SuccessResponse } from "@/application/actions/admin/utils";

export interface SaveDrawParams {
    groupID: string[];
    detail: { kategoriId: string, golonganId: string, genderId: string, eventId: string, kelasId?: string };
}

const battle = {
    async save(params: SaveDrawParams) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("draw/battle/save", params);
            return response.data as SuccessResponse;
        } catch (error: unknown) {
            throw toError(error);
        }
    },
    async remove(id: string) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("draw/battle/delete", { id });
            return response.data as SuccessResponse;
        } catch (error: unknown) {
            throw toError(error);
        }
    }
}

const pool = {
    async save(params: SaveDrawParams) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("draw/pool/save", params);
            return response.data as SuccessResponse;
        } catch (error: unknown) {
            throw toError(error);
        }
    },
    async remove(id: string) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("draw/pool/delete", { id });
            return response.data as SuccessResponse;
        } catch (error: unknown) {
            throw toError(error);
        }
    }
}


const drawActions = {
    battle,
    pool,
}

export default drawActions;