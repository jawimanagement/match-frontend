import type { DataResponse } from "./admin/utils";
import { toError } from "@/shared/errors";
import { getScoringClient as getApiInstance } from "@/application/ports/http"

/** @param {{eventID : string, arena : string}} param */
export const getScoreTanding = async ({ eventID, arena }: { eventID: string; arena: string }) => {
    const api = await getApiInstance();
    try {
        const response = await api.get<DataResponse>(`nilai/tanding/get-score/${eventID}/${arena}`);

        return response.data;
    } catch (error) {
        throw toError(error);
    }
}

/** @param {{eventID : string, arena : string, categoryID : string}} param */
export const getScoreSeni = async ({ eventID, arena, categoryID }: { eventID: string; arena: string; categoryID: string }) => {
    const api = await getApiInstance();
    try {
        const response = await api.get<DataResponse>(`nilai/seni/get-score/${eventID}/${arena}/${categoryID}`);

        return response.data;
    } catch (error) {
        throw toError(error);
    }
}

/** @param {{eventID : string, arena : string, categoryID : string}} param */
export const getFinalScoreSeni = async ({ eventID, arena, categoryID }: { eventID: string; arena: string; categoryID: string }) => {
    const api = await getApiInstance();
    try {
        const response = await api.get<DataResponse>(`nilai/seni/get-final-score/${eventID}/${arena}/${categoryID}`);

        return response.data;
    } catch (error) {
        throw toError(error);
    }
}

export const getLastJudgeScoreTanding = async (jadwalID: string) => {
    const api = await getApiInstance();
    try {
        const response = await api.get<DataResponse>(`nilai/tanding/last-score/${jadwalID}`);
        return response.data;
    } catch (error) {
        throw toError(error);
    }
}