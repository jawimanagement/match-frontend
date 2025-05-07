import { create } from "zustand";
import { persist, PersistOptions } from 'zustand/middleware'

interface MatchesContextType {
    kategori: string | null;
    setKategori: (value: string | null) => void;
    golongan: string | null;
    setGolongan: (value: string | null) => void;
    partai: string | null;
    setPartai: (value: string | null) => void;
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
            })
        },
        {
            name: 'matchData',
            getStorage: () => localStorage,
        } as CustomPersistOptions
    )
)