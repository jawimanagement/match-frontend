import getAdminApiInstance from "@/api/admin.apiClient";
import { DataResponse, SuccessResponse } from "./utils";

const info = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/info", { id });
        return response.data as DataResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const getTeamMembers = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/get-team-members", { id });
        return response.data as DataResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const getByDetail = async (params: { [s: string]: any }) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/get-by-detail", params);
        return response.data as DataResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const remove = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/delete", { id });
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const updateGroupID = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/update-group-id", { id });
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const updateStatus = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/update-status", { id });
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const save = async (params: any) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/save", params);
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const saveTeamMembers = async (id: string, teamsId: string[]) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/save-team-members", { id, teamsId });
        return response.data as SuccessResponse;
    } catch (error: any) {
        throw new Error(error);
    }
}

const pesertaActions = {
    info,
    save,
    updateGroupID,
    remove,
    getTeamMembers,
    saveTeamMembers,
    getByDetail,
    updateStatus,
}

export default pesertaActions;