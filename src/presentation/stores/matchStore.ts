import { resolveCategorySelection, type CategoryCode } from "@/domain/categorySelection";
import { create } from "zustand";
import { persist, type PersistOptions } from 'zustand/middleware'

interface MatchesContextType {
    categoryCode: CategoryCode | null;
    setMatchCategory: (source: unknown) => void;
    kategori: string | null;
    setKategori: (value: string | null) => void;
    golongan: string | null;
    setGolongan: (value: string | null) => void;
    partai: string | null;
    setPartai: (value: string | null) => void;
    categoryID: string | null;
    setCategoryID: (value: string | null) => void;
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
                categoryCode: null,
                setMatchCategory: (source: unknown) => set(state => resolveCategorySelection(source, state)),
                kategori: null,
                setKategori: (value: string | null) => set({ kategori: value }),
                golongan: null,
                setGolongan: (value: string | null) => set({ golongan: value }),
                partai: null,
                setPartai: (value: string | null) => set({ partai: value }),
                categoryID: null,
                setCategoryID: (value: string | null) => set(state => value === null ? { categoryID: null, categoryCode: null } : resolveCategorySelection({ categoryID: value }, state)),
                jadwalID: null,
                setJadwalID: (value: string | null) => set({ jadwalID: value }),
                resetMatch: () => set({ categoryCode: null, kategori: null, golongan: null, partai: null, categoryID: null, jadwalID: null }),
            })
        },
        {
            name: 'matchData',
            merge: (persistedState, currentState) => {
                const saved = (persistedState ?? {}) as Partial<MatchesContextType>;
                return { ...currentState, ...saved, ...resolveCategorySelection(saved) };
            },
            getStorage: () => localStorage,
        } as CustomPersistOptions
    )
)