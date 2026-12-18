import type {
    AthletesModel, EventsModel, AgeGroupModel, MatchScheduleModel, CategoryModel,
    WeightClassModel, ContingentModel, ParticipantModel, ParticipantTeamModel, UsersModel,
} from "@musthida/scoring-entities";

// Projections for the current admin API. IDs remain opaque strings until the
// UUID database is migrated. See TODOS.md before using full model validators.
export type EventOption = Pick<EventsModel, "id" | "name">;
export type CategoryOption = Pick<CategoryModel, "id" | "name">;
export type AgeGroupOption = Pick<AgeGroupModel, "id" | "name">;
export type WeightClassOption = Pick<WeightClassModel, "id" | "name">;
export type ContingentOption = Pick<ContingentModel, "id" | "name">;
export type AthleteOption = Pick<AthletesModel, "id" | "name">;

export type AdminEventInfo = Pick<EventsModel, "id" | "name" | "arena"> & {
    date_start: string;
    date_end: string;
    certificate_prefix: string | null;
};

export type SaveEventParams = Pick<EventsModel, "id" | "name"> & {
    // HTML forms currently submit the arena as text.
    arena: string;
    certificatePrefix?: string;
    date: string[];
};

export type SaveContingentParams = Pick<ContingentModel, "name"> & {
    id?: ContingentModel["id"];
    eventId: ContingentModel["events_id"];
    status: number;
};

export type ParticipantDetailParams = {
    eventId: ParticipantTeamModel["events_id"];
    kategoriId: CategoryModel["id"];
    golonganId: AgeGroupModel["id"];
    kelasId?: WeightClassModel["id"];
    genderId: string;
};

export type SaveParticipantParams = ParticipantDetailParams & Pick<AthletesModel, "name"> & {
    id?: ParticipantModel["id"];
    status: number;
    // Legacy pesertaId identifies the athlete row, not the team.
    pesertaId?: ParticipantModel["athletes_id"];
    kontingenId?: ParticipantTeamModel["contingent_id"];
};

export type AdminParticipantInfo = Pick<AthletesModel, "name"> & Pick<ParticipantModel, "id"> & {
    status: number;
    event_id: ParticipantTeamModel["events_id"];
    // Legacy peserta_id identifies the athlete; group_id identifies the team.
    peserta_id: ParticipantModel["athletes_id"];
    kelas_id: WeightClassModel["id"] | null;
    gender_id: string;
    golongan_id: AgeGroupModel["id"];
    kategori_id: CategoryModel["id"];
    kontingen_id: ParticipantTeamModel["contingent_id"];
};

export type SaveScheduleParams = ParticipantDetailParams & Pick<MatchScheduleModel, "pool"> & {
    arena: NonNullable<MatchScheduleModel["arena"]>;
    id?: MatchScheduleModel["id"];
    partai: string | number;
    date: string;
    cualification: number;
    sesi: number;
    blueCorner: NonNullable<MatchScheduleModel["blue_corner"]>;
    redCorner: NonNullable<MatchScheduleModel["red_corner"]>;
};

export type AdminCredentialUser = Pick<UsersModel, "id" | "name" | "password"> & {
    email: string;
    role_id: UsersModel["roles_id"];
};
