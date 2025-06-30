import jawiDB from "../services/knexJawiDB";
import dataTableQuery, { DataTableRequest } from "../utils/datatable";

/**
 * @todo fixing MVP list query
 */

const mvpRepository = {
    async list(params: DataTableRequest) {
        const baseQuery = jawiDB("jadwal")
            .innerJoin("event_peserta", "event_peserta.id", "jadwal.winner")
            .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
            .innerJoin("kategori", "jadwal.kategori_id", "kategori.id")
            .innerJoin("golongan", "jadwal.golongan_id", "golongan.id")
            .innerJoin("gender", "gender.id", "jadwal.gender_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "jadwal.kelas_id")
            .select(
                "jadwal.id",
                jawiDB.raw("(SELECT j.winner FROM jadwal j WHERE j.winner = event_peserta.group_id ORDER BY FIELD(j.cualification, 3, 2) LIMIT 1) as winner"),
                "jadwal.pool",
                "jadwal.winner",
                "jadwal.partai",

                "event_peserta.group_id",

                jawiDB.raw("IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalScore"),

                jawiDB.raw("IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.bina.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.bina.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalBinaScore"),

                jawiDB.raw("IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.hukum.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.hukum.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalHukumScore"),

                jawiDB.raw("IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.peringatan.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.peringatan.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalPeringatanScore"),

                jawiDB.raw("IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.jatuh.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.jatuh.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalJatuhanScore"),

                jawiDB.raw("IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.tendang.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.tendang.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalTendanganScore"),

                jawiDB.raw("IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.pukul.red')) FROM jadwal j WHERE j.red_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) + IFNULL((SELECT SUM(JSON_VALUE(j.score, '$.pukul.blue')) FROM jadwal j WHERE j.blue_corner = event_peserta.group_id AND j.score IS NOT NULL), 0) as totalPukulanScore"),

                jawiDB.raw("(SELECT p.name FROM peserta p INNER JOIN event_peserta ep ON ep.peserta_id = p.id WHERE ep.group_id = event_peserta.group_id LIMIT 1) as pesertaName"),

                "event_kontingen.name as kontingen",

                jawiDB.raw("(SELECT j.cualification FROM jadwal j WHERE j.winner = event_peserta.group_id ORDER BY FIELD(j.cualification, 3, 2) LIMIT 1) as cualification"),
            )
            .whereRaw("jadwal.winner NOT IN (SELECT w.group_id FROM winner w WHERE w.level IN (2, 3, 4) AND w.event_detail_id = event_peserta.event_detail_id)")
            .whereIn("jadwal.cualification", [2, 3]) // semi final and grand final
            .where({ "jadwal.schedule_type": 1 })
            .whereRaw("jadwal.score IS NOT NULL")
            .groupBy("jadwal.winner");

        baseQuery.where(builder => {
            dataTableQuery.searchQuery(builder, params);
            dataTableQuery.filtersQuery(builder, params);
        });

        let sortDir = "";
        let sortColumn = "";

        params.columns.forEach(item => {
            if (item.sortDir !== "") {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });

        if (sortColumn !== "" && sortDir !== "") baseQuery.orderBy(sortColumn, sortDir);

        const countQuery = jawiDB("jadwal")
            .innerJoin("event_peserta", "event_peserta.id", "jadwal.winner")
            .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
            .innerJoin("kategori", "jadwal.kategori_id", "kategori.id")
            .innerJoin("golongan", "jadwal.golongan_id", "golongan.id")
            .innerJoin("gender", "gender.id", "jadwal.gender_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "jadwal.kelas_id")
            .whereRaw("jadwal.winner NOT IN (SELECT w.group_id FROM winner w WHERE w.level IN (2, 3, 4) AND w.event_detail_id = event_peserta.event_detail_id)")
            .whereIn("jadwal.cualification", [2, 3]) // semi final and grand final
            .where({ "jadwal.schedule_type": 1 })
            .whereRaw("jadwal.score IS NOT NULL")
            .modify(builder => {
                dataTableQuery.searchQuery(builder, params);
                dataTableQuery.filtersQuery(builder, params);
            })
            .countDistinct({ total: "jadwal.winner" });

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        return { list, total, query: baseQuery.toQuery() };
    }
};

export default mvpRepository;