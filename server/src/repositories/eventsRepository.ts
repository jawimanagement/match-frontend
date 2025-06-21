import jawiDB from "../services/knexJawiDB"
import { DataTableRequest } from "../utils/datatable";

export type EditEventParams = {
    arena: string;
    certificatePrefix?: string;
    date: string[],
    id: string;
    name: string;
}

const eventsRepository = {
    async all() {
        const data = await jawiDB("events")
            .select("id", "name")
            .orderBy("name", "asc");

        return data as { id: string, name: string }[];
    },

    async list(params: DataTableRequest) {
        const baseQuery = jawiDB("events")
            .select(
                "events.id",
                "events.name",
                "events.date_start",
                "events.date_end",
                jawiDB.raw(`(
                SELECT COUNT(ep.id)
                FROM event_peserta ep
                WHERE ep.event_id = events.id AND ep.status = 1
                ) as athlete_count`),
                jawiDB.raw(`(
                SELECT COUNT(ek.id)
                FROM event_kontingen ek
                WHERE ek.event_id = events.id AND ek.status = 1
                ) as contingent_count`),
            );

        const applySearchFilter = (builder: any) => {
            const searchValue = `%${params.search.value}%`;

            if (params.search.value !== "") {
                if (params.search.column !== "") {
                    builder.where(params.search.column, "like", searchValue);
                } else {
                    params.columns.forEach((col, index) => {
                        if (col.searchable) {
                            if (index === 0) {
                                builder.where(col.name, "like", searchValue);
                            } else {
                                builder.orWhere(col.name, "like", searchValue);
                            }
                        }
                    });
                }
            }
        };

        let sortDir = "";
        let sortColumn = "";

        params.columns.forEach(item => {
            if (item.sortDir !== "") {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });

        const countQuery = jawiDB("events").count({ total: "*" });
        countQuery.where((builder) => applySearchFilter(builder));

        // Apply same filters to main query
        baseQuery.where((builder) => applySearchFilter(builder));

        // Now apply pagination to baseQuery
        baseQuery.limit(params.limit).offset(params.offset);

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        return { list, total, query: baseQuery.toQuery() };
    },

    async info(id: string) {
        try {
            const data = await jawiDB("events").select("id", "name", "date_start", "date_end", "arena", "certificate_prefix").where({ id }).first();
            if (!data?.id) {
                throw new Error("Event not found");
            }

            return data;
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },

    async update(params: EditEventParams) {
        try {
            const data = await jawiDB("events").select("id").where({ id: params.id }).first();
            const { name, arena, certificatePrefix: certificate_prefix, date } = params;
            const date_start = data[0];
            const date_end = data[1];
            if (data?.id) {
                await jawiDB.transaction(async (trx) => {
                    await trx("events").where({ id: params.id }).update({
                        name,
                        arena,
                        certificate_prefix,
                        date_start,
                        date_end,
                    });
                });
            } else {
                throw new Error("Event not found");
            }
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },

    async resetData(id: string) {
        try {
            const event = await jawiDB("events").select("*").where({ id }).first();
            if (event?.id) {
                await jawiDB.transaction(async (trx) => {
                    // delete event winner first
                    await trx("winner").where({ "event_id": id }).delete();
                    // delete event jadwal first
                    await trx("jadwal").where({ "event_id": id }).delete();
                    // delete event undian then
                    await trx("undian").where({ "event_id": id }).delete();
                    // get peserta data
                    const pesertaData = await trx("event_peserta")
                        .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
                        .select("event_peserta.peserta_id")
                        .where({ "event_peserta.event_id": id })
                        .groupBy("event_peserta.peserta_id");

                    for (let i = 0; i < pesertaData.length; i++) {
                        // delete event peserta
                        await trx("event_peserta").where({ "peserta_id": pesertaData[i].peserta_id }).delete();
                        // delete peserta
                        await trx("peserta").where({ "id": pesertaData[i].peserta_id }).delete();
                    }

                    // get contingent data
                    const contingentData = await trx("event_kontingen")
                        .innerJoin("kontingen", "kontingen.id", "event_kontingen.kontingen_id")
                        .select("event_kontingen.kontingen_id")
                        .where({ "event_kontingen.event_id": id })
                        .groupBy("event_kontingen.kontingen_id");

                    for (let i = 0; i < contingentData.length; i++) {
                        // delete event kontingen
                        await trx("event_kontingen").where({ "kontingen_id": contingentData[i].kontingen_id }).delete();
                        // delete peserta
                        await trx("kontingen").where({ "id": contingentData[i].kontingen_id }).delete();
                    }

                    // delete event detail data
                    await trx("event_detail").where({ "event_id": id }).delete();
                });
            } else {
                throw new Error("Event not found");
            }
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
}

export default eventsRepository;