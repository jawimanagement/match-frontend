import mainDB from "../services/knexMainDB"

const kategoriRepository = {
    async all() {
        const data = await mainDB("kategori")
            .select("id", "name")
            .orderBy("name", "asc");

        return data as { id: string, name: string }[];
    },
}

export default kategoriRepository;