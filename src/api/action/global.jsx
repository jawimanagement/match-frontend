import getApiInstance from "../apiClient"

export const getUsers = async () => {
    const api = await getApiInstance();
    try {
        const response = await api.get('user/get-users');
        return response.data;
    } catch (error) {
        throw new Error(error);
    }
}

export const getEvents = async () => {
    const api = await getApiInstance();
    try {
        const response = await api.get('event/get-all');
        return response.data;
    } catch (error) {
        throw new Error(error);
    }
}

/**
 * 
 * @param {{eventID : string, arena : string}} param
 * @returns {Promise<any>}
 * @throws {Error}
 */
export const getActiveSchedule = async ({ eventID, arena }) => {
    const api = await getApiInstance();
    try {
        const response = await api.get(`getActiveScheduleByArena/${eventID}/${arena}`);

        return response.data;
    } catch (error) {
        throw new Error(error)
    }
}