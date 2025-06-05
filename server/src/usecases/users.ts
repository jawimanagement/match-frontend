import jawiDB from "../services/knexJawiDB";


export const getAllUser = async () => {
    const data = await jawiDB("user")
        .select("id", "name", "username", "created_by", "role_id")
        .whereIn("role_id", [1, 2, 3])
        .orderBy("name", "asc")
        .limit(10)

    return data;
}