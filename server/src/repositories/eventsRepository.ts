import { randomUUID } from "crypto";
import jawiDB from "../services/knexJawiDB"
import { DataTableRequest } from "../utils/datatable";
import ExcelJS from "exceljs"
import { ENV } from "../config/env";

export type EditEventParams = {
    arena: string;
    certificatePrefix?: string;
    date: string[],
    id: string;
    name: string;
}

export type ImportEventDataParams = {
    id: string;
    file: { content: string, size: number, extension: string };
}

const eventsRepository = {
    async all() {
        const data = await jawiDB("events")
            .select("id", "name")
            .orderBy("name", "asc");

        return data as { id: string, name: string }[];
    },

    async list(params: DataTableRequest) {
        const baseQuery = jawiDB("events")
            .select(
                "events.id",
                "events.name",
                "events.date_start",
                "events.date_end",
                jawiDB.raw(`(
                SELECT COUNT(ep.id)
                FROM event_peserta ep
                WHERE ep.event_id = events.id AND ep.status = 1
                ) as athlete_count`),
                jawiDB.raw(`(
                SELECT COUNT(ek.id)
                FROM event_kontingen ek
                WHERE ek.event_id = events.id AND ek.status = 1
                ) as contingent_count`),
            );

        const applySearchFilter = (builder: any) => {
            const searchValue = `%${params.search.value}%`;

            if (params.search.value !== "") {
                if (params.search.column !== "") {
                    builder.where(params.search.column, "like", searchValue);
                } else {
                    params.columns.forEach((col, index) => {
                        if (col.searchable) {
                            if (index === 0) {
                                builder.where(col.name, "like", searchValue);
                            } else {
                                builder.orWhere(col.name, "like", searchValue);
                            }
                        }
                    });
                }
            }
        };

        const applyFilters = (builder: any) => {
            if (params?.filter && Array.isArray(params.filter)) {
                for (let i = 0; i < params.filter.length; i++) {
                    if (params.filter[i].column !== "" && params.filter[i].value !== "") {
                        builder.where(params.filter[i].column, "=", params.filter[i].value);
                    }
                }
            }
        }

        let sortDir = "";
        let sortColumn = "";

        params.columns.forEach(item => {
            if (item.sortDir !== "") {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });

        if (sortColumn !== "" && sortDir !== "") baseQuery.orderBy(sortColumn, sortDir);

        const countQuery = jawiDB("events").count({ total: "*" });
        countQuery.where((builder) => applySearchFilter(builder));
        countQuery.where((builder) => applyFilters(builder));

        // Apply same filters to main query
        baseQuery.where((builder) => applySearchFilter(builder));

        // Apply same filters to main query
        baseQuery.where((builder) => applyFilters(builder));

        // Now apply pagination to baseQuery
        baseQuery.limit(params.limit).offset(params.offset);

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        return { list, total, query: baseQuery.toQuery() };
    },

    async info(id: string) {
        try {
            const data = await jawiDB("events").select("id", "name", "date_start", "date_end", "arena", "certificate_prefix").where({ id }).first();
            if (!data?.id) {
                throw new Error("Event not found");
            }

            return data;
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },

    async update(params: EditEventParams) {
        try {
            const data = await jawiDB("events").select("id").where({ id: params.id }).first();
            const { name, arena, certificatePrefix: certificate_prefix, date } = params;
            const date_start = data[0];
            const date_end = data[1];
            if (data?.id) {
                await jawiDB.transaction(async (trx) => {
                    await trx("events").where({ id: params.id }).update({
                        name,
                        arena,
                        certificate_prefix,
                        date_start,
                        date_end,
                    });
                });
            } else {
                throw new Error("Event not found");
            }
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },

    async resetData(id: string) {
        try {
            const event = await jawiDB("events").select("*").where({ id }).first();
            if (event?.id) {
                await jawiDB.transaction(async (trx) => {
                    // delete event winner first
                    await trx("winner").where({ "event_id": id }).delete();
                    // delete event jadwal first
                    await trx("jadwal").where({ "event_id": id }).delete();
                    // delete event undian then
                    await trx("undian").where({ "event_id": id }).delete();
                    // get peserta data
                    const pesertaData = await trx("event_peserta")
                        .innerJoin("peserta", "peserta.id", "event_peserta.peserta_id")
                        .select("event_peserta.peserta_id")
                        .where({ "event_peserta.event_id": id })
                        .groupBy("event_peserta.peserta_id");

                    for (let i = 0; i < pesertaData.length; i++) {
                        // delete event peserta
                        await trx("event_peserta").where({ "peserta_id": pesertaData[i].peserta_id }).delete();
                        // delete peserta
                        await trx("peserta").where({ "id": pesertaData[i].peserta_id }).delete();
                    }

                    // get contingent data
                    const contingentData = await trx("event_kontingen")
                        .innerJoin("kontingen", "kontingen.id", "event_kontingen.kontingen_id")
                        .select("event_kontingen.kontingen_id")
                        .where({ "event_kontingen.event_id": id })
                        .groupBy("event_kontingen.kontingen_id");

                    for (let i = 0; i < contingentData.length; i++) {
                        // delete event kontingen
                        await trx("event_kontingen").where({ "kontingen_id": contingentData[i].kontingen_id }).delete();
                        // delete peserta
                        await trx("kontingen").where({ "id": contingentData[i].kontingen_id }).delete();
                    }

                    // delete event detail data
                    await trx("event_detail").where({ "event_id": id }).delete();
                });
            } else {
                throw new Error("Event not found");
            }
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },

    async importData(params: ImportEventDataParams) {
        try {
            const buffer = Buffer.from(params.file.content, "base64");
            const workBook = new ExcelJS.Workbook();
            await workBook.xlsx.load(buffer);
            const worksheet = workBook.worksheets[0];
            const rows: any[] = [];
            let count: number = 0;
            let contingentCount: number = 0;

            await jawiDB.transaction(async (trx) => {
                worksheet.eachRow(async (row, rowNumber) => {
                    if (row.values && Array.isArray(row.values)) {
                        if (rowNumber > 1) {
                            rows.push(row.values.slice(1));
                        };
                    }
                });

                for (const value of rows) {
                    let kontingenID: string = randomUUID();
                    let eventKontingenID: string = randomUUID();
                    let pesertaID: string = randomUUID();
                    let eventDetailID: string = randomUUID();
                    let groupID: string = randomUUID();
                    let gender: string = "";
                    let kategori: string = "";
                    let golongan: string = "";
                    let kelas: string = "";
                    let matchDuration: { min: number, sec: number } = { min: 3, sec: 0 };
                    // check contingent 
                    if (value?.[0]) {
                        const kontingen = await trx("event_kontingen")
                            .select("event_kontingen.id", "event_kontingen.kontingen_id")
                            .where({ "event_kontingen.event_id": params.id })
                            .where("event_kontingen.name", "like", value[0] as string).first();

                        // insert new kontingen if not exist
                        if (!kontingen?.id) {
                            await trx("kontingen").insert({
                                id: kontingenID,
                                status: 1,
                            });

                            await trx("event_kontingen").insert({
                                id: eventKontingenID,
                                kontingen_id: kontingenID,
                                name: value[0] as string,
                                event_id: params.id,
                                status: 1,
                            });

                            contingentCount++;
                        } else {
                            eventKontingenID = kontingen.id as string;
                            kontingenID = kontingen.kontingen_id as string;
                        }

                        // check gender 
                        const genderData = await trx("gender")
                            .select("id")
                            .whereRaw('LOWER(alias) = ? OR LOWER(name) = ?', [String(value?.[2]).toLowerCase(), String(value?.[2]).toLowerCase()])
                            // .orWhere({ "LOWER(name)": String(value?.[2]).toLowerCase() })
                            .first();

                        if (genderData?.id) {
                            gender = genderData.id as string;
                        } else {
                            throw new Error(`Gender ${value[2]} not found`);
                        }

                        // check kategori
                        const kategoriData = await trx("kategori")
                            .select("id")
                            .whereRaw("LOWER(name) = ?", [String(value?.[3]).toLowerCase()])
                            .first();

                        if (kategoriData?.id) {
                            kategori = kategoriData.id as string;
                        } else {
                            throw new Error(`Kategori ${value[3]} not found`);
                        }

                        // check golongan
                        const golonganData = await trx("golongan")
                            .select("id")
                            .whereRaw("LOWER(name) = ?", [String(value?.[4]).toLowerCase()])
                            .first();

                        if (golonganData?.id) {
                            golongan = golonganData.id as string;
                        } else {
                            throw new Error(`Golongan ${value[4]} not found`);
                        }

                        // check kelas
                        if (String(value?.[3]).toLowerCase() === "tanding" || String(value?.[3]).toLowerCase() === "tanding pemasalan") {
                            if (!value?.[5] || value?.[5] === null || value?.[5] === "") {
                                throw new Error("Class value cannot be empty for this category");
                            }

                            // check kelas
                            const kelasData = await trx("kelas_tdg")
                                .select("id")
                                .whereRaw("LOWER(name) = ?", [String(value[5]).toLowerCase()])
                                .first();

                            if (kelasData?.id) {
                                kelas = kelasData.id as string;
                            } else {
                                throw new Error(`Class ${value[5]} not found`);
                            }
                        }

                        // check peserta 
                        const pesertaData = await trx("peserta")
                            .select("id")
                            .whereRaw(`LOWER(name) LIKE '%${String(value[2]).toLowerCase()}%'`)
                            .first();

                        if (!pesertaData?.id) {
                            // insert new record
                            await trx("peserta").insert({
                                id: pesertaID,
                                name: value[2] as string,
                                gender_id: gender,
                                kontingen_id: kontingenID,
                                status: 1,
                            });
                        } else {
                            pesertaID = pesertaData.id as string;
                        }

                        // get event detail
                        const eventDetailQuery = trx("event_detail").select("id").where({ "event_id": params.id, "kategori_id": kategori, "golongan_id": golongan, "gender_id": gender });

                        kelas === "" ? eventDetailQuery.whereNull("kelas_id") : eventDetailQuery.where({ "kelas_id": kelas });

                        const eventDetail = await eventDetailQuery.first();

                        switch (kategori) {
                            case ENV.KATEGORI.TANDING:
                                matchDuration = { min: 2, sec: 0 };
                                break;

                            case ENV.KATEGORI.TANDING_PEMASALAN:
                                matchDuration = { min: 1, sec: 30 };
                                break;

                            case ENV.KATEGORI.GANDA || ENV.KATEGORI.REGU || ENV.KATEGORI.TUNGGAL || ENV.KATEGORI.SOLO:
                                matchDuration = { min: 3, sec: 0 };
                                break;

                            case ENV.KATEGORI.TUNGGAL_BERSENJATA || ENV.KATEGORI.TUNGGAL_TANGAN_KOSONG:
                                matchDuration = { min: 1, sec: 20 };
                                break;

                            default:
                                matchDuration = { min: 3, sec: 0 };
                                break;
                        }

                        if (!eventDetail?.id) {
                            // insert new record
                            await trx("event_detail").insert({
                                id: eventDetailID,
                                event_id: params.id,
                                kategori_id: kategori,
                                golongan_id: golongan,
                                gender_id: gender,
                                kelas_id: kelas === "" ? null : kelas,
                                max_babak: 3,
                                min: matchDuration.min,
                                sec: matchDuration.sec,
                            })
                        } else {
                            eventDetailID = eventDetail.id as string;
                        }

                        // get team members if available
                        if ([ENV.KATEGORI.TANDING, ENV.KATEGORI.TANDING_PEMASALAN, ENV.KATEGORI.TUNGGAL, ENV.KATEGORI.TUNGGAL_BERSENJATA, ENV.KATEGORI.TUNGGAL_TANGAN_KOSONG, ENV.KATEGORI.SOLO, ENV.KATEGORI.SOLO_PEMASALAN].includes(kategori)) {
                            const memberTeams = await trx("event_peserta")
                                .innerJoin("event_detail", "event_detail.id", "event_peserta.event_detail_id")
                                .innerJoin("kategori", "kategori_id", "event_detail.kategori_id")
                                .select("event_peserta.group_id")
                                .whereRaw(jawiDB.raw(
                                    `(SELECT COUNT(ep.id)
                                FROM event_peserta ep
                                INNER JOIN event_detail ed ON ed.id = ep.event_detail_id
                                WHERE ep.event_detail_id = '${eventDetailID}'
                                AND ep.kontingen_id = '${kontingenID}'
                                AND ed.gender_id = '${gender}'
                                AND ed.kelas_id ${kelas === "" ? "IS NULL" : `= '${kelas}'`}
                                AND ep.event_id = '${params.id}' LIMIT 1) < kategori.max_athlete`
                                ))
                                .andWhere({ "event_peserta.event_detail_id": eventDetailID, "event_peserta.kontingen_id": kontingenID, "event_peserta.event_id": params.id })
                                .first();

                            if (memberTeams?.group_id) {
                                groupID = memberTeams.group_id as string;
                            }
                        }

                        // insert event peserta query
                        await trx("event_peserta").insert({
                            id: randomUUID(),
                            peserta_id: pesertaID,
                            kontingen_id: eventKontingenID,
                            event_detail_id: eventDetailID,
                            group_id: groupID,
                            status: 1,
                            event_id: params.id,
                        });

                        count++;
                    } else {
                        throw new Error("Wrong excel content format");
                    }
                }
            });

            return { rows, count, contingentCount };
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
}

export default eventsRepository;