import { toError } from "@/shared/errors";
import { getAdminClient as getAdminApiInstance } from "@/application/ports/http";
import { type DataResponse } from "@/application/actions/admin/utils";

const dataDashboard = async () => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.get("/user/dashboard");
        return response.data as DataResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const userActions = {
    dataDashboard,
};

export default userActions;