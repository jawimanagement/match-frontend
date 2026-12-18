import type { AthletesModel } from "@musthida/scoring-entities";
export type EventPesertaProps = Pick<AthletesModel, "name"> & { genderId: string };
