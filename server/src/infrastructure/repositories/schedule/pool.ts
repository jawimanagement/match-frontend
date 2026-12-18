import { buildScheduleRecord } from "../../mappers/schedule";
import { assertRequiredClass } from "../../../domain/scheduling";
import type { ScheduleRepository } from "../../../application/ports/schedule.repository";
import type { SaveScheduleParams } from "../../../application/contracts/schedule";
import type { Actor } from "../../../application/contracts/actor";
import dataTableQuery from "../../database/datatable";
import type { DataTableRequest } from "../../../application/contracts/datatable";
import type { PersistenceDependencies } from "../dependencies";
export function createPoolScheduleRepository({ mainDB, logger, config: ENV, newId: randomUUID }: PersistenceDependencies): ScheduleRepository["pool"] {
    const pool = {
        async list(params: DataTableRequest) {
            const baseQuery = mainDB("jadwal")
                .innerJoin("kategori", "jadwal.kategori_id", "kategori.id")
                .innerJoin("golongan", "jadwal.golongan_id", "golongan.id")
                .innerJoin("gender", "gender.id", "jadwal.gender_id")
                // .leftJoin("kelas_tdg", "kelas_tdg.id", "jadwal.kelas_id")
                .select("jadwal.id", "jadwal.status", "jadwal.partai", "jadwal.cualification", "jadwal.arena", "jadwal.pool", "jadwal.winner", "jadwal.score", 'jadwal.sesi', 'jadwal.red_corner', 'jadwal.blue_corner', 'jadwal.blue_bye', 'jadwal.red_bye', 'gender.alias as gender', 'golongan.name as group', 'kategori.name as kategori')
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
            if (sortColumn !== "" && sortDir !== "")
                baseQuery.orderBy(sortColumn, sortDir);
            // ✅ Apply pagination
            baseQuery.limit(params.limit).offset(params.offset);
            const countQuery = mainDB("jadwal")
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
                const pesertaData: {
                    name: string;
                    kontingen: string;
                }[] = await mainDB("event_peserta")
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
            return { list, total };
        },
        async save(params: SaveScheduleParams, actor: Actor) {
            // const { partai, arena, cualification, date, pool, sesi, kategoriId: kategori_id, eventId: event_id, golonganId: golongan_id, genderId: gender_id, kelasId: kelas_id } = params;
            const data = buildScheduleRecord(params, 2, new Date());
            try {
                const user = actor;
                // check red corner 
                const redCorner = await mainDB("event_peserta").where({ "group_id": params.redCorner }).first();
                if (redCorner?.id) {
                    data.red_corner = params.redCorner;
                }
                else if (!redCorner?.id) {
                    // check jadwal instead
                    const jadwalRedCorner = await mainDB("jadwal").where({ "id": params.redCorner }).first();
                    if (jadwalRedCorner?.id) {
                        data.red_bye = jadwalRedCorner.partai;
                    }
                    else {
                        throw new Error("Athlete not found");
                    }
                }
                // check if kelas is null
                assertRequiredClass(data.kategori_id, data.kelas_id, [ENV.KATEGORI.TANDING, ENV.KATEGORI.TANDING_PEMASALAN]);
                await mainDB.transaction(async (trx) => {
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
                    }
                    else {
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
            }
            catch (error: any) {
                throw new Error(error?.message || error);
            }
        },
    };
    return pool;
}
