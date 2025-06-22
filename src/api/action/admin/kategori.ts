import getAdminApiInstance from "@/api/admin.apiClient";
import { DataResponse } from "./utils";

const all = async () => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.get("kategori/all");
        return response.data as DataResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const kategoriActions = {
    all,
}

export default kategoriActions;