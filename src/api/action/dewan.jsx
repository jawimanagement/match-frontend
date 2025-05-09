import getApiInstance from "../apiClient"

/**
 * 
 * @param {{eventID : string, arena : string}} param 
 * @returns {Promise<any>}
 * @throws {Error}
 */
export const getJadwalTanding = async ({ eventID, arena }) => {
    const api = await getApiInstance();
    try {
        const response = await api.get(`dewan/tanding/monitor/${eventID}/${arena}`);
        return response.data;
    } catch (error) {
        throw new Error(error);
    }
}
/**
 * 
 * @param {{eventID : string, arena : string, kategoriID : string, userID : string}} param 
 * @returns {Promise<any>}
 * @throws {Error}
 */
export const getJadwalTGR = async ({ eventID, arena, kategoriID, userID }) => {
    const api = await getApiInstance();
    try {
        const response = await api.get(`dewan/seni/monitor/${eventID}/${arena}/${kategoriID}/${userID}`);
        return response.data;
    } catch (error) {
        throw new Error(error);
    }
}

export const getNotificationTanding = async (/** @type {string} */ jadwalID) => {
    const api = await getApiInstance();
    try {
        const response = await api.get(`dewan/tanding/get-notification/${jadwalID}`);
        return response.data;
    } catch (error) {
        throw new Error(error);
    }
}