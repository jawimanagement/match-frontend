import jawiDB from "../services/knexJawiDB"

const golonganRepository = {
    async all() {
        const data = await jawiDB("golongan")
            .select("id", "name")
            .orderBy("name", "asc");

        return data as { id: string, name: string }[];
    },
}

export default golonganRepository;