import type { SaveScheduleParams } from "@/domain/entities";
import { toError } from "@/shared/errors";
import { getAdminClient as getAdminApiInstance } from "@/application/ports/http";
import { type DataResponse, type SuccessResponse } from "@/application/actions/admin/utils";

export interface EditPropertiesParams {
    arena: number | null;
    sesi: number | null;
    date: string | null;
    id: string[];
}

const battle = {
    async save(params: SaveScheduleParams) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/battle/save", params);
            return response.data as SuccessResponse;
        } catch (error: unknown) {
            throw toError(error);
        }
    },
    async setWinner(params: { id: string, winBy: number, corner: number }) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/battle/set-winner", params);
            return response.data as SuccessResponse;
        } catch (error: unknown) {
            throw toError(error);
        }
    },
}

const pool = {
    async save(params: SaveScheduleParams) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/pool/save", params);
            return response.data as SuccessResponse;
        } catch (error: unknown) {
            throw toError(error);
        }
    },
}

const all = {
    async info(id: string) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/all/info", { id });
            return response.data as DataResponse;
        } catch (error: unknown) {
            throw toError(error);
        }
    },
    async remove(id: string) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/all/delete", { id });
            return response.data as SuccessResponse;
        } catch (error: unknown) {
            throw toError(error);
        }
    },
    async editProperties(params: EditPropertiesParams) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/battle/edit-properties", params);
            return response.data as SuccessResponse;
        } catch (error: unknown) {
            throw toError(error);
        }
    },
    async moveOrdering(id: string[]) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/battle/move-ordering", { id });
            return response.data as SuccessResponse;
        } catch (error: unknown) {
            throw toError(error);
        }
    },
}

const scheduleActions = {
    battle,
    pool,
    all,
}

export default scheduleActions;