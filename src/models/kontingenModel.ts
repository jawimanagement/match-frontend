import { Rule } from "antd/es/form"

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
        { min: 4, message: "Name must be at least 4 characters" },
    ],
    eventId: [
        { required: true, message: "Event should be selected" },
    ],
    status: [{ required: false, type: "boolean" }],
}

export default saveKontingen;
