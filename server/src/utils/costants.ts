const finalScoreData = {
    red: 0,
    blue: 0,
    time: {
        red: 0,
        blue: 0,
    },
    dev: {
        red: 0,
        blue: 0,
    },
    penalty: {
        red: 0,
        blue: 0,
    },
    median: {
        red: 0,
        blue: 0,
    },
    mean: {
        red: 0,
        blue: 0,
    },
    bina: {
        red: 0,
        blue: 0,
    },
    hukum: {
        red: 0,
        blue: 0,
    },
    peringatan: {
        red: 0,
        blue: 0,
    },
    jatuh: {
        red: 0,
        blue: 0,
    },
    tendang: {
        red: 0,
        blue: 0,
    },
    pukul: {
        red: 0,
        blue: 0,
    },
};

const KategoriObject = {
    tanding: process.env.TANDING as string,
    tandingPemasalan: process.env.TANDING_PEMASALAN as string,
    tunggal: process.env.TUNGGAL as string,
    tunggalTanganKosong: process.env.TUNGGAL_TANGAN_KOSONG as string,
    tunggalBersenjata: process.env.TUNGGAL_BERSENJATA as string,
    tunggalFullPemasalan: process.env.TUNGGAL_PEMASALAN as string,
    bakuBerkelompok: process.env.JURUS_BAKU_BERKELOMPOK as string,
    bakuBerpasangan: process.env.JURUS_BAKU_BERPASANGAN as string,
    bakuPerorangan: process.env.JURUS_BAKU_PERORANGAN as string,
    regu: process.env.REGU as string,
    reguPemasalan: process.env.REGU_PEMASALAN as string,
    solo: process.env.SOLO as string,
    soloPemasalan: process.env.SOLO_PEMASALAN as string,
    gandaPemasalan: process.env.GANDA_PEMASALAN as string,
    ganda: process.env.GANDA as string,
} as const;

export type KategoriObject = typeof KategoriObject;

const GandaSoloID = {
    solo: KategoriObject.solo,
    soloPemasalan: KategoriObject.soloPemasalan,
    gandaPemasalan: KategoriObject.gandaPemasalan,
    ganda: KategoriObject.ganda,
} as const;

export type GandaSoloID = typeof GandaSoloID;

const TandingID = {
    tanding: KategoriObject.tanding,
    tandingPemasalan: KategoriObject.tandingPemasalan,
} as const;

export type TandingID = typeof TandingID;

const TunggalReguID = {
    tunggal: KategoriObject.tunggal,
    tunggalTanganKosong: KategoriObject.tunggalTanganKosong,
    tunggalBersenjata: KategoriObject.tunggalBersenjata,
    tunggalFullPemasalan: KategoriObject.tunggalFullPemasalan,
    bakuBerkelompok: KategoriObject.bakuBerkelompok,
    bakuBerpasangan: KategoriObject.bakuBerpasangan,
    bakuPerorangan: KategoriObject.bakuPerorangan,
    regu: KategoriObject.regu,
    reguPemasalan: KategoriObject.reguPemasalan,
} as const;

export type TunggalReguID = typeof TunggalReguID;

const TunggalID = {
    tunggal: KategoriObject.tunggal,
    tunggalTanganKosong: KategoriObject.tunggalTanganKosong,
    tunggalBersenjata: KategoriObject.tunggalBersenjata,
    tunggalFullPemasalan: KategoriObject.tunggalFullPemasalan,
}

export type TunggalID = typeof TunggalID;

const ReguID = {
    regu: KategoriObject.regu,
    reguPemasalan: KategoriObject.reguPemasalan,
}

export type ReguID = typeof ReguID;

const BakuID = {
    bakuBerkelompok: KategoriObject.bakuBerkelompok,
    bakuBerpasangan: KategoriObject.bakuBerpasangan,
    bakuPerorangan: KategoriObject.bakuPerorangan,
}

export type BakuID = typeof BakuID;

const tunggalReguIDS = Object.values(TunggalReguID);

const gandaSoloIDS = Object.values(GandaSoloID);

const tandingIDS = Object.values(TandingID);

const tunggalIDS = Object.values(TunggalID);

const reguIDS = Object.values(ReguID);

const bakuIDS = Object.values(BakuID);

const noesaConstants = {
    finalScoreData,
    tunggalReguIDS,
    gandaSoloIDS,
    tandingIDS,
    tunggalIDS,
    reguIDS,
    bakuIDS,
};

export default noesaConstants;