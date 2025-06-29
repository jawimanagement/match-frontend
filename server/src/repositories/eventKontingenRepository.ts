import { Request } from "express";
import { randomUUID } from "crypto";
import { EventKontingen } from "../domain/EventKontingen";
import jawiDB from "../services/knexJawiDB";
import dataTableQuery, { DataTableRequest } from "../utils/datatable";
import middleware from "../config/middleware";
import logger from "../services/logger";

const eventKontingenRepository = {
    async save(params: EventKontingen, req: Request) {
        try {
            const user = await middleware.getInfoByToken(req);
            await jawiDB.transaction(async (trx) => {
                if (params.id) {
                    const eventKontingenData = {
                        name: params.name,
                        status: params.status,
                        updated_by: user.id,
                        updated_at: new Date(),
                    };

                    await trx("event_kontingen").where({ "id": params.id }).update(eventKontingenData);

                    await logger.save("event_kontingen", eventKontingenData, params.id, "update");
                } else {
                    const kontingenID = randomUUID();

                    const kontingenData = {
                        id: kontingenID,
                        status: 1,
                    };

                    await trx("kontingen").insert(kontingenData);

                    await logger.save("kontingen", kontingenData, kontingenID, "insert");

                    const eventKontingenData = {
                        id: randomUUID(),
                        name: params.name,
                        status: params.status,
                        event_id: params.eventId,
                        kontingen_id: kontingenID,
                        created_by: user.id,
                    };

                    await trx("event_kontingen").insert(eventKontingenData);

                    await logger.save("event_kontingen", eventKontingenData, eventKontingenData.id, "insert");
                }
            })
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },

    async list(params: DataTableRequest) {
        const baseQuery = jawiDB("event_kontingen")
            .innerJoin("events", "events.id", "event_kontingen.event_id")
            .select(
                "event_kontingen.id",
                "event_kontingen.name",
                "event_kontingen.status",
                "events.name as event_name",
                "event_kontingen.event_id",
                jawiDB.raw(`(
                SELECT COUNT(ep.id)
                FROM event_peserta ep
                WHERE ep.kontingen_id = event_kontingen.id AND ep.status = 1
                ) as athlete_count`),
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

        // Clone for total count with filter
        const countQuery = jawiDB("event_kontingen")
            .innerJoin("events", "events.id", "event_kontingen.event_id")
            .count({ total: "*" });
        countQuery.where((builder) => dataTableQuery.searchQuery(builder, params));

        // Apply same filters to main query
        baseQuery.where((builder) => dataTableQuery.searchQuery(builder, params));

        // Now apply pagination to baseQuery
        baseQuery.limit(params.limit).offset(params.offset);

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        return { list, total, query: baseQuery.toQuery() };
    },

    async remove(id: string) {
        try {
            await jawiDB.transaction(async (trx) => {
                await trx("event_kontingen").where({ id }).delete();
                await logger.save("event_kontingen", {}, id, "delete");
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },

    async getByEvent(event_id: string) {
        const data = await jawiDB("event_kontingen").where({ event_id })
            .select("id", "name");

        return data as { id: string, name: string }[];
    },

    async updateStatus(id: string, req: Request) {
        try {
            const user = await middleware.getInfoByToken(req);
            const athlete = await jawiDB("event_kontingen").where({ id }).first();

            if (!athlete?.id) throw new Error("Contigent not found");

            await jawiDB.transaction(async (trx) => {
                const data = {
                    status: athlete?.status === 0 ? 1 : 0,
                    paid: athlete?.paid === 0 ? 1 : 0,
                    updated_at: new Date(),
                    updated_by: user.id,
                }

                await trx("event_kontingen").where({ id }).update(data);

                await logger.save("event_kontingen", data, id, "update");
            });
        } catch (error: any) {
            throw new Error(error?.message || error);
        }
    },
}

export default eventKontingenRepository;