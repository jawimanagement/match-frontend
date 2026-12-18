import type { SaveMedalRulesParams } from "../contracts/medalRules";
import type { Actor } from "../contracts/actor";
export interface MedalRulesRepository {
    save(params: SaveMedalRulesParams, actor: Actor): Promise<void>;
    info(id: string): Promise<unknown[]>;
}
