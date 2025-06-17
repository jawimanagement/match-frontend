import getAdminApiInstance from "@/api/admin.apiClient";

const all = async () => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.get("gender/all");
        return response.data;
    } catch (error: any) {
        throw new Error(error);
    }
}

const genderActions = {
    all,
}

export default genderActions;