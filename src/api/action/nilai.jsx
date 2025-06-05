import getApiInstance from "../apiClient"

/** @param {{eventID : string, arena : string}} param */
export const getScoreTanding = async ({ eventID, arena }) => {
    const api = await getApiInstance();
    try {
        const response = await api.get(`nilai/tanding/get-score/${eventID}/${arena}`);

        return response.data;
    } catch (error) {
        throw new Error(error);
    }
}

/** @param {{eventID : string, arena : string, kategoriID : string}} param */
export const getScoreSeni = async ({ eventID, arena, kategoriID }) => {
    const api = await getApiInstance();
    try {
        const response = await api.get(`nilai/seni/get-score/${eventID}/${arena}/${kategoriID}`);

        return response.data;
    } catch (error) {
        throw new Error(error);
    }
}

/** @param {{eventID : string, arena : string, kategoriID : string}} param */
export const getFinalScoreSeni = async ({ eventID, arena, kategoriID }) => {
    const api = await getApiInstance();
    try {
        const response = await api.get(`nilai/seni/get-final-score/${eventID}/${arena}/${kategoriID}`);

        return response.data;
    } catch (error) {
        throw new Error(error);
    }
}

export const getLastJudgeScoreTanding = async (/** @type {string} */ jadwalID) => {
    const api = await getApiInstance();
    try {
        const response = await api.get(`nilai/tanding/last-score/${jadwalID}`);
        return response.data;
    } catch (error) {
        throw new Error(error);
    }
}