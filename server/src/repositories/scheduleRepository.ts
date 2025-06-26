import { Request } from "express";
import dataTableQuery, { DataTableRequest } from "../utils/datatable";
import jawiDB from "../services/knexJawiDB";
import customFunctions from "../utils/customFunctions";

/**
 * @todo save Schedule logic
 * @todo update Schedule logic
 * @todo delete Schedule logic
 * @todo get Schedule by ID logic
 */

const batlle = {
    async list(params: DataTableRequest) {
        const baseQuery = jawiDB("jadwal")
            .innerJoin("kategori", "jadwal.kategori_id", "kategori.id")
            .innerJoin("golongan", "jadwal.golongan_id", "golongan.id")
            .innerJoin("gender", "gender.id", "jadwal.gender_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "jadwal.kelas_id")
            .select(
                "jadwal.id",
                "jadwal.status",
                "jadwal.partai",
                "jadwal.cualification",
                "jadwal.arena",
                "jadwal.pool",
                "jadwal.winner",
                "jadwal.score",
                'jadwal.sesi',
                'jadwal.red_corner',
                'jadwal.blue_corner',
                'gender.alias as gender',
                'golongan.name as group',
                'kategori.name as kategori',
                'kelas_tdg.name as kelas',
            )
            .where({ "jadwal.schedule_type": 1 });

        baseQuery.where(builder => {
            dataTableQuery.searchQuery(builder, params);
            dataTableQuery.filtersQuery(builder, params);
        });

        // ✅ Apply sort
        let sortDir = "";
        let sortColumn = ""; // default sort
        params.columns.forEach(item => {
            if (item.sortDir !== "") {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });

        if (sortColumn !== "" && sortDir !== "") baseQuery.orderBy(sortColumn, sortDir);

        // ✅ Apply pagination
        baseQuery.limit(params.limit).offset(params.offset);

        const countQuery = jawiDB("jadwal")
            .innerJoin("kategori", "jadwal.kategori_id", "kategori.id")
            .innerJoin("golongan", "jadwal.golongan_id", "golongan.id")
            .innerJoin("gender", "gender.id", "jadwal.gender_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "jadwal.kelas_id")
            .count({ total: "*" })
            .where({ "jadwal.schedule_type": 1 });

        countQuery.where(builder => {
            dataTableQuery.searchQuery(builder, params);
            dataTableQuery.filtersQuery(builder, params);
        });

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        for (let i = 0; i < list.length; i++) {
            [list[i].blue_corner, list[i].red_corner].forEach(async (item, idx) => {
                const corner = idx === 1 ? "blue_athletes" : "red_athletes";
                const contingent = idx === 1 ? "contingent_blue" : "contingent_red";
                const pesertaData: { name: string, kontingen: string }[] = await jawiDB("event_peserta")
                    .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
                    .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
                    .select("peserta.name", "event_kontingen.name as kontingen")
                    .where({ "event_peserta.group_id": item as string });

                const athleteName: { name: string }[] = pesertaData.map(item => ({ name: item.name }));

                if (athleteName.length > 0) {
                    let athleteArray: string[] = [];
                    if (athleteName.length > 1) {
                        athleteArray = customFunctions.getLongestWord(athleteName);
                    } else if (athleteName.length === 1) {
                        athleteArray = [athleteName[0].name];
                    }

                    list[i][contingent] = pesertaData[0].kontingen;
                    list[i][corner] = athleteArray.join(", ");
                }
            });

            list[i].score = list[i].score !== null ? JSON.parse(list[i].score) : { red: 0, blue: 0 };
        }

        return { list, total, query: baseQuery.toQuery() };
    },
}

const pool = {
    async list(params: DataTableRequest, req: Request) { },
}

const scheduleRepository = {
    batlle,
    pool,
}

export default scheduleRepository;