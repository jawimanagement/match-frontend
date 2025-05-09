import getApiInstance from "../apiClient"

export const loginAction = async (params) => {
    const api = await getApiInstance();
    try {
        const response = await api.post("auth/authWithAccessPin", params);
        return response.data;
    } catch (error) {
        throw new Error(error);
    }
}

/**
 * 
 * @param {{id : string, userLoginID : string}} param
 * @returns {Promise<any>}
 * @throws {Error}
 */
export const logoutAction = async ({ id, userLoginID }) => {
    const api = await getApiInstance();
    try {
        const response = await api.post('auth/logout', { id: id, user_login_id: userLoginID });
        return response.data;
    } catch (error) {
        throw new Error(error);
    }
}