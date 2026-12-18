import { toError } from "@/shared/errors";
import { getAdminClient as getAdminApiInstance } from "@/application/ports/http";
import { type DataResponse, type SuccessResponse } from "@/application/actions/admin/utils";

const login = async ({ username, password, remember }: { username: string, password: string, remember: boolean }) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("auth/login", { username, password, remember });
        return response.data as DataResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const logout = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("auth/logout", { id });
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const terminateSession = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("auth/terminate-session", { id });
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const authActions = {
    login,
    logout,
    terminateSession,
}

export default authActions;