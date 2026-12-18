import type { WeightClassOption } from "@/domain/entities";
import { toError } from "@/shared/errors";
import { getAdminClient as getAdminApiInstance } from "@/application/ports/http";
import { type DataResponse } from "@/application/actions/admin/utils";

const all = async () => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.get("kelas/all");
        return response.data as DataResponse<WeightClassOption[]>;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const kelasActions = {
    all,
}

export default kelasActions;