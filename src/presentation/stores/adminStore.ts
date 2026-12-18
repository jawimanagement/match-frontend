import { create } from "zustand";

interface AdminStoreProps {
    isAdmin: boolean;
    setIsAdmin: (value: boolean) => void;
}

export const useAdmin = create<AdminStoreProps>(
    (set) => ({
        isAdmin: false,
        setIsAdmin: (value: boolean) => set({ isAdmin: value }),
    })
);