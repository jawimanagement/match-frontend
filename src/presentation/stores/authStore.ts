import type { AuthenticatedUser } from "@/domain/auth";
import { create } from "zustand";
import { persist, type PersistOptions } from 'zustand/middleware'

interface AuthState {
    user: AuthenticatedUser | null;
    setUser: (user: AuthenticatedUser | null) => void;
    authToken: string | null;
    deleteUser: () => void;
}

type CustomPersistOptions = PersistOptions<AuthState> & {
    getStorage: () => Storage;
};

export const useAuth = create(persist<AuthState>(
    (set) => {
        return ({
            user: null,
            authToken: null,
            setUser: (userData: AuthenticatedUser | null) => set({ user: userData, authToken: userData?.token ?? null }),
            deleteUser: () => set({ user: null, authToken: null }),
        });
    },
    {
        name: 'userData',
        getStorage: () => localStorage,
    } as CustomPersistOptions
));
