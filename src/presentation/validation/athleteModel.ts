import { athletesModelSchema } from "@musthida/scoring-entities";
import { entityRule } from "./entityRule";
import type { Rule } from "antd/es/form"

export type AthleteProps = {
    id?: Rule[],
    name?: Rule[],
    kontingenId?: Rule[],
    eventId?: Rule[],
    genderId?: Rule[],
    kelasId?: Rule[],
    golonganId?: Rule[],
    kategoriId?: Rule[],
    status?: Rule[],
}

const saveAthlete: { [k in keyof AthleteProps]: Rule[] } = {
    id: [{ required: false }],
    name: [{ required: true, message: "Name cannot be empty" }, entityRule(athletesModelSchema.shape.name)],
    kontingenId: [{ required: true, message: "Contingent should be selected" }],
    genderId: [{ required: true, message: "Gender should be selected" }],
    eventId: [{ required: true, message: "Event should be selected" }],
    golonganId: [{ required: true, message: "Golongan should be selected" }],
    kategoriId: [{ required: true, message: "Kategori should be selected" }],
    kelasId: [{ required: false }],
    status: [{ required: false }],
}

export type SaveAthleteTeamsProps = {
    id?: Rule[],
    teamsId?: Rule[],
}

export const saveAthleteTeams: { [k in keyof SaveAthleteTeamsProps]: Rule[] } = {
    id: [{ required: true }],
    teamsId: [
        { required: true, message: "Teams should be at least one person selected", type: "array" }
    ]
}

export default saveAthlete;