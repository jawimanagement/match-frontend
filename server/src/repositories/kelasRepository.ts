import jawiDB from "../services/knexJawiDB"

const kelasRepository = {
    async all() {
        const data = await jawiDB("kelas_tdg")
            .select("id", "name")
            .orderBy("name", "asc");

        return data as { id: string, name: string }[];
    },
}

export default kelasRepository;