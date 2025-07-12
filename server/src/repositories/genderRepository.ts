import mainDB from "../services/knexMainDB"

const genderRepository = {
    async all() {
        const data = await mainDB("gender")
            .select("id", "alias as name")
            .orderBy("alias", "asc");

        return data as { id: string, name: string }[];
    },
}

export default genderRepository;