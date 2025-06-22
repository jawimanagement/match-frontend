import getAdminApiInstance from "@/api/admin.apiClient";
import { DataResponse } from "./utils";

const all = async () => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.get("gender/all");
        return response.data as DataResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const genderActions = {
    all,
}

export default genderActions;