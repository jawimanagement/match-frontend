import { create } from "zustand";
import { persist, type PersistOptions } from 'zustand/middleware'

type NotificationContextProps = {
    description: string;
    type: "success" | "error" | "info" | "warning";
    duration?: number;
}

export type ToastProps = {
    type: "success" | "error" | "info" | "warning";
    message: string;
    timeout?: number;
    callback?: () => void;
}

export type AlertProps = {
    type: "success" | "error" | "info" | "warning";
    message: string;
    showDismissButton?: boolean;
    dismissButtonText?: string;
    confirmButtonText?: string;
    confirmButtonColor?: string;
    onDismiss?: () => void;
    onConfirm?: () => void;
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
    selectedMenu: string[];
    setSelectedMenu: (selectedMenu: string[]) => void;
    sideBarCollapse: boolean;
    setSidebarCollapse: (sidebarCollapse: boolean) => void;
    drawerOpen: boolean;
    setDrawerOpen: (drawerOpen: boolean) => void;
    menuMode: "vertical" | "inline";
    setMenuMode: (menuMode: "vertical" | "inline") => void;
    breadCrumbs: string[];
    setBreadCrumbs: (breadCrumbs: string[]) => void;
    resetApp: () => void;
    selectedTabKeys: { [key: number]: string } | null,
    setSelectedTabKeys: (value: { [key: number]: string } | null) => void;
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
                selectedMenu: [],
                setSelectedMenu: (selectedMenu: string[]) => set({ selectedMenu: selectedMenu }),
                sideBarCollapse: false,
                setSidebarCollapse: (sideBarCollapse: boolean) => set({ sideBarCollapse: sideBarCollapse }),
                drawerOpen: false,
                setDrawerOpen: (drawerOpen: boolean) => set({ drawerOpen: drawerOpen }),
                menuMode: "vertical",
                setMenuMode: (menuMode: "vertical" | "inline") => set({ menuMode: menuMode }),
                breadCrumbs: [],
                setBreadCrumbs: (breadCrumbs: string[]) => set({ breadCrumbs: breadCrumbs }),
                resetApp: () => set({ isLoading: false, selectedMenu: [], sideBarCollapse: false, drawerOpen: false, menuMode: "vertical", breadCrumbs: [], showAlert: null, showToast: null }),
                selectedTabKeys: null,
                setSelectedTabKeys: (value: { [key: number]: string } | null) => set({ selectedTabKeys: value }),
            });
        },
        {
            name: 'appData',
            getStorage: () => localStorage,
        } as CustomPersistOptions
    )
);