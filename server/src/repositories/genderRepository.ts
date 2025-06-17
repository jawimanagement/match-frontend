import jawiDB from "../services/knexJawiDB"

const genderRepository = {
    async all() {
        const data = await jawiDB("gender")
            .select("id", "alias as name")
            .orderBy("alias", "asc");

        return data as { id: string, name: string }[];
    },
}

export default genderRepository;