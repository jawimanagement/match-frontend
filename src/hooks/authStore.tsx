import { create } from "zustand";
import { persist, PersistOptions } from 'zustand/middleware'

interface AuthState {
    user: any | null;
    setUser: (user: any | null) => void;
    authToken: any | null;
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
            setUser: (userData: any | null) => set({ user: userData, authToken: userData.token }),
            deleteUser: () => set({ user: null, authToken: null }),
        });
    },
    {
        name: 'userData',
        getStorage: () => localStorage,
    } as CustomPersistOptions
));
