import mainDB from "../services/knexMainDB"

const golonganRepository = {
    async all() {
        const data = await mainDB("golongan")
            .select("id", "name")
            .orderBy("name", "asc");

        return data as { id: string, name: string }[];
    },
}

export default golonganRepository;