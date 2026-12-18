export const KategoriObject = {
    tanding: "d49c323b-d5e9-11ed-855f-fa163e1554d0",
    tandingPemasalan: "4f1243e9-36f0-47ec-a30f-2bd1a2d76f26",
    tunggal: "d49c460f-d5e9-11ed-855f-fa163e1554d0",
    tunggalTanganKosong: "bcaaa103-ae19-4087-90f3-37eae7c24da1",
    tunggalBersenjata: "2e5ae3b1-326e-4fed-872c-6bad86accb05",
    tunggalFullPemasalan: "3fc4c76e-11ae-4142-acdb-f81f129b557a",
    bakuBerkelompok: "d49c21c7-d5e9-11ed-855f-fa163e1554d0",
    bakuBerpasangan: "d49c28a6-d5e9-11ed-855f-fa163e1554d0",
    bakuPerorangan: "d49c2e58-d5e9-11ed-855f-fa163e1554d0",
    regu: "d49c4d15-d5e9-11ed-855f-fa163e1554d0",
    reguPemasalan: "cc04e247-81db-4962-a57a-0883ff96cc94",
    solo: "89757f38-f2f3-4c3d-ad8d-1857a948690b",
    soloPemasalan: "a6bdc8e5-c83c-4726-867e-97334d45d891",
    gandaPemasalan: "a50ca072-df31-4124-80ab-a6f86e8558d1",
    ganda: "d49c498d-d5e9-11ed-855f-fa163e1554d0",
} as const;

export type KategoriObject = typeof KategoriObject;

export const uuidToKeyMap = Object.fromEntries(
    Object.entries(KategoriObject).map(([key, value]) => [value, key])
) as Record<string, keyof typeof KategoriObject>;


export const GandaSoloID = {
    solo: "89757f38-f2f3-4c3d-ad8d-1857a948690b",
    soloPemasalan: "a6bdc8e5-c83c-4726-867e-97334d45d891",
    gandaPemasalan: "a50ca072-df31-4124-80ab-a6f86e8558d1",
    ganda: "d49c498d-d5e9-11ed-855f-fa163e1554d0",
} as const;

export type GandaSoloID = typeof GandaSoloID;

export const gandaSoloToKeyMap = Object.fromEntries(
    Object.entries(GandaSoloID).map(([key, value]) => [value, key])
) as Record<string, keyof typeof GandaSoloID>;

export const TandingID = {
    tanding: "d49c323b-d5e9-11ed-855f-fa163e1554d0",
    tandingPemasalan: "4f1243e9-36f0-47ec-a30f-2bd1a2d76f26",
} as const;

export type TandingID = typeof TandingID;

export const tandingToKeyMap = Object.fromEntries(
    Object.entries(TandingID).map(([key, value]) => [value, key])
) as Record<string, keyof typeof TandingID>;

export const TunggalReguID = {
    tunggal: "d49c460f-d5e9-11ed-855f-fa163e1554d0",
    tunggalTanganKosong: "bcaaa103-ae19-4087-90f3-37eae7c24da1",
    tunggalBersenjata: "2e5ae3b1-326e-4fed-872c-6bad86accb05",
    tunggalFullPemasalan: "3fc4c76e-11ae-4142-acdb-f81f129b557a",
    bakuBerkelompok: "d49c21c7-d5e9-11ed-855f-fa163e1554d0",
    bakuBerpasangan: "d49c28a6-d5e9-11ed-855f-fa163e1554d0",
    bakuPerorangan: "d49c2e58-d5e9-11ed-855f-fa163e1554d0",
    regu: "d49c4d15-d5e9-11ed-855f-fa163e1554d0",
    reguPemasalan: "cc04e247-81db-4962-a57a-0883ff96cc94",
} as const;

export type TunggalReguID = typeof TunggalReguID;

export const tunggalReguToKeyMap = Object.fromEntries(
    Object.entries(TunggalReguID).map(([key, value]) => [value, key])
) as Record<string, keyof typeof TunggalReguID>;

export const TunggalID = {
    tunggal: "d49c460f-d5e9-11ed-855f-fa163e1554d0",
    tunggalTanganKosong: "bcaaa103-ae19-4087-90f3-37eae7c24da1",
    tunggalBersenjata: "2e5ae3b1-326e-4fed-872c-6bad86accb05",
    tunggalFullPemasalan: "3fc4c76e-11ae-4142-acdb-f81f129b557a",
}

export type TunggalID = typeof TunggalID;

export const tunggalToKeyMap = Object.fromEntries(
    Object.entries(TunggalID).map(([key, value]) => [value, key])
) as Record<string, keyof typeof TunggalID>;

export const ReguID = {
    regu: "d49c4d15-d5e9-11ed-855f-fa163e1554d0",
    reguPemasalan: "cc04e247-81db-4962-a57a-0883ff96cc94",
}

export type ReguID = typeof ReguID;

export const reguToKeyMap = Object.fromEntries(
    Object.entries(ReguID).map(([key, value]) => [value, key])
) as Record<string, keyof typeof ReguID>;

export const BakuID = {
    regu: "d49c4d15-d5e9-11ed-855f-fa163e1554d0",
    reguPemasalan: "cc04e247-81db-4962-a57a-0883ff96cc94",
}

export type BakuID = typeof BakuID;

export const bakuToKeyMap = Object.fromEntries(
    Object.entries(BakuID).map(([key, value]) => [value, key])
) as Record<string, keyof typeof BakuID>;

export const tunggalReguIDS: readonly string[] = Object.values(TunggalReguID);

export const gandaSoloIDS: readonly string[] = Object.values(GandaSoloID);

export const tandingIDS: readonly string[] = Object.values(TandingID);

export const tunggalIDS: readonly string[] = Object.values(TunggalID);

export const reguIDS: readonly string[] = Object.values(ReguID);

export const bakuIDS: readonly string[] = Object.values(BakuID);