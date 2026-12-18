import { toError } from "@/shared/errors";
import { getAdminClient as getAdminApiInstance } from "@/application/ports/http";
import { type DataResponse, type SuccessResponse } from "@/application/actions/admin/utils";

const save = async (params: unknown) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("medal-rules/save", params);
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const info = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("medal-rules/info", { id });
        return response.data as DataResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const medalRulesActions = {
    save,
    info,
};

export default medalRulesActions;