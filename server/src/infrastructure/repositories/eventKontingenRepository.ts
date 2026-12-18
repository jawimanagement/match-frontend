import type { ContingentOption } from "../../domain/entities";
import type { EventKontingenRepository } from "../../application/ports/eventKontingen.repository";
import type { Actor } from "../../application/contracts/actor";
import type { SaveContingentParams } from "../../domain/entities";
import dataTableQuery from "../database/datatable";
import type { DataTableRequest } from "../../application/contracts/datatable";
import type { PersistenceDependencies } from "./dependencies";
export default function createEventKontingenRepository({
  mainDB,
  logger,
  newId: randomUUID,
}: PersistenceDependencies) {
  const eventKontingenRepository: EventKontingenRepository = {
    async save(params: SaveContingentParams, actor: Actor) {
      try {
        const user = actor;
        await mainDB.transaction(async (trx) => {
          if (params.id) {
            const eventKontingenData = {
              name: params.name,
              status: params.status,
              updated_by: user.id,
              updated_at: new Date(),
            };
            await trx("event_kontingen")
              .where({ id: params.id })
              .update(eventKontingenData);
            await logger.save(
              "event_kontingen",
              eventKontingenData,
              params.id,
              "update",
            );
          } else {
            const kontingenID = randomUUID();
            const kontingenData = {
              id: kontingenID,
              status: 1,
            };
            await trx("kontingen").insert(kontingenData);
            await logger.save(
              "kontingen",
              kontingenData,
              kontingenID,
              "insert",
            );
            const eventKontingenData = {
              id: randomUUID(),
              name: params.name,
              status: params.status,
              event_id: params.eventId,
              kontingen_id: kontingenID,
              created_by: user.id,
            };
            await trx("event_kontingen").insert(eventKontingenData);
            await logger.save(
              "event_kontingen",
              eventKontingenData,
              eventKontingenData.id,
              "insert",
            );
          }
        });
      } catch (error: any) {
        throw new Error(error?.message || error);
      }
    },
    async list(params: DataTableRequest) {
      const baseQuery = mainDB("event_kontingen")
        .innerJoin("events", "events.id", "event_kontingen.event_id")
        .select(
          "event_kontingen.id",
          "event_kontingen.name",
          "event_kontingen.status",
          "events.name as event_name",
          "event_kontingen.event_id",
          mainDB.raw(`(
                SELECT COUNT(ep.id)
                FROM event_peserta ep
                WHERE ep.kontingen_id = event_kontingen.id AND ep.status = 1
                ) as athlete_count`),
        );
      let sortDir = "";
      let sortColumn = "";
      params.columns.forEach((item) => {
        if (item.sortDir !== "") {
          sortDir = item.sortDir;
          sortColumn = item.name;
        }
      });
      if (sortColumn !== "" && sortDir !== "")
        baseQuery.orderBy(sortColumn, sortDir);
      // Clone for total count with filter
      const countQuery = mainDB("event_kontingen")
        .innerJoin("events", "events.id", "event_kontingen.event_id")
        .count({ total: "*" });
      countQuery.where((builder) =>
        dataTableQuery.searchQuery(builder, params),
      );
      // Apply same filters to main query
      baseQuery.where((builder) => dataTableQuery.searchQuery(builder, params));
      // Now apply pagination to baseQuery
      baseQuery.limit(params.limit).offset(params.offset);
      const [countResult] = await countQuery;
      const total = Number(countResult.total);
      const list = await baseQuery;
      return { list, total };
    },
    async remove(id: string) {
      try {
        await mainDB.transaction(async (trx) => {
          await trx("event_kontingen").where({ id }).delete();
          await logger.save("event_kontingen", {}, id, "delete");
        });
      } catch (error: any) {
        throw new Error(error?.message || error);
      }
    },
    async getByEvent(event_id: string) {
      const data = await mainDB("event_kontingen")
        .where({ event_id })
        .select("id", "name");
      return data as ContingentOption[];
    },
    async updateStatus(id: string, actor: Actor) {
      try {
        const user = actor;
        const athlete = await mainDB("event_kontingen").where({ id }).first();
        if (!athlete?.id) throw new Error("Contigent not found");
        await mainDB.transaction(async (trx) => {
          const data = {
            status: athlete?.status === 0 ? 1 : 0,
            paid: athlete?.paid === 0 ? 1 : 0,
            updated_at: new Date(),
            updated_by: user.id,
          };
          await trx("event_kontingen").where({ id }).update(data);
          await logger.save("event_kontingen", data, id, "update");
        });
      } catch (error: any) {
        throw new Error(error?.message || error);
      }
    },
  };
  return eventKontingenRepository;
}
