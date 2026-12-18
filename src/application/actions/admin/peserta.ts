import type { AdminParticipantInfo, SaveParticipantParams, ParticipantDetailParams } from "@/domain/entities";
import { toError } from "@/shared/errors";
import { getAdminClient as getAdminApiInstance } from "@/application/ports/http";
import { type DataResponse, type SuccessResponse } from "@/application/actions/admin/utils";

const info = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/info", { id });
        return response.data as DataResponse<AdminParticipantInfo>;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const getTeamMembers = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/get-team-members", { id });
        return response.data as DataResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const getByDetail = async (params: ParticipantDetailParams) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/get-by-detail", params);
        return response.data as DataResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const remove = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/delete", { id });
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const updateGroupID = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/update-group-id", { id });
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const updateStatus = async (id: string) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/update-status", { id });
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const save = async (params: SaveParticipantParams) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/save", params);
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
    }
}

const saveTeamMembers = async (id: string, teamsId: string[]) => {
    const api = await getAdminApiInstance();
    try {
        const response = await api.post("event/peserta/save-team-members", { id, teamsId });
        return response.data as SuccessResponse;
    } catch (error: unknown) {
        throw toError(error);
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