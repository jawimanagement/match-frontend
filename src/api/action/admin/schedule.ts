import getAdminApiInstance from "@/api/admin.apiClient";
import { SuccessResponse } from "./utils";

const battle = {
    async save(params: { [s: string]: any }) {
        const api = await getAdminApiInstance();
        try {
            const response = await api.post("schedule/battle/save", params);
            return response.data as SuccessResponse;
        } catch (error: any) {
            throw new Error(error);
        }
    }
}

const scheduleActions = {
    battle,
}

export default scheduleActions;