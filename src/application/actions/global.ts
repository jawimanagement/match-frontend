import type { DataResponse } from "./admin/utils";
import { toError } from "@/shared/errors";
import { getScoringClient as getApiInstance } from "@/application/ports/http"

export const getUsers = async () => {
    const api = await getApiInstance();
    try {
        const response = await api.get<DataResponse>('user/get-users');
        return response.data;
    } catch (error) {
        throw toError(error);
    }
}

export const getEvents = async () => {
    const api = await getApiInstance();
    try {
        const response = await api.get<DataResponse>('event/get-all');
        return response.data;
    } catch (error) {
        throw toError(error);
    }
}

/**
 * 
 * @param {{eventID : string, arena : string}} param
 * @returns {Promise<any>}
 * @throws {Error}
 */
export const getActiveSchedule = async ({ eventID, arena }: { eventID: string; arena: string }) => {
    const api = await getApiInstance();
    try {
        const response = await api.get<DataResponse>(`getActiveScheduleByArena/${eventID}/${arena}`);

        return response.data;
    } catch (error) {
        throw toError(error)
    }
}