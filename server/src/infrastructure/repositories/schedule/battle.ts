import { buildScheduleRecord } from "../../mappers/schedule";
import { resolveWinner, assertDistinctCorners, assertRequiredClass, nextMatchCorner } from "../../../domain/scheduling";
import type { ScheduleRepository } from "../../../application/ports/schedule.repository";
import type { SaveScheduleParams, SetWinnerParams } from "../../../application/contracts/schedule";
import type { Actor } from "../../../application/contracts/actor";
import dataTableQuery from "../../database/datatable";
import type { DataTableRequest } from "../../../application/contracts/datatable";
import helper from "../../../shared/lib/helper";
import type { PersistenceDependencies } from "../dependencies";
export function createBattleScheduleRepository({ mainDB, logger, config: ENV, categories: noesaConstants, newId: randomUUID }: PersistenceDependencies): ScheduleRepository["battle"] {
    const battle = {
        async list(params: DataTableRequest) {
            const baseQuery = mainDB("jadwal")
                .innerJoin("kategori", "jadwal.kategori_id", "kategori.id")
                .innerJoin("golongan", "jadwal.golongan_id", "golongan.id")
                .innerJoin("gender", "gender.id", "jadwal.gender_id")
                .leftJoin("kelas_tdg", "kelas_tdg.id", "jadwal.kelas_id")
                .select("jadwal.id", "jadwal.status", "jadwal.partai", "jadwal.cualification", "jadwal.arena", "jadwal.pool", "jadwal.winner", "jadwal.score", 'jadwal.sesi', 'jadwal.red_corner', 'jadwal.blue_corner', 'jadwal.blue_bye', 'jadwal.red_bye', 'gender.alias as gender', 'golongan.name as group', 'kategori.name as kategori', 'kelas_tdg.name as kelas')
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
            if (sortColumn !== "" && sortDir !== "")
                baseQuery.orderBy(sortColumn, sortDir);
            // ✅ Apply pagination
            baseQuery.limit(params.limit).offset(params.offset);
            const countQuery = mainDB("jadwal")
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
                    else {
                        list[i][contingent] = `Partai ${list[i][byes]}`;
                        list[i][corner] = "Winner of";
                    }
                }
            }
            return { list, total };
        },
        async save(params: SaveScheduleParams, actor: Actor) {
            // const { partai, arena, cualification, date, pool, sesi, kategoriId: kategori_id, eventId: event_id, golonganId: golongan_id, genderId: gender_id, kelasId: kelas_id } = params;
            const data = buildScheduleRecord(params, 1, new Date());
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
                        throw new Error("Red corner not found");
                    }
                }
                // check if red and blue corner are same 
                assertDistinctCorners(params.redCorner, params.blueCorner);
                // check blue corner
                const blueCorner = await mainDB("event_peserta").where({ "group_id": params.blueCorner }).first();
                if (blueCorner?.id) {
                    data.blue_corner = params.blueCorner;
                }
                else if (!blueCorner?.id) {
                    // check jadwal instead
                    const jadwalBlueCorner = await mainDB("jadwal").where({ "id": params.blueCorner }).first();
                    if (jadwalBlueCorner?.id) {
                        data.blue_bye = jadwalBlueCorner.partai;
                    }
                    else {
                        throw new Error("Red corner not found");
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
                            // .where({ "schedule_type": 1 })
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
        async setWinner(params: SetWinnerParams, actor: Actor) {
            try {
                const user = actor;
                const jadwalData = await mainDB("jadwal").select("*").where({ id: params.id }).first();
                if (!jadwalData?.id) {
                    throw new Error("Jadwal not found");
                }
                await mainDB.transaction(async (trx) => {
                    const { id, kategori_id, gender_id, golongan_id, kelas_id, event_id, cualification, blue_corner, red_corner, pool, partai } = jadwalData;
                    if (cualification !== 1) {
                        // delete winner data first
                        const winnerData: {
                            id: string;
                        }[] = await trx("winner").select("id").where({ "jadwal_id": params.id });
                        for (let i = 0; i < winnerData.length; i++) {
                            await trx("winner").where({ id: winnerData[i].id }).delete();
                            await logger.save("winner", {}, winnerData[i].id, "delete");
                        }
                    }
                    // update winner then
                    const winner = resolveWinner(params.corner, red_corner as string, blue_corner as string);
                    const data = {
                        winner,
                        win_by: params.winBy,
                        updated_by: user.id,
                        updated_at: new Date(),
                        ...(jadwalData?.score === null ? { score: JSON.stringify(noesaConstants.finalScoreData) } : {}),
                    };
                    await trx("jadwal").where({ id: params.id }).update(data);
                    await logger.save("jadwal", data, params.id, "update");
                    // get next jadwal if exist
                    const nextJadwal = await trx("jadwal")
                        .select("id", "red_bye", "blue_bye")
                        .where({ kategori_id, golongan_id, gender_id, event_id, kelas_id, pool })
                        .whereRaw(trx.raw(`red_bye = '${partai}' OR blue_bye = '${partai}'`))
                        // .whereNot({ id })
                        .first();
                    // update next jadwal
                    if (nextJadwal?.id) {
                        const nextJadwalData = {
                            ...nextMatchCorner(partai, nextJadwal.red_bye, winner),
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
                            if (!pesertaData?.kontingen_id)
                                throw new Error("Winner data not found");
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
            }
            catch (error: any) {
                throw new Error(error?.message || error);
            }
        },
    };
    return battle;
}
