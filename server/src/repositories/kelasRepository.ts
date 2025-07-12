import mainDB from "../services/knexMainDB"

const kelasRepository = {
    async all() {
        const data = await mainDB("kelas_tdg")
            .select("id", "name")
            .orderBy("name", "asc");

        return data as { id: string, name: string }[];
    },
}

export default kelasRepository;