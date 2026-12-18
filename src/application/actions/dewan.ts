import type { DataResponse } from "./admin/utils";
import { toError } from "@/shared/errors";
import { getScoringClient as getApiInstance } from "@/application/ports/http"

/**
 * 
 * @param {{eventID : string, arena : string}} param 
 * @returns {Promise<any>}
 * @throws {Error}
 */
export const getJadwalTanding = async ({ eventID, arena }: { eventID: string; arena: string }) => {
    const api = await getApiInstance();
    try {
        const response = await api.get<DataResponse>(`dewan/tanding/monitor/${eventID}/${arena}`);
        return response.data;
    } catch (error) {
        throw toError(error);
    }
}
/**
 * 
 * @param {{eventID : string, arena : string, categoryID : string, userID : string}} param 
 * @returns {Promise<any>}
 * @throws {Error}
 */
export const getJadwalTGR = async ({ eventID, arena, categoryID, userID }: { eventID: string; arena: string; categoryID: string; userID: string }) => {
    const api = await getApiInstance();
    try {
        const response = await api.get<DataResponse>(`dewan/seni/monitor/${eventID}/${arena}/${categoryID}/${userID}`);
        return response.data;
    } catch (error) {
        throw toError(error);
    }
}

export const getNotificationTanding = async (jadwalID: string) => {
    const api = await getApiInstance();
    try {
        const response = await api.get<DataResponse>(`dewan/tanding/get-notification/${jadwalID}`);
        return response.data;
    } catch (error) {
        throw toError(error);
    }
}