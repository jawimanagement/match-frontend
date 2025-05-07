import { create } from "zustand";
import { persist, PersistOptions } from 'zustand/middleware'

type NotificationContextProps = {
    description: string;
    type: "success" | "error" | "info" | "warning";
    duration?: number;
}

export type ToastProps = {
    type: "success" | "error" | "info" | "warning";
    message: string;
    timeout?: number;
    callback?: () => any;
}

export type AlertProps = {
    type: "success" | "error" | "info" | "warning";
    message: string;
    showDismissButton?: boolean;
    dismissButtonText?: string;
    confirmButtonText?: string;
    confirmButtonColor?: string;
    onDismiss?: () => any;
    onConfirm?: () => any;
}

interface UseAppProps {
    isLoading: boolean;
    setIsLoading: (value: boolean) => void;
    showToast: ToastProps | null;
    setShowToast: (params: ToastProps | null) => void;
    notifier: NotificationContextProps | null;
    setNotifier: (params: NotificationContextProps | null) => void;
    showAlert: AlertProps | null;
    setShowAlert: (params: AlertProps | null) => void;
    apiURL: string | null;
    setApiURL: (params: string | null) => void;
}

type CustomPersistOptions = PersistOptions<UseAppProps> & {
    getStorage: () => Storage;
};

export const useApp = create(
    persist<UseAppProps>(
        (set) => {
            return ({
                isLoading: false,
                setIsLoading: (value: boolean) => set({ isLoading: value }),
                showToast: null,
                setShowToast: (params: ToastProps | null) => set({ showToast: params }),
                notifier: null,
                setNotifier: (params: NotificationContextProps | null) => set({ notifier: params }),
                showAlert: null,
                setShowAlert: (params: AlertProps | null) => set({ showAlert: params }),
                apiURL: null,
                setApiURL: (value: string | null) => set({ apiURL: value }),
            });
        },
        {
            name: 'appData',
            getStorage: () => localStorage,
        } as CustomPersistOptions
    )
);