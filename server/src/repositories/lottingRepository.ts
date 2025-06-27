import e, { Request } from "express";
// import { ENV } from "../config/env";
import jawiDB from "../services/knexJawiDB";
import customFunctions from "../utils/customFunctions";
import dataTableQuery, { DataTableRequest } from "../utils/datatable";
import middleware from "../config/middleware";
import { randomUUID } from "crypto";
import logger from "../services/logger";

export interface SaveDrawParams {
    groupID: string[];
    detail: { kategoriId: string, golonganId: string, genderId: string, eventId: string, kelasId?: string };
}

const pool = {
    async list(params: DataTableRequest) {
        const result = await battle.list(params);
        return result;
    },
    async save(req: Request, params: SaveDrawParams) {
        try {
            const { kategoriId: kategori_id, golonganId: golongan_id, genderId: gender_id, eventId: event_id, kelasId: kelas_id } = params.detail;
            const user = await middleware.getInfoByToken(req);
            const undian_id: string = randomUUID();
            const uuid: string[] = Array.from({ length: params.groupID.length }, () => {
                return randomUUID();
            });
            // get pool number
            const getLatestPoolNumber = await jawiDB("undian")
                .select("pool")
                .where({ kategori_id, golongan_id, gender_id, event_id, kelas_id: typeof kelas_id === "undefined" ? null : kelas_id, undian_type: 2 })
                .orderBy("pool", "desc")
                .first();

            const latestPoolNumber: number = getLatestPoolNumber?.pool ? getLatestPoolNumber?.pool as number : 0;

            await jawiDB.transaction(async (trx) => {
                for (let i = 0; i < params.groupID.length; i++) {
                    // check group ID first before insert
                    const groups = await trx("undian")
                        .select("id")
                        .where({ "group_id": params.groupID[i], event_id })
                        .first();

                    if (groups?.id) {
                        throw new Error("Athlete already drawed");
                    }

                    // get kontingen ID
                    const kontingen = await trx("event_peserta")
                        .select("kontingen_id")
                        .where({ "group_id": params.groupID[i] })
                        .first();

                    if (!kontingen?.kontingen_id) {
                        throw new Error("Contingent not found");
                    }

                    const undianData = {
                        id: uuid[i],
                        undian_id,
                        event_id,
                        kategori_id,
                        golongan_id,
                        gender_id,
                        kelas_id: kelas_id || null,
                        group_id: params.groupID[i],
                        pool: latestPoolNumber + 1,
                        created_by: user.id,
                        kontingen_id: kontingen.kontingen_id as string,
                        noundi: i + 1,
                        undian_type: 2,
                    };
                    // insert then
                    await trx("undian").insert(undianData);

                    await logger.save("undian", undianData, undianData.id, "insert");
                }
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
    async listByUndian(params: DataTableRequest) {
        const baseQuery = jawiDB("undian")
            .innerJoin("kategori", "kategori.id", "undian.kategori_id")
            .innerJoin("golongan", "golongan.id", "undian.golongan_id")
            .innerJoin("gender", "gender.id", "undian.gender_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "undian.kelas_id")
            .innerJoin("event_peserta", "event_peserta.group_id", "undian.group_id")
            .select(
                "undian.undian_id as id",
                'kategori.name as kategori',
                'golongan.name as golongan',
                'gender.alias as gender',
                'kelas_tdg.name as kelas',
                'golongan.min_age',
                "undian.pool",
                jawiDB.raw(`(SELECT COUNT(u.id) FROM undian u WHERE u.undian_id = undian.undian_id AND u.undian_type = 2 GROUP BY u.undian_id LIMIT 1) as participant`)
            )
            .where({ "undian.undian_type": 2 })
            .groupBy("undian.undian_id");

        baseQuery.where(builder => {
            dataTableQuery.searchQuery(builder, params);
            dataTableQuery.filtersQuery(builder, params);
        });

        // ✅ 3. Apply sort
        let sortDir = "asc";
        let sortColumn = "event_peserta.group_id"; // default sort
        params.columns.forEach(item => {
            if (item.sortDir) {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });
        baseQuery.orderBy(sortColumn, sortDir);

        // ✅ 4. Apply pagination
        baseQuery.limit(params.limit).offset(params.offset);

        const groupCountQuery = jawiDB("undian")
            .innerJoin("kategori", "kategori.id", "undian.kategori_id")
            .innerJoin("golongan", "golongan.id", "undian.golongan_id")
            .innerJoin("gender", "gender.id", "undian.gender_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "undian.kelas_id")
            .innerJoin("event_peserta", "event_peserta.group_id", "undian.group_id")
            .where({ "undian.undian_type": 2 })
            .modify(builder => {
                dataTableQuery.searchQuery(builder, params);
                dataTableQuery.filtersQuery(builder, params);
            })
            .countDistinct({ total: "undian.undian_id" });

        const [countResultRaw] = await groupCountQuery;
        const total = Number((countResultRaw as any).total);

        const list = await baseQuery;

        return { list, total, query: baseQuery.toQuery() };
    },
    async remove(undian_id: string) {
        try {
            await jawiDB.transaction(async (trx) => {
                await trx("undian").where({ undian_id }).delete();
                await logger.save("undian", {}, undian_id, "delete");
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
}

const battle = {
    async list(params: DataTableRequest) {

        // ✅ 2. Base query: select paginated group_id results
        const baseQuery = jawiDB("event_peserta")
            .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
            .innerJoin("event_detail", "event_detail.id", "event_peserta.event_detail_id")
            .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
            .innerJoin("kategori", "kategori.id", "event_detail.kategori_id")
            .innerJoin("golongan", "golongan.id", "event_detail.golongan_id")
            .innerJoin("gender", "gender.id", "event_detail.gender_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "event_detail.kelas_id")
            .select(
                'event_peserta.status',
                'golongan.name as group',
                'kategori.name as category',
                'gender.alias as gender',
                'kelas_tdg.name as class',
                'event_kontingen.name as contingent',
                'event_peserta.peserta_id',
                'event_peserta.event_id',
                'event_peserta.group_id',
                'event_peserta.group_id as id',
                jawiDB.raw(`(CASE 
                WHEN (SELECT COUNT(ep.id) FROM event_peserta ep WHERE ep.group_id = event_peserta.group_id) < kategori.min_athlete THEN 0 
                WHEN (SELECT COUNT(ep.id) FROM event_peserta ep WHERE ep.group_id = event_peserta.group_id) > kategori.max_athlete THEN 2 
                ELSE 1 END) as group_count`)
            )
            .whereRaw(jawiDB.raw(`(SELECT COUNT(u.id) FROM undian u WHERE u.event_id = event_peserta.event_id AND u.group_id = event_peserta.group_id LIMIT 1) < 1`))
            .groupBy("event_peserta.group_id")

        baseQuery.where(builder => {
            dataTableQuery.searchQuery(builder, params);
            dataTableQuery.filtersQuery(builder, params);
        });

        // ✅ 3. Apply sort
        let sortDir = "asc";
        let sortColumn = "event_peserta.group_id"; // default sort
        params.columns.forEach(item => {
            if (item.sortDir) {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });
        baseQuery.orderBy(sortColumn, sortDir);

        // ✅ 4. Apply pagination
        baseQuery.limit(params.limit).offset(params.offset);

        // ✅ 5. Build the countQuery correctly — just count matching group_ids
        const groupCountQuery = jawiDB("event_peserta")
            .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
            .innerJoin("event_detail", "event_detail.id", "event_peserta.event_detail_id")
            .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
            .innerJoin("kategori", "kategori.id", "event_detail.kategori_id")
            .innerJoin("golongan", "golongan.id", "event_detail.golongan_id")
            .innerJoin("gender", "gender.id", "event_detail.gender_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "event_detail.kelas_id")
            .whereRaw(jawiDB.raw(`(SELECT COUNT(u.id) FROM undian u WHERE u.event_id = event_peserta.event_id AND u.group_id = event_peserta.group_id LIMIT 1) < 1`))
            .modify(builder => {
                dataTableQuery.searchQuery(builder, params);
                dataTableQuery.filtersQuery(builder, params);
            })
            .countDistinct({ total: "event_peserta.group_id" });

        const [countResultRaw] = await groupCountQuery;
        const total = Number((countResultRaw as any).total);

        const list = await baseQuery;

        // ✅ 6. Enrich athlete names (optional)
        for (let i = 0; i < list.length; i++) {
            const pesertaData: { name: string }[] = await jawiDB("event_peserta")
                .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
                .select("peserta.name")
                .where({ "event_peserta.group_id": list[i]?.group_id as string });

            if (pesertaData.length > 0) {
                let athleteArray: string[] = [];
                if (pesertaData.length > 1) {
                    athleteArray = customFunctions.getLongestWord(pesertaData);
                } else if (pesertaData.length === 1) {
                    athleteArray = [pesertaData[0].name];
                }
                list[i]["athletes"] = athleteArray.join(", ");
            }
        }

        return { list, total, query: baseQuery.toQuery() };
    },
    async save(req: Request, params: SaveDrawParams) {
        try {
            const { kategoriId: kategori_id, golonganId: golongan_id, genderId: gender_id, eventId: event_id, kelasId: kelas_id } = params.detail;
            const user = await middleware.getInfoByToken(req);
            const undian_id: string = randomUUID();
            const uuid: string[] = Array.from({ length: params.groupID.length }, () => {
                return randomUUID();
            });
            // get pool number
            const getLatestPoolNumber = await jawiDB("undian")
                .select("pool")
                .where({ kategori_id, golongan_id, gender_id, event_id, kelas_id: typeof kelas_id === "undefined" ? null : kelas_id, undian_type: 1 })
                .orderBy("pool", "desc")
                .first();

            const latestPoolNumber: number = getLatestPoolNumber?.pool ? getLatestPoolNumber?.pool as number : 0;

            await jawiDB.transaction(async (trx) => {
                for (let i = 0; i < params.groupID.length; i++) {
                    // check group ID first before insert
                    const groups = await trx("undian")
                        .select("id")
                        .where({ "group_id": params.groupID[i], event_id })
                        .first();

                    if (groups?.id) {
                        throw new Error("Athlete already drawed");
                    }

                    // get kontingen ID
                    const kontingen = await trx("event_peserta")
                        .select("kontingen_id")
                        .where({ "group_id": params.groupID[i] })
                        .first();

                    if (!kontingen?.kontingen_id) {
                        throw new Error("Contingent not found");
                    }

                    const undianData = {
                        id: uuid[i],
                        undian_id,
                        event_id,
                        kategori_id,
                        golongan_id,
                        gender_id,
                        kelas_id: kelas_id || null,
                        group_id: params.groupID[i],
                        pool: latestPoolNumber + 1,
                        created_by: user.id,
                        kontingen_id: kontingen.kontingen_id as string,
                        noundi: i + 1,
                        undian_type: 1,
                    };
                    // insert then
                    await trx("undian").insert(undianData);

                    await logger.save("undian", undianData, undianData.id, "insert");
                }
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
    async listByUndian(params: DataTableRequest) {
        const baseQuery = jawiDB("undian")
            .innerJoin("kategori", "kategori.id", "undian.kategori_id")
            .innerJoin("golongan", "golongan.id", "undian.golongan_id")
            .innerJoin("gender", "gender.id", "undian.gender_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "undian.kelas_id")
            .innerJoin("event_peserta", "event_peserta.group_id", "undian.group_id")
            .select(
                "undian.undian_id as id",
                'kategori.name as kategori',
                'golongan.name as golongan',
                'gender.alias as gender',
                'kelas_tdg.name as kelas',
                'golongan.min_age',
                "undian.pool",
                jawiDB.raw(`(SELECT COUNT(u.id) FROM undian u WHERE u.undian_id = undian.undian_id AND u.undian_type = 1 GROUP BY u.undian_id LIMIT 1) as participant`)
            )
            .where({ "undian.undian_type": 1 })
            .groupBy("undian.undian_id");

        baseQuery.where(builder => {
            dataTableQuery.searchQuery(builder, params);
            dataTableQuery.filtersQuery(builder, params);
        });

        // ✅ 3. Apply sort
        let sortDir = "asc";
        let sortColumn = "event_peserta.group_id"; // default sort
        params.columns.forEach(item => {
            if (item.sortDir) {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });
        baseQuery.orderBy(sortColumn, sortDir);

        // ✅ 4. Apply pagination
        baseQuery.limit(params.limit).offset(params.offset);

        const groupCountQuery = jawiDB("undian")
            .innerJoin("kategori", "kategori.id", "undian.kategori_id")
            .innerJoin("golongan", "golongan.id", "undian.golongan_id")
            .innerJoin("gender", "gender.id", "undian.gender_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "undian.kelas_id")
            .innerJoin("event_peserta", "event_peserta.group_id", "undian.group_id")
            .where({ "undian.undian_type": 1 })
            .modify(builder => {
                dataTableQuery.searchQuery(builder, params);
                dataTableQuery.filtersQuery(builder, params);
            })
            .countDistinct({ total: "undian.undian_id" });

        const [countResultRaw] = await groupCountQuery;
        const total = Number((countResultRaw as any).total);

        const list = await baseQuery;

        return { list, total, query: baseQuery.toQuery() };
    },
    async remove(undian_id: string) {
        try {
            await jawiDB.transaction(async (trx) => {
                await trx("undian").where({ undian_id }).delete();
                await logger.save("undian", {}, undian_id, "delete");
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
}

const lottingRepository = {
    battle,
    pool,
}

export default lottingRepository;