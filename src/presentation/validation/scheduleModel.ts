import type { Rule } from "antd/es/form"

export type ScheduleModelProps = {
    id?: Rule[],
    kategoriId?: Rule[],
    golonganId?: Rule[],
    genderId?: Rule[],
    eventId?: Rule[],
    kelasId?: Rule[],
    redCorner?: Rule[],
    blueCorner?: Rule[],
    date?: Rule[],
    cualification?: Rule[],
    partai?: Rule[],
    arena?: Rule[],
    pool?: Rule[],
    sesi?: Rule[],
};

const saveSchedule: { [k in keyof ScheduleModelProps]: Rule[] } = {
    id: [{ required: false }],
    kategoriId: [{ required: true, message: "Kategori should be selected" }],
    golonganId: [{ required: true, message: "Golongan should be selected" }],
    genderId: [{ required: true, message: "Gender should be selected" }],
    eventId: [{ required: true, message: "Event should be selected" }],
    kelasId: [{ required: false }],
    redCorner: [{ required: true, message: "Red Corner should be selected" }],
    blueCorner: [{ required: true, message: "Blue Corner should be selected" }],
    date: [{ required: true, message: "Date should be selected" }],
    cualification: [{ required: true, message: "Cualification should be selected" }],
    partai: [{ required: true, message: "Partai cannot be empty" }],
    arena: [{ required: true, message: "Arena should be selected" }],
    pool: [{ required: true, message: "Pool should be selected" }],
    sesi: [{ required: true, message: "Sesi should be selected" }],
}

export default saveSchedule;