import { toError } from "@/shared/errors";
import { getAdminClient as getAdminApiInstance } from "@/application/ports/http";
import { type DataResponse } from "@/application/actions/admin/utils";

const all = async () => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.get("gender/all");
        return response.data as DataResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const genderActions = {
    all,
}

export default genderActions;