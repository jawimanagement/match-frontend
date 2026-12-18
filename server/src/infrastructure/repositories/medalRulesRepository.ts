import type { MedalRulesRepository } from "../../application/ports/medalRules.repository";
import type { SaveMedalRulesParams } from "../../application/contracts/medalRules";
import type { Actor } from "../../application/contracts/actor";
import type { PersistenceDependencies } from "./dependencies";
export default function createMedalRulesRepository({
  mainDB,
  logger,
  newId: randomUUID,
}: PersistenceDependencies) {
  const medalRulesRepository: MedalRulesRepository = {
    async save(params: SaveMedalRulesParams, actor: Actor) {
      try {
        const user = actor;
        const { eventId: event_id } = params;
        const existingRules = await mainDB("medal_rules").where({ event_id });
        await mainDB.transaction(async (trx) => {
          // delete all rules first
          for (let i = 0; i < existingRules.length; i++) {
            await trx("medal_rules")
              .where({ id: existingRules[i].id })
              .delete();
            await logger.save(
              "medal_rules",
              {},
              existingRules[i].id as string,
              "delete",
            );
          }
          // insert new record then
          for (let i = 0; i < params.rules.length; i++) {
            const {
              categories,
              key: name,
              medalValue: output,
              rulesValue: input,
            } = params.rules[i];
            const data = {
              id: randomUUID(),
              categories: JSON.stringify(categories),
              name,
              output,
              event_id,
              input,
              created_by: user.id,
            };
            await trx("medal_rules").insert(data);
            await logger.save("medal_rules", data, data.id, "insert");
          }
        });
      } catch (error: any) {
        throw new Error(error?.message || error);
      }
    },
    async info(id: string) {
      const data = await mainDB("medal_rules")
        .select("id", "name", "categories", "output", "input")
        .where({ event_id: id })
        .orderBy("inc", "asc");
      return data;
    },
  };
  return medalRulesRepository;
}
