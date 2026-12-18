import { contingentModelSchema } from "@musthida/scoring-entities";
import { entityRule } from "./entityRule";
import type { Rule } from "antd/es/form"

export type KontingenProps = {
    id?: Rule[],
    name?: Rule[],
    status?: Rule[],
    eventId?: Rule[],
}

const saveKontingen: { [k in keyof KontingenProps]: Rule[] } = {
    id: [{ required: false }],
    name: [
        { required: true, message: "Name cannot be empty" },
        entityRule(contingentModelSchema.shape.name),
    ],
    eventId: [
        { required: true, message: "Event should be selected" },
    ],
    status: [{ required: false, type: "boolean" }],
}

export default saveKontingen;
