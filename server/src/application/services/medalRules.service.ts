import type { SaveMedalRulesParams } from "../contracts/medalRules";
import type { Actor } from "../contracts/actor";
import type { MedalRulesRepository } from "../ports/medalRules.repository";
export function createMedalRulesService(repository: MedalRulesRepository): MedalRulesRepository {
    return {
        save(params: SaveMedalRulesParams, actor: Actor) { return repository.save(params, actor); },
        info(id: string) { return repository.info(id); },
    };
}
export type MedalRulesService = ReturnType<typeof createMedalRulesService>;
