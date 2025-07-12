import mainDB from "../services/knexMainDB";

export const getAllUser = async () => {
    const data = await mainDB("user")
        .select("id", "name", "username", "created_by", "role_id")
        .whereIn("role_id", [1, 2, 3])
        .orderBy("name", "asc")
        .limit(10)

    return data;
}