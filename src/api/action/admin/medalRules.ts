import getAdminApiInstance from "@/api/admin.apiClient";
import { DataResponse, SuccessResponse } from "./utils";

const save = async (params: any) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("medal-rules/save", params);
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const info = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("medal-rules/info", { id });
        return response.data as DataResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const medalRulesActions = {
    save,
    info,
};

export default medalRulesActions;