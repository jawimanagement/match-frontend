import { Request } from "express";
import { randomUUID } from "crypto";
import { EventKontingen } from "../domain/EventKontingen";
import jawiDB from "../services/knexJawiDB";
import dataTableQuery, { DataTableRequest } from "../utils/datatable";
import middleware from "../config/middleware";

const eventKontingenRepository = {
    async save(params: EventKontingen, req: Request) {
        try {
            const user = await middleware.getInfoByToken(req);
            await jawiDB.transaction(async (trx) => {
                if (params.id) {
                    await trx("event_kontingen")
                        .where({ "id": params.id })
                        .where({ "event_id": params.eventId })
                        .update({
                            name: params.name,
                            status: params.status,
                            updated_by: user.id,
                        });
                } else {
                    const kontingenID = randomUUID();

                    await trx("kontingen").insert({
                        id: kontingenID,
                        status: 1,
                    });

                    await trx("event_kontingen").insert({
                        id: randomUUID(),
                        name: params.name,
                        status: params.status,
                        event_id: params.eventId,
                        kontingen_id: kontingenID,
                        created_by: user.id,
                    });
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
}

export default eventKontingenRepository;