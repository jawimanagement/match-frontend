import getAdminApiInstance from "@/api/admin.apiClient";

const all = async () => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.get("kelas/all");
        return response.data;
    } catch (error: any) {
        throw new Error(error);
    }
}

const kelasActions = {
    all,
}

export default kelasActions;