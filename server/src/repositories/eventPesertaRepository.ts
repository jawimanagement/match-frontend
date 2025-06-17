import { randomUUID } from "crypto";
import jawiDB from "../services/knexJawiDB";
import { DataTableRequest } from "../utils/datatable";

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

const eventPesertaRepository = {
    async list(params: DataTableRequest) {
        const baseQuery = jawiDB("event_peserta")
            .innerJoin("peserta", "event_peserta.peserta_id", "peserta.id")
            .innerJoin("gender", "peserta.gender_id", "gender.id")
            .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id")
            .select(
                "event_peserta.id",
                "peserta.name",
                "event_peserta.status",
                "gender.alias as gender",
                "event_kontingen.name as kontingen",
            )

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
            .innerJoin("event_kontingen", "event_kontingen.id", "event_peserta.kontingen_id");
        countQuery.where((builder) => applySearchFilter(builder));

        // Apply same filters to main query
        baseQuery.where((builder) => applySearchFilter(builder));

        // Now apply pagination to baseQuery
        baseQuery.limit(params.limit).offset(params.offset);

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        return { list, total };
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

    async save(params: savePesertaParams) {
        let eventDetailID;

        const eventDetailData = await jawiDB("event_detail")
            .select("id")
            .where({ "kategori_id": params.kategoriId, "golongan_id": params.golonganId, "gender_id": params.genderId, "event_id": params.eventId, "kelas_id": params?.kelasId ?? null })
            .first();

        if (eventDetailData) {
            eventDetailID = eventDetailData.id;
        } else {
            eventDetailID = randomUUID();
            await jawiDB("event_detail").insert({ "kategori_id": params.kategoriId, "golongan_id": params.golonganId, "gender_id": params.genderId, "event_id": params.eventId, "kelas_id": params?.kelasId ?? null, "id": eventDetailID });
        }

        if (params.id && params.pesertaId) {
            await jawiDB("peserta").where({ "id": params.pesertaId })
                .update({
                    "name": params.name,
                    "gender_id": params.genderId,
                });

            await jawiDB("event_peserta")
                .where({ id: params.id })
                .update({
                    "event_detail_id": eventDetailID,
                    "kontingen_id": params.kontingenId,
                    "event_id": params.eventId,
                    "status": params.status,
                });
        } else {
            const pesertaID = randomUUID();

            await jawiDB("peserta")
                .insert({
                    "name": params.name,
                    "gender_id": params.genderId,
                    "id": pesertaID,
                });

            await jawiDB("event_peserta")
                .insert({
                    "event_detail_id": eventDetailID,
                    "kontingen_id": params.kontingenId,
                    "event_id": params.eventId,
                    "peserta_id": pesertaID,
                    "group_id": randomUUID(),
                    "status": params.status,
                    "id": randomUUID(),
                });
        }
    },

    async remove(id: string) {
        await jawiDB("event_peserta").where({ id }).delete();
    },
}

export default eventPesertaRepository;