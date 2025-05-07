import { Navigate, Outlet } from "react-router-dom";
import { RoutesProps } from "./allRoutes";
import { Layout } from "antd";
import React from "react";
import Headers from "@/component/extends/header";
import { useApp } from "@/hooks/appStore";
import { useAuth } from "@/hooks/authStore";
import { FullscreenProvider } from "@/context/FullScreenContext";

const AuthMiddleware = (params: RoutesProps): React.JSX.Element => {
    const userLocalStorage = useAuth((state) => state.user);
    const initLocalStorage = useApp((state) => state.apiURL);

    document.title = params.title;

    if (!params.isGlobal) {

        if (initLocalStorage) {

            if (!userLocalStorage && params.isAuthProtected) {
                return <Navigate to={"/login"} replace />;
            }

            if (userLocalStorage && !params.isAuthProtected) {
                return <Navigate to={"/home"} replace />;
            }
        } else {
            return <Navigate to={"/init-app"} replace />;
        }
    }

    return (
        <FullscreenProvider>
            <Layout hasSider={false} className={`!bg-white !w-screen ${(userLocalStorage && params.useHeader === true) && '!h-screen'}`}>
                {(userLocalStorage && params.useHeader === true) && (
                    <Layout.Header className="!h-fit !border-b-2 !border-purple-400 !bg-gray-100 !px-0">
                        <Headers />
                    </Layout.Header>

                )}
                <Layout.Content className={`!bg-white !h-full !p-1 ${!userLocalStorage && "!bg-[url(/main.svg)] !bg-no-repeat !bg-size-[500px] !bg-left"}`}>
                    <params.component />
                    <Outlet />
                </Layout.Content>
            </Layout>
        </FullscreenProvider>
    )
}

export { AuthMiddleware };

