import type { ContingentOption, SaveContingentParams } from "@/domain/entities";
import { toError } from "@/shared/errors";
import { getAdminClient as getAdminApiInstance } from "@/application/ports/http";
import { type DataResponse, type SuccessResponse } from "@/application/actions/admin/utils";

const save = async (params: SaveContingentParams) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post('event/kontingen/save', params);
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const remove = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/kontingen/delete", { id });
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const getByEvent = async (eventId: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/kontingen/get-by-event", { eventId });
        return response.data as DataResponse<ContingentOption[]>;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const updateStatus = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/kontingen/update-status", { id });
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const kontingenAction = {
    save,
    remove,
    getByEvent,
    updateStatus,
}

export default kontingenAction;