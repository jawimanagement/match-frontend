import { Request } from "express";
import dataTableQuery, { DataTableRequest } from "../utils/datatable";
import jawiDB from "../services/knexJawiDB";
import customFunctions from "../utils/customFunctions";
import logger from "../services/logger";
import { randomUUID } from "crypto";
import middleware from "../config/middleware";
import { ENV } from "../config/env";
import jawiConstants from "../utils/costants";

export interface SaveScheduleParams {
    id?: string;
    partai: string | number;
    date: string;
    arena: number;
    cualification: number;
    eventId: string;
    kategoriId: string;
    genderId: string;
    golonganId: string;
    kelasId?: string;
    sesi: number;
    pool: number;
    blueCorner: string;
    redCorner: string;
}

export interface SetWinnerParams {
    id: string;
    corner: 0 | 1 | 2;
    winBy: number;
}

interface SaveScheduleData {
    partai: string | number;
    arena: number;
    cualification: number;
    date: string;
    pool: number;
    sesi: number;
    kategori_id: string;
    event_id: string;
    golongan_id: string;
    gender_id: string;
    kelas_id: string | null;
    red_corner: string | null;
    blue_corner: string | null;
    red_bye: null | string | number;
    blue_bye: null | string | number;
    id: null | string;
    schedule_type: number;
    created_by: string | null;
    updated_by: string | null;
    updated_at: Date;
    status: number;
    inc: number;
}

export interface EditPropertiesParams {
    arena: number | null;
    sesi: number | null;
    date: string | null;
    id: string[];
}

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
                'jadwal.blue_bye',
                'jadwal.red_bye',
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
        let sortDir = "asc";
        let sortColumn = "jadwal.inc"; // default sort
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
            const corners = [list[i].blue_corner, list[i].red_corner];

            for (let idx = 0; idx < corners.length; idx++) {
                const corner = idx === 0 ? "blue_athletes" : "red_athletes";
                const contingent = idx === 0 ? "contingent_blue" : "contingent_red";
                const byes = idx === 0 ? "blue_bye" : "red_bye";

                if (corners[idx] !== null) {
                    const item = corners[idx];

                    const pesertaData: { name: string, kontingen: string }[] = await jawiDB("event_peserta")
                        .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
                        .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
                        .select("peserta.name", "event_kontingen.name as kontingen")
                        .where({ "event_peserta.group_id": item as string });

                    const athleteName = pesertaData.map(p => ({ name: p.name }));

                    let athleteArray: string[] = [];
                    if (athleteName.length > 1) {
                        athleteArray = customFunctions.getLongestWord(athleteName);
                    } else if (athleteName.length === 1) {
                        athleteArray = [athleteName[0].name];
                    }

                    if (pesertaData.length > 0) {
                        list[i][contingent] = pesertaData[0].kontingen;
                        list[i][corner] = athleteArray.join(", ");
                    }
                } else {
                    list[i][contingent] = `Partai ${list[i][byes]}`;
                    list[i][corner] = "Winner of";
                }
            }
        }

        return { list, total, query: baseQuery.toQuery() };
    },
    async save(params: SaveScheduleParams, req: Request) {
        // const { partai, arena, cualification, date, pool, sesi, kategoriId: kategori_id, eventId: event_id, golonganId: golongan_id, genderId: gender_id, kelasId: kelas_id } = params;
        let data: SaveScheduleData = {
            partai: params.partai,
            arena: params.arena,
            cualification: params.cualification,
            date: params.date,
            pool: params.pool,
            sesi: params.pool,
            kategori_id: params.kategoriId,
            event_id: params.eventId,
            golongan_id: params.golonganId,
            gender_id: params.genderId,
            kelas_id: params?.kelasId ?? null,
            red_corner: null,
            blue_corner: null,
            red_bye: null,
            blue_bye: null,
            id: params?.id || null,
            schedule_type: 1,
            created_by: null,
            updated_by: null,
            updated_at: new Date(),
            status: 0,
            inc: 0,
        };

        try {
            const user = await middleware.getInfoByToken(req);
            // check red corner 
            const redCorner = await jawiDB("event_peserta").where({ "group_id": params.redCorner }).first();
            if (redCorner?.id) {
                data.red_corner = params.redCorner;
            } else if (!redCorner?.id) {
                // check jadwal instead
                const jadwalRedCorner = await jawiDB("jadwal").where({ "id": params.redCorner }).first();
                if (jadwalRedCorner?.id) {
                    data.red_bye = jadwalRedCorner.partai;
                } else {
                    throw new Error("Red corner not found");
                }
            }

            // check if red and blue corner are same 
            if (params.redCorner === params.blueCorner) throw new Error("Blue and Red corner cannot be same");

            // check blue corner
            const blueCorner = await jawiDB("event_peserta").where({ "group_id": params.blueCorner }).first();
            if (blueCorner?.id) {
                data.blue_corner = params.blueCorner;
            } else if (!blueCorner?.id) {
                // check jadwal instead
                const jadwalBlueCorner = await jawiDB("jadwal").where({ "id": params.blueCorner }).first();
                if (jadwalBlueCorner?.id) {
                    data.blue_bye = jadwalBlueCorner.partai;
                } else {
                    throw new Error("Red corner not found");
                }
            }

            // check if kelas is null
            if ([ENV.KATEGORI.TANDING, ENV.KATEGORI.TANDING_PEMASALAN].includes(data.kategori_id)) {
                if (data?.kelas_id === null) {
                    throw new Error("Kelas ID are required for this category");
                }
            }

            await jawiDB.transaction(async (trx) => {
                if (params?.id) {
                    // update mode
                    // check schedule availability
                    const jadwalData = await trx("jadwal").where({ id: params.id }).first();

                    if (!jadwalData?.id) {
                        throw new Error("Jadwal not found");
                    }

                    data.created_by = user.id;
                    data.inc = jadwalData.inc as number;

                    await trx("jadwal").where({ "id": params.id }).update(data);

                    await logger.save("jadwal", data, params.id, "update");
                } else {
                    // add mode
                    data.id = randomUUID();

                    data.updated_by = user.id;

                    // find highest inc
                    const highestInc = await trx("jadwal")
                        .where({ event_id: data.event_id })
                        .select("inc")
                        // .where({ "schedule_type": 1 })
                        .orderBy("inc", "desc")
                        .first();

                    data.inc = highestInc?.inc ? highestInc?.inc as number + 1 : 1;

                    await trx("jadwal").insert(data);

                    await logger.save("jadwal", data, data.id, "insert");
                }
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
    async setWinner(params: SetWinnerParams, req: Request) {
        try {
            const user = await middleware.getInfoByToken(req);

            const jadwalData = await jawiDB("jadwal").select("*").where({ id: params.id }).first();

            if (!jadwalData?.id) {
                throw new Error("Jadwal not found");
            }

            await jawiDB.transaction(async (trx) => {

                const { id, kategori_id, gender_id, golongan_id, kelas_id, event_id, cualification, blue_corner, red_corner, pool, partai } = jadwalData;

                if (cualification !== 1) {
                    // delete winner data first
                    const winnerData: { id: string }[] = await trx("winner").select("id").where({ "jadwal_id": params.id });
                    for (let i = 0; i < winnerData.length; i++) {
                        await trx("winner").where({ id: winnerData[i].id }).delete();
                        await logger.save("winner", {}, winnerData[i].id, "delete");
                    }
                }

                // update winner then
                const winner = params.corner === 0 ? null : (params.corner === 1 ? red_corner as string : blue_corner as string);

                const data = {
                    winner,
                    win_by: params.winBy,
                    updated_by: user.id,
                    updated_at: new Date(),
                    ...(jadwalData?.score === null ? { score: JSON.stringify(jawiConstants.finalScoreData) } : {}),
                };

                await trx("jadwal").where({ id: params.id }).update(data);

                await logger.save("jadwal", data, params.id, "update");

                // get next jadwal if exist
                const nextJadwal = await trx("jadwal")
                    .select("id", "red_bye", "blue_bye")
                    .where({ kategori_id, golongan_id, gender_id, event_id, kelas_id, pool })
                    .whereRaw(trx.raw(
                        `red_bye = '${partai}' OR blue_bye = '${partai}'`
                    ))
                    // .whereNot({ id })
                    .first();

                // update next jadwal
                if (nextJadwal?.id) {
                    const nextJadwalData = {
                        ...(partai === nextJadwal.red_bye
                            ? { red_corner: winner }
                            : { blue_corner: winner }),
                        updated_by: user.id,
                        updated_at: new Date(),
                    };

                    await trx("jadwal").where({ id: nextJadwal.id as string }).update(nextJadwalData);

                    await logger.save("jadwal", nextJadwalData, nextJadwal.id as string, "update");
                }

                if (winner !== null && cualification !== 1) {
                    if (cualification === 2) {
                        // get winner data from peserta
                        const pesertaData = await trx("event_peserta").select("kontingen_id", "event_detail_id", "group_id").where({ group_id: params.corner === 0 ? null : (params.corner === 2 ? red_corner as string : blue_corner as string) }).first();

                        if (!pesertaData?.kontingen_id) throw new Error("Winner data not found");

                        const { kontingen_id, event_detail_id, group_id } = pesertaData;

                        const countWinner = trx("winner").count({ total: "*" })
                            .where({
                                event_detail_id,
                                event_id,
                                level: 4,
                            });

                        const [countResult] = await countWinner;
                        const total = Number(countResult.total);

                        const newWinnerData = {
                            id: randomUUID(),
                            event_id,
                            jadwal_id: id,
                            kontingen_id,
                            event_detail_id,
                            group_id,
                            created_by: user.id,
                            level: total > 0 ? 3 : 4,
                        };
                        // set new winner then
                        await trx("winner").insert(newWinnerData);

                        await logger.save("winner", newWinnerData, newWinnerData.id, "insert");
                    }

                    if (cualification === 3) {
                        // get both winner and loser
                        const pesertaData = await trx("event_peserta")
                            .select("kontingen_id", "event_detail_id", "group_id")
                            .where({ group_id: red_corner }).orWhere({ group_id: blue_corner });

                        const pesertaList = pesertaData as {
                            kontingen_id: string;
                            event_detail_id: string;
                            group_id: string;
                        }[];

                        for (let i = 0; i < pesertaList.length; i++) {
                            const level = winner === pesertaList[i].group_id ? 1 : 2;
                            const winnerData = {
                                id: randomUUID(),
                                jadwal_id: id,
                                kontingen_id: pesertaList[i].kontingen_id,
                                level,
                                group_id: pesertaList[i].group_id,
                                event_detail_id: pesertaList[i].event_detail_id,
                                created_by: user.id,
                            };

                            await trx("winner").insert(winnerData);

                            await logger.save("winner", winnerData, winnerData.id, "insert");
                        }
                    }
                }
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
}

const pool = {
    async list(params: DataTableRequest) {
        const baseQuery = jawiDB("jadwal")
            .innerJoin("kategori", "jadwal.kategori_id", "kategori.id")
            .innerJoin("golongan", "jadwal.golongan_id", "golongan.id")
            .innerJoin("gender", "gender.id", "jadwal.gender_id")
            // .leftJoin("kelas_tdg", "kelas_tdg.id", "jadwal.kelas_id")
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
                'jadwal.blue_bye',
                'jadwal.red_bye',
                'gender.alias as gender',
                'golongan.name as group',
                'kategori.name as kategori',
                // 'kelas_tdg.name as kelas',
            )
            .where({ "jadwal.schedule_type": 2 });

        baseQuery.where(builder => {
            dataTableQuery.searchQuery(builder, params);
            dataTableQuery.filtersQuery(builder, params);
        });

        // ✅ Apply sort
        let sortDir = "asc";
        let sortColumn = "jadwal.inc"; // default sort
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
            // .leftJoin("kelas_tdg", "kelas_tdg.id", "jadwal.kelas_id")
            .count({ total: "*" })
            .where({ "jadwal.schedule_type": 2 });

        countQuery.where(builder => {
            dataTableQuery.searchQuery(builder, params);
            dataTableQuery.filtersQuery(builder, params);
        });

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        for (let i = 0; i < list.length; i++) {

            const pesertaData: { name: string, kontingen: string }[] = await jawiDB("event_peserta")
                .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
                .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
                .select("peserta.name", "event_kontingen.name as kontingen")
                .where({ "event_peserta.group_id": list[i].red_corner as string });

            const athleteName = pesertaData.map(p => p.name);

            if (pesertaData.length > 0) {
                list[i]["kontingen"] = pesertaData[0].kontingen;
                list[i]["athletes"] = athleteName;
            }
        }

        return { list, total, query: baseQuery.toQuery() };
    },
    async save(params: SaveScheduleParams, req: Request) {
        // const { partai, arena, cualification, date, pool, sesi, kategoriId: kategori_id, eventId: event_id, golonganId: golongan_id, genderId: gender_id, kelasId: kelas_id } = params;
        let data: SaveScheduleData = {
            partai: params.partai,
            arena: params.arena,
            cualification: params.cualification,
            date: params.date,
            pool: params.pool,
            sesi: params.pool,
            kategori_id: params.kategoriId,
            event_id: params.eventId,
            golongan_id: params.golonganId,
            gender_id: params.genderId,
            kelas_id: params?.kelasId ?? null,
            red_corner: null,
            blue_corner: null,
            red_bye: null,
            blue_bye: null,
            id: params?.id || null,
            schedule_type: 2,
            created_by: null,
            updated_by: null,
            updated_at: new Date(),
            status: 0,
            inc: 0,
        };

        try {
            const user = await middleware.getInfoByToken(req);
            // check red corner 
            const redCorner = await jawiDB("event_peserta").where({ "group_id": params.redCorner }).first();
            if (redCorner?.id) {
                data.red_corner = params.redCorner;
            } else if (!redCorner?.id) {
                // check jadwal instead
                const jadwalRedCorner = await jawiDB("jadwal").where({ "id": params.redCorner }).first();
                if (jadwalRedCorner?.id) {
                    data.red_bye = jadwalRedCorner.partai;
                } else {
                    throw new Error("Athlete not found");
                }
            }

            // check if kelas is null
            if ([ENV.KATEGORI.TANDING, ENV.KATEGORI.TANDING_PEMASALAN].includes(data.kategori_id)) {
                if (data?.kelas_id === null) {
                    throw new Error("Kelas ID are required for this category");
                }
            }

            await jawiDB.transaction(async (trx) => {
                if (params?.id) {
                    // update mode
                    // check schedule availability
                    const jadwalData = await trx("jadwal").where({ id: params.id }).first();

                    if (!jadwalData?.id) {
                        throw new Error("Jadwal not found");
                    }

                    data.created_by = user.id;
                    data.inc = jadwalData.inc as number;

                    await trx("jadwal").where({ "id": params.id }).update(data);

                    await logger.save("jadwal", data, params.id, "update");
                } else {
                    // add mode
                    data.id = randomUUID();

                    data.updated_by = user.id;

                    // find highest inc
                    const highestInc = await trx("jadwal")
                        .where({ event_id: data.event_id })
                        .select("inc")
                        // .where({ "schedule_type": 2 })
                        .orderBy("inc", "desc")
                        .first();

                    data.inc = highestInc?.inc ? highestInc?.inc as number + 1 : 1;

                    await trx("jadwal").insert(data);

                    await logger.save("jadwal", data, data.id, "insert");
                }
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
}

const all = {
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
                'jadwal.blue_bye',
                'jadwal.red_bye',
                'jadwal.schedule_type',
                'gender.alias as gender',
                'golongan.name as group',
                'kategori.name as kategori',
                'kelas_tdg.name as kelas',
            )
        // .where({ "jadwal.schedule_type": 1 });

        baseQuery.where(builder => {
            dataTableQuery.searchQuery(builder, params);
            dataTableQuery.filtersQuery(builder, params);
        });

        // ✅ Apply sort
        let sortDir = "asc";
        let sortColumn = "jadwal.inc"; // default sort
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
        // .where({ "jadwal.schedule_type": 1 });

        countQuery.where(builder => {
            dataTableQuery.searchQuery(builder, params);
            dataTableQuery.filtersQuery(builder, params);
        });

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        for (let i = 0; i < list.length; i++) {
            const corners = [list[i].blue_corner, list[i].red_corner];
            const scheduleType = list[i].schedule_type as number;

            for (let idx = 0; idx < corners.length; idx++) {
                const corner = idx === 0 ? "blue_athletes" : "red_athletes";
                const contingent = idx === 0 ? "contingent_blue" : "contingent_red";
                const byes = idx === 0 ? "blue_bye" : "red_bye";

                if (corners[idx] !== null) {
                    const item = corners[idx];

                    const pesertaData: { name: string, kontingen: string }[] = await jawiDB("event_peserta")
                        .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
                        .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
                        .select("peserta.name", "event_kontingen.name as kontingen")
                        .where({ "event_peserta.group_id": item as string });

                    const athleteName = pesertaData.map(p => ({ name: p.name }));

                    let athleteArray: string[] = [];
                    if (athleteName.length > 1) {
                        athleteArray = customFunctions.getLongestWord(athleteName);
                    } else if (athleteName.length === 1) {
                        athleteArray = [athleteName[0].name];
                    }

                    if (pesertaData.length > 0) {
                        list[i][contingent] = pesertaData[0].kontingen;
                        list[i][corner] = athleteArray.join(", ");
                    }
                } else if (corners[idx] === null && scheduleType === 1) {
                    list[i][contingent] = `Partai ${list[i][byes]}`;
                    list[i][corner] = "Winner of";
                } else if (idx === 1 && scheduleType === 2) {
                    list[i][contingent] = "-";
                    list[i][corner] = "-";
                }
            }
        }

        return { list, total, query: baseQuery.toQuery() };
    },
    async info(id: string) {
        try {
            const data: { [s: string]: any } = await jawiDB("jadwal")
                .select(
                    "jadwal.id",
                    "jadwal.partai",
                    "jadwal.arena",
                    "jadwal.kategori_id",
                    "jadwal.golongan_id",
                    "jadwal.gender_id",
                    "jadwal.kelas_id",
                    "jadwal.cualification",
                    "jadwal.pool",
                    "jadwal.sesi",
                    "jadwal.date",
                    "jadwal.event_id",
                    jawiDB.raw(
                        `IFNULL(jadwal.red_corner, (SELECT j.id FROM jadwal j WHERE j.kategori_id = jadwal.kategori_id AND j.gender_id = jadwal.gender_id AND j.golongan_id = jadwal.gender_id AND j.kelas_id = jadwal.kelas_id AND j.event_id = jadwal.event_id AND j.partai = jadwal.red_bye LIMIT 1)) as red_corner`,
                    ),
                    jawiDB.raw(
                        `IFNULL(jadwal.blue_corner, (SELECT j.id FROM jadwal j WHERE j.kategori_id = jadwal.kategori_id AND j.gender_id = jadwal.gender_id AND j.golongan_id = jadwal.gender_id AND j.kelas_id = jadwal.kelas_id AND j.event_id = jadwal.event_id AND j.partai = jadwal.blue_bye LIMIT 1)) as blue_corner`,
                    ),
                )
                .where({ "jadwal.id": id }).first();

            if (!data?.id) {
                throw new Error("Jadwal not found");
            }

            return data;
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
    async editProperties(params: EditPropertiesParams, req: Request) {
        try {
            const user = await middleware.getInfoByToken(req);
            const data = {
                ...(params.arena !== null ? { arena: params.arena } : {}),
                ...(params.date !== null ? { date: params.date } : {}),
                ...(params.sesi !== null ? { sesi: params.sesi } : {}),
                updated_by: user.id,
            }

            if (Object.keys(data).length < 1) throw new Error("No Properties selected");

            await jawiDB.transaction(async (trx) => {
                for (let i = 0; i < params.id.length; i++) {
                    const id = params.id[i];

                    // check jadwal first
                    const jadwalData = await trx("jadwal").where({ id }).first();

                    if (!jadwalData?.id) throw new Error("Jadwal not found");

                    await trx("jadwal").where({ id }).update(data);

                    await logger.save("jadwal", data, id, "update");
                }
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
    async moveOrdering(id: string[], req: Request) {
        try {
            const user = await middleware.getInfoByToken(req);
            if (id.length < 1) throw new Error("No jadwal selected")
            const firstJadwalData = await jawiDB("jadwal").select("event_id").where({ id: id[0] }).first();
            const latestInc = await jawiDB("jadwal").select("inc")
                .where({ "event_id": firstJadwalData?.event_id })
                .whereNotIn("id", id)
                .orderBy("inc", "desc")
                .first();
            await jawiDB.transaction(async (trx) => {
                let inc: number = latestInc?.inc ? latestInc.inc as number + 1 : 1;
                for (let i = 0; i < id.length; i++) {
                    // check the jadwal first
                    const jadwalData = await trx("jadwal").where({ id: id[i] }).first();

                    if (!jadwalData?.id) throw new Error("Jadwal not found");

                    const data = {
                        inc,
                        updated_by: user.id,
                        updated_at: new Date(),
                    };

                    await trx("jadwal").where({ id: id[i] }).update(data);

                    await logger.save("jadwal", data, id[i], "update");

                    inc++;
                }
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
    async remove(id: string) {
        try {
            const data = await jawiDB("jadwal").where({ id }).first();
            if (!data?.id) {
                throw new Error("Jadwal not found");
            }
            await jawiDB.transaction(async (trx) => {
                await trx("jadwal").where({ id }).delete();
                await logger.save("jadwal", {}, id, "delete");
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
}

const scheduleRepository = {
    batlle,
    pool,
    all,
}

export default scheduleRepository;