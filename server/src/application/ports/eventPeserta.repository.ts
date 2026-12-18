import type { AdminParticipantInfo, AthleteOption } from "../../domain/entities";
import type { SaveParticipantParams, GetByDetailParams } from "../contracts/eventPeserta";
import type { Actor } from "../contracts/actor";
import type { DataTableRequest } from "../contracts/datatable";
export interface EventPesertaRepository {
    list(params: DataTableRequest): Promise<{
        list: unknown[];
        total: number;
    }>;
    info(id: string): Promise<AdminParticipantInfo>;
    save(params: SaveParticipantParams, actor: Actor): Promise<void>;
    remove(id: string): Promise<void>;
    updateGroupID(id: string, actor: Actor): Promise<void>;
    getTeamMembers(id: string): Promise<{
        detail: unknown;
        teams: string[];
        athletes: AthleteOption[];
    }>;
    saveTeamMembers(id: string, teamsId: string[], actor: Actor): Promise<void>;
    getByDetail(params: GetByDetailParams): Promise<unknown[]>;
    updateStatus(id: string, actor: Actor): Promise<void>;
}
