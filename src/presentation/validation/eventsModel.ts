import { eventsModelSchema } from "@musthida/scoring-entities";
import { entityRule } from "./entityRule";
import type { Rule } from "antd/es/form"

export type EventsModelProps = {
    id?: Rule[],
    name?: Rule[],
    date?: Rule[],
    certificatePrefix?: Rule[],
    arena?: Rule[],
}

const saveEvents: { [k in keyof EventsModelProps]: Rule[] } = {
    id: [{ required: true }],
    name: [{ required: true, message: "Name cannot be empty" }, entityRule(eventsModelSchema.shape.name)],
    date: [{ required: true, message: "Date cannot be empty" }, { type: "array", message: "Please select both start and end date" }],
    certificatePrefix: [{ required: false }],
    arena: [{ required: true, message: "Arena cannot be empty" }, entityRule(eventsModelSchema.shape.arena.unwrap(), Number)],
}

export default saveEvents;