import { Request } from "express";
import middleware from "../config/middleware";
import mainDB from "../services/knexMainDB";
import logger from "../services/logger";
import { randomUUID } from "crypto";

interface MedalRulesProps {
    categories: string[];
    key: string;
    medalValue?: number;
    rulesValue?: string;
}

export interface SaveMedalRulesParams {
    eventId: string;
    rules: MedalRulesProps[];
}

const medalRulesRepository = {
    async save(params: SaveMedalRulesParams, req: Request) {
        try {
            const user = await middleware.getInfoByToken(req);
            const { eventId: event_id } = params;
            const existingRules = await mainDB("medal_rules").where({ event_id });
            await mainDB.transaction(async (trx) => {
                // delete all rules first
                for (let i = 0; i < existingRules.length; i++) {
                    await trx("medal_rules").where({ id: existingRules[i].id }).delete();
                    await logger.save("medal_rules", {}, existingRules[i].id as string, "delete");
                }

                // insert new record then
                for (let i = 0; i < params.rules.length; i++) {
                    const { categories, key: name, medalValue: output, rulesValue: input } = params.rules[i];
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
        const data = await mainDB("medal_rules").select("id", "name", "categories", "output", "input").where({ event_id: id }).orderBy("inc", "asc");
        return data;
    }
}

export default medalRulesRepository;