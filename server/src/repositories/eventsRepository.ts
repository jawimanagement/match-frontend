import jawiDB from "../services/knexJawiDB"

const eventsRepository = {
    async all() {
        const data = await jawiDB("events")
            .select("id", "name")
            .orderBy("name", "asc");

        return data as { id: string, name: string }[];
    },
}

export default eventsRepository;