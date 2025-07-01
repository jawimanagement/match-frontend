import { Request } from "express";
import { randomUUID } from "crypto";
import jawiDB from "../services/knexJawiDB";
import dataTableQuery, { DataTableRequest } from "../utils/datatable";
import middleware from "../config/middleware";
import logger from "../services/logger";
import customFunctions from "../utils/customFunctions";
import { ENV } from "../config/env";
// import { ENV } from "../config/env";

export interface savePesertaParams {
    id?: string;
    eventId: string;
    genderId: string;
    golonganId: string;
    kategoriId: string;
    kelasId?: string;
    name: string;
    status: number;
    pesertaId?: string;
    kontingenId?: string;
}

export interface GetByDetailParams {
    eventId: string;
    kategoriId: string;
    golonganId: string;
    kelasId?: string;
    genderId: string;
}

const eventPesertaRepository = {
    async list(params: DataTableRequest) {
        const baseQuery = jawiDB("event_peserta")
            .innerJoin("peserta", "event_peserta.peserta_id", "peserta.id")
            .innerJoin("gender", "peserta.gender_id", "gender.id")
            .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
            .innerJoin("event_detail", "event_detail.id", "event_peserta.event_detail_id")
            .innerJoin("kategori", "kategori.id", "event_detail.kategori_id")
            .innerJoin("golongan", "golongan.id", "event_detail.golongan_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "event_detail.kelas_id")
            .select(
                "event_peserta.id",
                "peserta.name",
                "event_peserta.status",
                "gender.alias as gender",
                "event_kontingen.name as kontingen",
                "kategori.name as kategori",
                "golongan.name as golongan",
                "kelas_tdg.name as kelas",
                jawiDB.raw(`(CASE WHEN (SELECT COUNT(ep.id) FROM event_peserta ep WHERE ep.group_id = event_peserta.group_id LIMIT 1) < kategori.min_athlete THEN 0 WHEN (SELECT COUNT(ep.id) FROM event_peserta ep WHERE ep.group_id = event_peserta.group_id LIMIT 1) > kategori.max_athlete THEN 2 ELSE 1 END) as group_count`)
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

        // Clone for total count with filter
        const countQuery = jawiDB("event_peserta").count({ total: "*" })
            .innerJoin("peserta", "event_peserta.peserta_id", "peserta.id")
            .innerJoin("gender", "peserta.gender_id", "gender.id")
            .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
            .innerJoin("event_detail", "event_detail.id", "event_peserta.event_detail_id")
            .innerJoin("kategori", "kategori.id", "event_detail.kategori_id");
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

    async info(id: string) {
        const data = await jawiDB("event_peserta")
            .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
            .innerJoin("gender", "gender.id", "peserta.gender_id")
            .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
            .innerJoin("event_detail", "event_detail.id", "event_peserta.event_detail_id")
            .innerJoin("kategori", "kategori.id", "event_detail.kategori_id")
            .innerJoin("golongan", "golongan.id", "event_detail.golongan_id")
            .leftJoin("kelas_tdg", "kelas_tdg.id", "event_detail.kelas_id")
            .select(
                "event_peserta.id",
                "event_peserta.status",
                "event_detail.kelas_id",
                "peserta.gender_id",
                "event_detail.golongan_id",
                "event_detail.kategori_id",
                "event_peserta.kontingen_id",
                "peserta.name",
                "event_peserta.event_id",
                "event_peserta.peserta_id",
            )
            .where({ "event_peserta.id": id })
            .first();

        return data as { id: string, status: number, kelas_id: string, gender_id: string, golongan_id: string, kategori_id: string, kontingen_id: string, name: string };
    },

    async save(params: savePesertaParams, req: Request) {
        let eventDetailID;
        try {
            const user = await middleware.getInfoByToken(req);
            await jawiDB.transaction(async (trx) => {
                const eventDetailData = await trx("event_detail")
                    .select("id")
                    .where({ "kategori_id": params.kategoriId, "golongan_id": params.golonganId, "gender_id": params.genderId, "event_id": params.eventId, "kelas_id": params?.kelasId ?? null })
                    .first();

                if (eventDetailData) {
                    eventDetailID = eventDetailData.id;
                } else {
                    eventDetailID = randomUUID();
                    const eventDetailData = {
                        "kategori_id": params.kategoriId,
                        "golongan_id": params.golonganId,
                        "gender_id": params.genderId,
                        "event_id": params.eventId,
                        "kelas_id": params?.kelasId ?? null,
                        "id": eventDetailID,
                        "created_by": user.id,
                    };

                    await trx("event_detail").insert(eventDetailData);

                    await logger.save("event_detail", eventDetailData, eventDetailID, "insert");
                }

                if (params.id && params.pesertaId) {
                    const pesertaData = {
                        "name": params.name,
                        "gender_id": params.genderId,
                        "updated_by": user.id,
                        updated_at: new Date(),
                    };

                    await trx("peserta").where({ "id": params.pesertaId })
                        .update(pesertaData);

                    await logger.save("peserta", pesertaData, params.pesertaId, "update");

                    const eventPesertaData = {
                        "event_detail_id": eventDetailID,
                        "kontingen_id": params.kontingenId,
                        "event_id": params.eventId,
                        "status": params.status,
                        "updated_by": user.id,
                        updated_at: new Date(),
                    };
                    await trx("event_peserta")
                        .where({ id: params.id })
                        .update(eventPesertaData);

                    await logger.save("event_peserta", eventPesertaData, params.id, "update");

                } else {
                    const pesertaID = randomUUID();
                    const pesertaData = {
                        "name": params.name,
                        "gender_id": params.genderId,
                        "id": pesertaID,
                        "created_by": user.id,
                    };

                    await trx("peserta").insert(pesertaData);

                    await logger.save("peserta", pesertaData, pesertaID, "insert");

                    const eventPesertaData = {
                        "event_detail_id": eventDetailID,
                        "kontingen_id": params.kontingenId,
                        "event_id": params.eventId,
                        "peserta_id": pesertaID,
                        "group_id": randomUUID(),
                        "status": params.status,
                        "id": randomUUID(),
                        "created_by": user.id,
                    };

                    await trx("event_peserta").insert(eventPesertaData);

                    await logger.save("event_peserta", eventPesertaData, eventPesertaData.id, "insert");
                }
            });
        } catch (error: any) {
            throw new Error(error?.message || error)
        }
    },

    async remove(id: string) {
        try {
            await jawiDB.transaction(async (trx) => {
                await trx("event_peserta").where({ id }).delete();
                await logger.save("event_peserta", {}, id, "delete");
            });
        } catch (error: any) {
            throw new Error(error?.message || error)
        }
    },

    async updateGroupID(id: string, req: Request) {
        try {
            const user = await middleware.getInfoByToken(req);
            await jawiDB.transaction(async (trx) => {
                const data = { group_id: randomUUID(), updated_by: user.id, updated_at: new Date(), };
                await trx("event_peserta").where({ id }).update(data);
                await logger.save("event_peserta", data, id, "update");
            });
        } catch (error: any) {
            throw new Error(error?.message || error)
        }
    },

    async getTeamMembers(id: string) {
        const detail = await jawiDB("event_peserta")
            .innerJoin("event_detail", "event_detail.id", "event_peserta.event_detail_id")
            .innerJoin("kategori", "kategori.id", "event_detail.kategori_id")
            .select("kategori.max_athlete", "event_peserta.group_id", "event_peserta.event_detail_id", "event_peserta.kontingen_id")
            .where({ "event_peserta.id": id })
            .first();

        const teams: string[] = [];
        const athletes: { id: string, name: string }[] = [];

        if (detail?.group_id) {
            const t = await jawiDB("event_peserta")
                .select("event_peserta.id")
                .where({ "event_peserta.group_id": detail?.group_id })
                .whereNot({ "event_peserta.id": id });

            for (let i = 0; i < t.length; i++) {
                teams.push(t[i].id as string);
            }

            const a: { id: string, name: string }[] = await jawiDB("event_peserta")
                .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
                .select("event_peserta.id", "peserta.name")
                .where({ "event_peserta.event_detail_id": detail?.event_detail_id, "event_peserta.kontingen_id": detail?.kontingen_id })
                .whereNot({ "event_peserta.id": id });

            for (let i = 0; i < a.length; i++) {
                athletes.push(a[i]);
            }
        }

        return { detail, teams, athletes };
    },

    async saveTeamMembers(id: string, teamsId: string[], req: Request) {
        const newGroupID = randomUUID();
        try {
            const user = await middleware.getInfoByToken(req);

            const headTeam = await jawiDB("event_peserta").select("id", "group_id", "event_detail_id").where({ id }).first();
            await jawiDB.transaction(async (trx) => {
                if (headTeam?.group_id) {
                    for (let i = 0; i < teamsId.length; i++) {
                        // get undian data
                        const undianData = await trx("undian")
                            .innerJoin("event_peserta", "event_peserta.group_id", "undian.group_id")
                            .select("event_peserta.id")
                            .where({ "event_peserta.id": teamsId[i] }).first();

                        if (!undianData?.id) {
                            // update group ID
                            await trx("event_peserta").where({ "id": teamsId[i] }).update({ group_id: newGroupID, "updated_by": user.id, updated_at: new Date(), });

                            await logger.save("event_peserta", { group_id: newGroupID, "updated_by": user.id, updated_at: new Date(), }, teamsId[i], "update");
                        } else {
                            throw new Error("Athlete's was already in schedule, you cannot change the Team members");
                        }
                    }

                    // update head's Group ID
                    await trx("event_peserta").where({ id }).update({ group_id: newGroupID, updated_at: new Date(), updated_by: user.id });

                    await logger.save("event_peserta", { group_id: newGroupID, updated_at: new Date(), updated_by: user.id }, id, "update");
                } else {
                    throw new Error("Peserta not found");
                }
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },

    async getByDetail(params: GetByDetailParams) {
        const query = jawiDB("event_peserta")
            .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
            .innerJoin("event_detail", "event_detail.id", "event_peserta.event_detail_id")
            .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
            .select("event_peserta.group_id as id", "event_kontingen.name as kontingen")
            .where({
                "event_detail.event_id": params.eventId,
                "event_detail.kategori_id": params.kategoriId,
                "event_detail.golongan_id": params.golonganId,
                "event_detail.gender_id": params.genderId,
                "event_detail.kelas_id": params.kelasId ?? null,
            })
            .groupBy("event_peserta.group_id")
            .whereRaw(jawiDB.raw(`(SELECT COUNT(ep.id) FROM event_peserta ep WHERE ep.group_id = event_peserta.group_id AND ep.status = 1 LIMIT 1) >= (SELECT k.min_athlete FROM kategori k WHERE k.id = event_detail.kategori_id LIMIT 1)`))
            .whereRaw(jawiDB.raw(`(SELECT COUNT(ep.id) FROM event_peserta ep WHERE ep.group_id = event_peserta.group_id AND ep.status = 1 LIMIT 1) <= (SELECT k.max_athlete FROM kategori k WHERE k.id = event_detail.kategori_id LIMIT 1)`))

        if ([ENV.KATEGORI.TANDING, ENV.KATEGORI.TANDING_PEMASALAN].includes(params.kategoriId)) {
            query.whereRaw(jawiDB.raw(`(SELECT COUNT(u.id) FROM undian u WHERE u.event_id = event_peserta.event_id AND u.group_id = event_peserta.group_id LIMIT 1) > 0`))
        }

        const pesertaData = await query;

        for (let i = 0; i < pesertaData.length; i++) {
            const pesertaDataMaps: { name: string, kontingen: string }[] = await jawiDB("event_peserta")
                .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
                .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
                .select("peserta.name", "event_kontingen.name as kontingen")
                .where({ "event_peserta.group_id": pesertaData[i].id as string });

            const athleteName = pesertaDataMaps.map(p => ({ name: p.name }));

            let athleteArray: string[] = [];
            if (athleteName.length > 1) {
                athleteArray = customFunctions.getLongestWord(athleteName);
            } else if (athleteName.length === 1) {
                athleteArray = [athleteName[0].name];
            }

            if (pesertaData.length > 0) {
                pesertaData[i]["name"] = athleteArray.join(", ");
            }
        }

        const jadwalData: any[] = await jawiDB("jadwal")
            .select(
                "jadwal.id",
                jawiDB.raw("'Winner of' as name"),
                jawiDB.raw("CONCAT('Partai ', jadwal.partai) as kontingen"),
            )
            .where({
                "jadwal.event_id": params.eventId,
                "jadwal.kategori_id": params.kategoriId,
                "jadwal.golongan_id": params.golonganId,
                "jadwal.gender_id": params.genderId,
                "jadwal.kelas_id": params.kelasId ?? null,
            })
            .orderBy("jadwal.partai", "asc");

        return [...pesertaData, ...jadwalData];
    },

    async updateStatus(id: string, req: Request) {
        try {
            const user = await middleware.getInfoByToken(req);
            const athlete = await jawiDB("event_peserta").where({ id }).first();

            if (!athlete?.id) throw new Error("Athlete not found");

            await jawiDB.transaction(async (trx) => {
                const data = {
                    status: athlete?.status === 0 ? 1 : 0,
                    paid: athlete?.paid === 0 ? 1 : 0,
                    updated_at: new Date(),
                    updated_by: user.id,
                }

                await trx("event_peserta").where({ id }).update(data);

                await logger.save("event_peserta", data, id, "update");
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
}

export default eventPesertaRepository;