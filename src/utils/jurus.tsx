export type JurusArrayProps = {
    title: {
        id: string;
        en: string | null;
    },
    key: string;
}

export const tunggalReguJurusType: JurusArrayProps[] = [
    {
        title: {
            id: "Kebenaran",
            en: "Validity",
        },
        key: "kebenaran",
    },
    {
        title: {
            id: "Kemantapan",
            en: "Power",
        },
        key: "kemantapan",
    },
    {
        title: {
            id: "Subtotal",
            en: null,
        },
        key: "subtotal",
    },
];

export const gandaSoloJurusType: JurusArrayProps[] = [
    {
        title: {
            id: "Serang Bela",
            en: "Attack Defence",
        },
        key: "serang_bela",
    },
    {
        title: {
            id: "Kemantapan Gerak",
            en: "Stability of movement",
        },
        key: "kemantapan_gerak",
    },
    {
        title: {
            id: "Stamina",
            en: "Stamina",
        },
        key: "stamina",
    },
    {
        title: {
            id: "Subtotal",
            en: null,
        },
        key: "subtotal",
    },
];