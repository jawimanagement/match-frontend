import { Outlet } from "react-router-dom";
import { Layout } from "antd";
import { FullscreenProvider } from "@/presentation/context/FullScreenContext";
import { WebSocketProvider } from "@/presentation/context/SocketContext";
import Headers from "@/presentation/components/extends/header";
import type { ScreenProps } from "./types";

export default function MatchScreen ({ params, userLocalStorage }: ScreenProps) {
  return (
    <FullscreenProvider>
      <Layout
        hasSider={false}
        className={`!bg-white !w-screen !overflow-x-hidden ${userLocalStorage && params.useHeader === true && "!h-screen"}`}
      >
        {userLocalStorage && params.useHeader === true && (
          <Layout.Header className="!h-fit !border-b-2 !border-purple-400 !bg-gray-100 !px-0">
            <Headers />
          </Layout.Header>
        )}
        <Layout.Content
          className={`!bg-white !h-full !p-1 ${!userLocalStorage && "!bg-[url(/v2/main.svg)] !bg-no-repeat !bg-size-[500px] !bg-left"}`}
        >
          {userLocalStorage ? (
            <>
              <WebSocketProvider>
                <params.component />
                <Outlet />
              </WebSocketProvider>
            </>
          ) : (
            <>
              <params.component />
              <Outlet />
            </>
          )}
        </Layout.Content>
      </Layout>
    </FullscreenProvider>
  );
  };

