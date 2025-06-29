import getAdminApiInstance from "@/api/admin.apiClient";
import { DataResponse } from "./utils";

const dataDashboard = async () => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.get("/user/dashboard");
        return response.data as DataResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const userActions = {
    dataDashboard,
};

export default userActions;