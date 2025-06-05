import { create } from "zustand";
import { persist, PersistOptions } from 'zustand/middleware'

interface MatchesContextType {
    kategori: string | null;
    setKategori: (value: string | null) => void;
    golongan: string | null;
    setGolongan: (value: string | null) => void;
    partai: string | null;
    setPartai: (value: string | null) => void;
    kategoriID: string | null;
    setKategoriID: (value: string | null) => void;
    jadwalID: string | null;
    setJadwalID: (value: string | null) => void;
    resetMatch: () => void;
}

type CustomPersistOptions = PersistOptions<MatchesContextType> & {
    getStorage: () => Storage;
};

export const useMatch = create(
    persist<MatchesContextType>(
        (set) => {
            return ({
                kategori: null,
                setKategori: (value: string | null) => set({ kategori: value }),
                golongan: null,
                setGolongan: (value: string | null) => set({ golongan: value }),
                partai: null,
                setPartai: (value: string | null) => set({ partai: value }),
                kategoriID: null,
                setKategoriID: (value: string | null) => set({ kategoriID: value }),
                jadwalID: null,
                setJadwalID: (value: string | null) => set({ jadwalID: value }),
                resetMatch: () => set({ kategori: null, golongan: null, partai: null, kategoriID: null, jadwalID: null }),
            })
        },
        {
            name: 'matchData',
            getStorage: () => localStorage,
        } as CustomPersistOptions
    )
)