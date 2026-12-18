import type { ScheduleRepository } from "../../../application/ports/schedule.repository";
import type { EditPropertiesParams } from "../../../application/contracts/schedule";
import type { Actor } from "../../../application/contracts/actor";
import dataTableQuery from "../../database/datatable";
import type { DataTableRequest } from "../../../application/contracts/datatable";
import helper from "../../../shared/lib/helper";
import type { PersistenceDependencies } from "../dependencies";
export function createAllScheduleRepository({ mainDB, logger }: PersistenceDependencies): ScheduleRepository["all"] {
    const all = {
        async list(params: DataTableRequest) {
            const baseQuery = mainDB("jadwal")
                .innerJoin("kategori", "jadwal.kategori_id", "kategori.id")
                .innerJoin("golongan", "jadwal.golongan_id", "golongan.id")
                .innerJoin("gender", "gender.id", "jadwal.gender_id")
                .leftJoin("kelas_tdg", "kelas_tdg.id", "jadwal.kelas_id")
                .select("jadwal.id", "jadwal.status", "jadwal.partai", "jadwal.cualification", "jadwal.arena", "jadwal.pool", "jadwal.winner", "jadwal.score", 'jadwal.sesi', 'jadwal.red_corner', 'jadwal.blue_corner', 'jadwal.blue_bye', 'jadwal.red_bye', 'jadwal.schedule_type', 'gender.alias as gender', 'golongan.name as group', 'kategori.name as kategori', 'kelas_tdg.name as kelas');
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
            if (sortColumn !== "" && sortDir !== "")
                baseQuery.orderBy(sortColumn, sortDir);
            // ✅ Apply pagination
            baseQuery.limit(params.limit).offset(params.offset);
            const countQuery = mainDB("jadwal")
                .innerJoin("kategori", "jadwal.kategori_id", "kategori.id")
                .innerJoin("golongan", "jadwal.golongan_id", "golongan.id")
                .innerJoin("gender", "gender.id", "jadwal.gender_id")
                .leftJoin("kelas_tdg", "kelas_tdg.id", "jadwal.kelas_id")
                .count({ total: "*" });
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
                        const pesertaData: {
                            name: string;
                            kontingen: string;
                        }[] = await mainDB("event_peserta")
                            .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
                            .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
                            .select("peserta.name", "event_kontingen.name as kontingen")
                            .where({ "event_peserta.group_id": item as string });
                        const athleteName = pesertaData.map(p => ({ name: p.name }));
                        let athleteArray: string[] = [];
                        if (athleteName.length > 1) {
                            athleteArray = helper.getLongestWord(athleteName);
                        }
                        else if (athleteName.length === 1) {
                            athleteArray = [athleteName[0].name];
                        }
                        if (pesertaData.length > 0) {
                            list[i][contingent] = pesertaData[0].kontingen;
                            list[i][corner] = athleteArray.join(", ");
                        }
                    }
                    else if (corners[idx] === null && scheduleType === 1) {
                        list[i][contingent] = `Partai ${list[i][byes]}`;
                        list[i][corner] = "Winner of";
                    }
                    else if (idx === 1 && scheduleType === 2) {
                        list[i][contingent] = "-";
                        list[i][corner] = "-";
                    }
                }
            }
            return { list, total };
        },
        async info(id: string) {
            try {
                const data: {
                    [s: string]: any;
                } = await mainDB("jadwal")
                    .select("jadwal.id", "jadwal.partai", "jadwal.arena", "jadwal.kategori_id", "jadwal.golongan_id", "jadwal.gender_id", "jadwal.kelas_id", "jadwal.cualification", "jadwal.pool", "jadwal.sesi", "jadwal.date", "jadwal.event_id", mainDB.raw(`IFNULL(jadwal.red_corner, (SELECT j.id FROM jadwal j WHERE j.kategori_id = jadwal.kategori_id AND j.gender_id = jadwal.gender_id AND j.golongan_id = jadwal.gender_id AND j.kelas_id = jadwal.kelas_id AND j.event_id = jadwal.event_id AND j.partai = jadwal.red_bye LIMIT 1)) as red_corner`), mainDB.raw(`IFNULL(jadwal.blue_corner, (SELECT j.id FROM jadwal j WHERE j.kategori_id = jadwal.kategori_id AND j.gender_id = jadwal.gender_id AND j.golongan_id = jadwal.gender_id AND j.kelas_id = jadwal.kelas_id AND j.event_id = jadwal.event_id AND j.partai = jadwal.blue_bye LIMIT 1)) as blue_corner`))
                    .where({ "jadwal.id": id }).first();
                if (!data?.id) {
                    throw new Error("Jadwal not found");
                }
                return data;
            }
            catch (error: any) {
                throw new Error(error?.message || error);
            }
        },
        async editProperties(params: EditPropertiesParams, actor: Actor) {
            try {
                const user = actor;
                const data = {
                    ...(params.arena !== null ? { arena: params.arena } : {}),
                    ...(params.date !== null ? { date: params.date } : {}),
                    ...(params.sesi !== null ? { sesi: params.sesi } : {}),
                    updated_by: user.id,
                };
                if (Object.keys(data).length < 1)
                    throw new Error("No Properties selected");
                await mainDB.transaction(async (trx) => {
                    for (let i = 0; i < params.id.length; i++) {
                        const id = params.id[i];
                        // check jadwal first
                        const jadwalData = await trx("jadwal").where({ id }).first();
                        if (!jadwalData?.id)
                            throw new Error("Jadwal not found");
                        await trx("jadwal").where({ id }).update(data);
                        await logger.save("jadwal", data, id, "update");
                    }
                });
            }
            catch (error: any) {
                throw new Error(error?.message || error);
            }
        },
        async moveOrdering(id: string[], actor: Actor) {
            try {
                const user = actor;
                if (id.length < 1)
                    throw new Error("No jadwal selected");
                const firstJadwalData = await mainDB("jadwal").select("event_id").where({ id: id[0] }).first();
                const latestInc = await mainDB("jadwal").select("inc")
                    .where({ "event_id": firstJadwalData?.event_id })
                    .whereNotIn("id", id)
                    .orderBy("inc", "desc")
                    .first();
                await mainDB.transaction(async (trx) => {
                    let inc: number = latestInc?.inc ? latestInc.inc as number + 1 : 1;
                    for (let i = 0; i < id.length; i++) {
                        // check the jadwal first
                        const jadwalData = await trx("jadwal").where({ id: id[i] }).first();
                        if (!jadwalData?.id)
                            throw new Error("Jadwal not found");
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
            }
            catch (error: any) {
                throw new Error(error?.message || error);
            }
        },
        async remove(id: string) {
            try {
                const data = await mainDB("jadwal").where({ id }).first();
                if (!data?.id) {
                    throw new Error("Jadwal not found");
                }
                await mainDB.transaction(async (trx) => {
                    await trx("jadwal").where({ id }).delete();
                    await logger.save("jadwal", {}, id, "delete");
                });
            }
            catch (error: any) {
                throw new Error(error?.message || error);
            }
        },
    };
    return all;
}
