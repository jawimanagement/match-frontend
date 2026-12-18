import { toError } from "@/shared/errors";
import { getAdminClient as getAdminApiInstance } from "@/application/ports/http";
import { type DataResponse, type SuccessResponse } from "@/application/actions/admin/utils";

export interface EditPropertiesParams {
    round: number | null;
    min: string | null;
    sec: string | null;
    id: string[];
}

const editPorperties = async (params: EditPropertiesParams) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("weight/edit-properties", params);

        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const all = async () => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.get("weight/all");

        return response.data as DataResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const eventDetailActions = {
    editPorperties,
    all,
}

export default eventDetailActions;