import { useApp } from "@/presentation/stores/appStore";
import { notification } from "antd";
import { useEffect } from "react";
import { Outlet } from "react-router-dom";

export const Notification = () => {
    const notifier = useApp((state) => state.notifier);
    const setNotifier = useApp((state) => state.setNotifier);
    const [api, contextHolder] = notification.useNotification();

    useEffect(() => {
        if (notifier) {
            api.open({
                message: String(notifier.type).toUpperCase(),
                description: notifier.description,
                type: notifier.type,
                placement: "bottomRight",
            });

            setTimeout(() => {
                api.destroy();
                setNotifier(null);
            }, notifier.duration || 3000);
        }
    }, [notifier]);

    return (
        <>
            {contextHolder}
            <Outlet />
        </>
    )
}