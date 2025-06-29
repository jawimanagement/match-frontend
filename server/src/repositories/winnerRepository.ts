import jawiDB from "../services/knexJawiDB";
import dataTableQuery, { DataTableRequest } from "../utils/datatable";

/**
 * @todo filter medal results with rules iff exist
 */

const winnerRepository = {
    async list(params: DataTableRequest) {
        const baseQuery = jawiDB("winner")
            .innerJoin("event_detail", "event_detail.id", "winner.event_detail_id")
            .innerJoin("event_peserta", "event_peserta.group_id", "winner.group_id")
            .innerJoin("event_kontingen", "event_kontingen.id", "winner.kontingen_id")
            .innerJoin("kategori", "kategori.id", "event_detail.kategori_id")
            .innerJoin("gender", "gender.id", "event_detail.gender_id")
            .innerJoin("golongan", "golongan.id", "event_detail.golongan_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "event_detail.kelas_id")
            .select(
                "winner.id",
                "kategori.name as kategori",
                "golongan.name as golongan",
                "gender.alias as gender",
                "kelas_tdg.name as kelas",
                "winner.level",
                "winner.status",
                "winner.group_id",
                "event_kontingen.name as kontingen",
            )

        let sortDir = "";
        let sortColumn = "";

        params.columns.forEach(item => {
            if (item.sortDir !== "") {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });

        if (sortColumn !== "" && sortDir !== "") baseQuery.orderBy(sortColumn, sortDir);

        const countQuery = jawiDB("winner")
            .count({ total: "*" })
            .innerJoin("event_detail", "event_detail.id", "winner.event_detail_id")
            .innerJoin("event_peserta", "event_peserta.group_id", "winner.group_id")
            .innerJoin("event_kontingen", "event_kontingen.id", "winner.kontingen_id")
            .innerJoin("kategori", "kategori.id", "event_detail.kategori_id")
            .innerJoin("gender", "gender.id", "event_detail.gender_id")
            .innerJoin("golongan", "golongan.id", "event_detail.golongan_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "event_detail.kelas_id");

        countQuery.where((builder) => dataTableQuery.searchQuery(builder, params));
        countQuery.where((builder) => dataTableQuery.filtersQuery(builder, params));

        // Apply same filters to main query
        baseQuery.where((builder) => dataTableQuery.searchQuery(builder, params));

        // Apply same filters to main query
        baseQuery.where((builder) => dataTableQuery.filtersQuery(builder, params));

        // Now apply pagination to baseQuery
        baseQuery.limit(params.limit).offset(params.offset);

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        // ✅ 6. Enrich athlete names (optional)
        for (let i = 0; i < list.length; i++) {
            const pesertaData: { name: string }[] = await jawiDB("event_peserta")
                .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
                .select("peserta.name")
                .where({ "event_peserta.group_id": list[i]?.group_id as string });

            if (pesertaData.length > 0) {
                list[i]["athletes"] = pesertaData.map(item => item.name);
            }
        }

        return { list, total, query: baseQuery.toQuery() };
    },

    async listMedals(params: DataTableRequest) {
        const baseQuery = jawiDB("event_kontingen")
            .innerJoin("events", "events.id", "event_kontingen.event_id")
            .select(
                "event_kontingen.id",
                "event_kontingen.name",
                jawiDB.raw(`(SELECT COUNT(w.id) FROM winner w WHERE w.kontingen_id = event_kontingen.id AND w.level IN (3, 4) LIMIT 1) as bronze`),
                jawiDB.raw(`(SELECT COUNT(w.id) FROM winner w WHERE w.kontingen_id = event_kontingen.id AND w.level = 2 LIMIT 1) as silver`),
                jawiDB.raw(`(SELECT COUNT(w.id) FROM winner w WHERE w.kontingen_id = event_kontingen.id AND w.level = 1 LIMIT 1) as gold`),
                jawiDB.raw(`(SELECT COUNT(w.id) FROM winner w WHERE w.kontingen_id = event_kontingen.id AND w.level IN (1, 2, 3, 4) LIMIT 1) as total`),
            )
            .where({ "event_kontingen.status": 1 })
            .orderByRaw(`(SELECT COUNT(w.id) FROM winner w WHERE w.kontingen_id = event_kontingen.id AND w.level IN (1, 2, 3, 4) LIMIT 1) DESC`)
            .orderByRaw(`(SELECT COUNT(w.id) FROM winner w WHERE w.kontingen_id = event_kontingen.id AND w.level = 1 LIMIT 1) DESC`)
            .orderByRaw(`(SELECT COUNT(w.id) FROM winner w WHERE w.kontingen_id = event_kontingen.id AND w.level = 2 LIMIT 1) DESC`)
            .orderByRaw(`(SELECT COUNT(w.id) FROM winner w WHERE w.kontingen_id = event_kontingen.id AND w.level IN (3, 4) LIMIT 1) DESC`)

        let sortDir = "";
        let sortColumn = "";

        params.columns.forEach(item => {
            if (item.sortDir !== "") {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });

        if (sortColumn !== "" && sortDir !== "") baseQuery.orderBy(sortColumn, sortDir);

        const countQuery = jawiDB("event_kontingen")
            .innerJoin("events", "events.id", "event_kontingen.event_id")
            .where({ "event_kontingen.status": 1 })
            .count({ total: "*" });

        countQuery.where((builder) => dataTableQuery.searchQuery(builder, params));
        countQuery.where((builder) => dataTableQuery.filtersQuery(builder, params));

        // Apply same filters to main query
        baseQuery.where((builder) => dataTableQuery.searchQuery(builder, params));

        // Apply same filters to main query
        baseQuery.where((builder) => dataTableQuery.filtersQuery(builder, params));

        // Now apply pagination to baseQuery
        baseQuery.limit(params.limit).offset(params.offset);

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        return { list, total, query: baseQuery.toQuery() };
    }
};

export default winnerRepository;