import { Request } from "express";
import jawiDB from "../services/knexJawiDB";
import dataTableQuery, { DataTableRequest } from "../utils/datatable";
import middleware from "../config/middleware";
import logger from "../services/logger";

const eventDetailRepository = {
    async list(params: DataTableRequest) {
        const baseQuery = jawiDB("event_detail")
            .innerJoin("kategori", "kategori.id", "event_detail.kategori_id")
            .innerJoin("gender", "gender.id", "event_detail.gender_id")
            .innerJoin("golongan", "golongan.id", "event_detail.golongan_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "event_detail.kelas_id")
            .select(
                "kategori.name as kategori",
                "golongan.name as golongan",
                "gender.alias as gender",
                "kelas_tdg.name as kelas",
                jawiDB.raw(`(SELECT COUNT(ep.id) FROM event_peserta ep WHERE ep.event_detail_id = event_detail.id LIMIT 1) as athlete_count`),
                "event_detail.min",
                "event_detail.sec",
                "event_detail.id",
                "event_detail.max_babak",
            );


        let sortDir = "";
        let sortColumn = "";

        params.columns.forEach(item => {
            if (item.sortDir !== "") {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });

        if (sortColumn !== "" && sortDir !== "") baseQuery.orderBy(sortColumn, sortDir);

        const countQuery = jawiDB("event_detail")
            .innerJoin("kategori", "kategori.id", "event_detail.kategori_id")
            .innerJoin("gender", "gender.id", "event_detail.gender_id")
            .innerJoin("golongan", "golongan.id", "event_detail.golongan_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "event_detail.kelas_id")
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

    },

    async editPorperties(params: { round: number | null, min: string | null, sec: string | null, id: string[] }, req: Request) {
        try {
            const user = await middleware.getInfoByToken(req);
            const data = {
                ...(params.round !== null ? { max_babak: params.round } : {}),
                ...(params.min !== null ? { min: params.min } : {}),
                ...(params.sec !== null ? { sec: params.sec } : {}),
                updated_by: user.id,
            }

            if (Object.keys(data).length < 1) throw new Error("No Properties selected");

            await jawiDB.transaction(async (trx) => {
                for (let i = 0; i < params.id.length; i++) {
                    // check event detail before update
                    const eventDetailData = await trx("event_detail").where({ id: params.id[i] }).first();

                    if (!eventDetailData?.id) throw new Error("Category not found");

                    await trx("event_detail").where({ id: params.id[i] }).update(data);

                    await logger.save("event_detail", data, params.id[i], "update");
                }
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },

    async all() {
        const data: { id: string, kategori: string, golongan: string, gender: string, kelas: string | null }[] = await jawiDB("event_detail")
            .innerJoin("kategori", "kategori.id", "event_detail.kategori_id")
            .innerJoin("gender", "gender.id", "event_detail.gender_id")
            .innerJoin("golongan", "golongan.id", "event_detail.golongan_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "event_detail.kelas_id")
            .select(
                "event_detail.id",
                "kategori.name as kategori",
                "golongan.name as golongan",
                "gender.alias as gender",
                "kelas_tdg.name as kelas",
            )
            .orderBy("golongan.name", "asc")
            .orderBy("gender.alias", "asc")
            .orderBy("kategori.name", "asc")
            .orderBy("kelas_tdg.name", "asc");

        return data;
    }
}

export default eventDetailRepository;