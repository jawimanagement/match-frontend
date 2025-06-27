import { Request } from "express";
import dataTableQuery, { DataTableRequest } from "../utils/datatable";
import jawiDB from "../services/knexJawiDB";
import customFunctions from "../utils/customFunctions";
import logger from "../services/logger";
import { randomUUID } from "crypto";
import middleware from "../config/middleware";
import { ENV } from "../config/env";

/**
 * @todo save Schedule logic
 * @todo update Schedule logic
 * @todo delete Schedule logic
 * @todo get Schedule by ID logic
 */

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
            const corners = [list[i].blue_corner, list[i].red_corner];

            for (let idx = 0; idx < corners.length; idx++) {
                const item = corners[idx];
                const corner = idx === 0 ? "blue_athletes" : "red_athletes";
                const contingent = idx === 0 ? "contingent_blue" : "contingent_red";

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
            }

            // list[i].score = list[i].score !== null ? JSON.parse(list[i].score) : { red: 0, blue: 0 };
        }

        return { list, total, query: baseQuery.toQuery() };
    },
    async save(params: SaveScheduleParams, req: Request) {
        // const { partai, arena, cualification, date, pool, sesi, kategoriId: kategori_id, eventId: event_id, golonganId: golongan_id, genderId: gender_id, kelasId: kelas_id } = params;
        let data: {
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
        } = {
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

                    await trx("jadwal").where({ "id": params.id }).update(data);

                    await logger.save("jadwal", data, params.id, "update");
                } else {
                    // add mode
                    data.id = randomUUID();

                    data.updated_by = user.id;

                    await trx("jadwal").insert(data);

                    await logger.save("jadwal", data, data.id, "insert");
                }
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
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