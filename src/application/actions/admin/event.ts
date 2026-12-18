import type { EventOption, AdminEventInfo, SaveEventParams } from "@/domain/entities";
import { toError } from "@/shared/errors";
import { getAdminClient as getAdminApiInstance } from "@/application/ports/http";
import { type DataResponse, type SuccessResponse } from "@/application/actions/admin/utils";

const all = async () => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.get("event/all");
        return response.data as DataResponse<EventOption[]>;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const info = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/info", { id });
        return response.data as DataResponse<AdminEventInfo>;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const update = async (params: SaveEventParams) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/update", params);
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const resetData = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/reset-data", { id });
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const importData = async ({ id, file }: { id: string, file: { content: string, size: number, extension: string } }) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/import-data", { id, file });
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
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