import jawiDB from "../services/knexJawiDB"

const kategoriRepository = {
    async all() {
        const data = await jawiDB("kategori")
            .select("id", "name")
            .orderBy("name", "asc");

        return data as { id: string, name: string }[];
    },
}

export default kategoriRepository;