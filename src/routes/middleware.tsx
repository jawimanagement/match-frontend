import { Link, Navigate, Outlet, useNavigate } from "react-router-dom";
import { RoutesProps } from "./allRoutes";
import { Avatar, Badge, Button, Dropdown, Empty, Layout, Modal } from "antd";
import React from "react";
import Headers from "@/component/extends/header";
import { useApp } from "@/hooks/appStore";
import { useAuth } from "@/hooks/authStore";
import { FullscreenProvider } from "@/context/FullScreenContext";
import { BellFilled, MenuUnfoldOutlined, PoweroffOutlined, UserSwitchOutlined } from "@ant-design/icons";
import AdminSidebar from "@/component/extends/AdminSidebar";
import { WebSocketProvider } from "@/context/SocketContext";
import authActions from "@/api/action/admin/auth";

const AuthMiddleware = (params: RoutesProps): React.JSX.Element => {
    const userLocalStorage = useAuth((state) => state.user);
    const initLocalStorage = useApp((state) => state.apiURL);

    const { Header, Content, Footer } = Layout;

    document.title = params.title;

    if (!params.isGlobal) {

        if (initLocalStorage) {

            if (params.isAdmin === false) {
                if (!userLocalStorage && params.isAuthProtected) {
                    return <Navigate to={"/login"} replace />;
                }

                if (userLocalStorage && !params.isAuthProtected) {
                    return <Navigate to={"/home"} replace />;
                }
            }

            if (params.isAdmin === true) {

                if (!userLocalStorage && params.isAuthProtected) {
                    return <Navigate to={"/admin/login"} replace />;
                }

                if (userLocalStorage && !params.isAuthProtected) {
                    return <Navigate to={"/admin/dashboard"} replace />;
                }
            }
        } else {
            return <Navigate to={"/init-app"} replace />;
        }
    }

    const MatchScreen = () => {
        return (
            <FullscreenProvider>
                <Layout
                    hasSider={false}
                    className={`!bg-white !w-screen !overflow-x-hidden ${(userLocalStorage && params.useHeader === true) && '!h-screen'}`}
                >
                    {(userLocalStorage && params.useHeader === true) && (
                        <Layout.Header className="!h-fit !border-b-2 !border-purple-400 !bg-gray-100 !px-0">
                            <Headers />
                        </Layout.Header>
                    )}
                    <Layout.Content className={`!bg-white !h-full !p-1 ${!userLocalStorage && "!bg-[url(/v2/main.svg)] !bg-no-repeat !bg-size-[500px] !bg-left"}`}>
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
        )
    }

    const AdminScreen = () => {
        const setSidebarCollapse = useApp((state) => state.setSidebarCollapse);
        const setDrawerOpen = useApp((state) => state.setDrawerOpen);
        const sidebarCollapse = useApp((state) => state.sideBarCollapse);
        const drawerOpen = useApp((state) => state.drawerOpen);

        const handleSidebar = () => {
            setSidebarCollapse(sidebarCollapse === true ? false : true);
        }

        const handleDrawer = () => {
            setDrawerOpen(drawerOpen === true ? false : true)
        }

        const user = useAuth(s => s.user);
        const setNotifier = useApp(s => s.setNotifier);
        const deleteUser = useAuth(s => s.deleteUser);
        const navigate = useNavigate();

        const logout = async () => {
            if (user?.id) {
                await authActions.logout(user?.id)
                    .then((response) => {
                        setNotifier({ type: "success", description: response.message });
                        deleteUser();
                        navigate("/admin/login");
                    })
                    .catch((error) => setNotifier({ type: "error", description: error?.message }));
            } else {
                setNotifier({ type: "error", "description": "User not found" });
            }
        }

        const handleLogout = () => {
            Modal.confirm({
                title: "Are you sure?",
                content: "You're about to leaving our sites",
                centered: true,
                onOk: () => logout(),
            });
        }

        const asize = 35;

        const userMenu = {
            items: [
                // {
                //     key: 'profile',
                //     label: <div className="flex flex-row justify-between font-semibold !space-x-3" onClick={handleClickProfile}><UserOutlined /><span>{" "} Profile</span></div>,
                // },
                {
                    key: 'logout',
                    label: <div className="flex flex-row justify-between font-semibold text-red-500 !space-x-3" onClick={handleLogout}><PoweroffOutlined /><span>{" "} Logout</span></div>,
                },
            ],
        };

        return (
            <Layout
                hasSider={true}
                className={`!w-screen`}
            >
                {(userLocalStorage && params.useHeader === true) && <AdminSidebar />}
                <Layout className="!sticky !right-0 !top-0 !px-0">
                    <Header className="!px-2 !bg-white !border-b !border-gray-200 sticky top-0 z-5">
                        <div className="!flex !flex-row !justify-between !items-center my-3 mx-2">
                            <MenuUnfoldOutlined
                                className="!bg-white !hidden md:!block transition-transform duration-300 hover:rotate-90 !text-2xl"
                                onClick={handleSidebar}
                            />
                            <MenuUnfoldOutlined
                                className="!block md:!hidden transition-transform duration-300 !text-xl"
                                size={32}
                                onClick={handleDrawer}
                            />
                            <div className="flex flex-row justify-center items-center !space-x-2">
                                <Dropdown
                                    overlayClassName="!pt-4"
                                    trigger={["click"]}
                                    placement="bottomRight"
                                    className="!cursor-pointer"
                                    popupRender={() => (
                                        <div className="bg-white shadow-md border border-gray-200 p-2 rounded-md w-72">
                                            <Empty />
                                        </div>
                                    )}
                                >
                                    <Avatar
                                        size={{ xs: asize, sm: asize, md: asize, lg: asize, xl: asize, xxl: asize }}
                                        shape="circle"
                                    >
                                        <BellFilled className="!text-lg !cursor-pointer" />
                                    </Avatar>
                                </Dropdown>
                                {/* <span className="!absolute !top-0 !right-0">
                                        <Badge status="error" />
                                    </span> */}
                                {/* <div className="relative">
                                </div> */}

                                <Dropdown
                                    overlayClassName="!pt-4"
                                    trigger={["click"]}
                                    placement="bottomRight"
                                    menu={userMenu}
                                    className="!cursor-pointer"
                                >
                                    <Avatar
                                        size={{ xs: asize, sm: asize, md: asize, lg: asize, xl: asize, xxl: asize }}
                                        shape="circle"
                                    >
                                        <UserSwitchOutlined className="!text-lg !cursor-pointer" />
                                    </Avatar>
                                </Dropdown>
                            </div>
                        </div>
                    </Header>
                    <Content className={`!h-full !w-full`}>
                        <params.component />
                        <Outlet />
                    </Content>
                    <Footer className="!p-0">
                        <div className="w-full pb-4 grid grid-cols-2 gap-2 bg-white">
                            <div className="md:justify-items-start justify-items-center ml-0 md:ml-3 col-span-2 md:col-span-1 px-1">
                                <p className="text-center text-xs text-gray-500 mt-6">
                                    {/* @ts-ignore */}
                                    &copy; 2025 {import.meta.env.VITE_SITE_NAME}
                                </p>
                            </div>
                            <div className="md:justify-items-end justify-items-center ml-0 md:mr-3 col-span-2 md:col-span-1 md:mt-6">
                                <div className="flex space-x-2 text-xs justify-center">
                                    <Link to="/syarat-ketentuan" className="hover:underline text-blue-400" target="_blank">
                                        Syarat & Ketentuan
                                    </Link>
                                    <span>|</span>
                                    <Link to="/kebijakan-privasi" className="hover:underline text-blue-400" target="_blank">
                                        Kebijakan Privasi
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </Footer>
                </Layout>
            </Layout>
        )
    }

    return (
        <>
            {(params.isAdmin && params.isAuthProtected) ? <AdminScreen /> : <MatchScreen />}
        </>
    )
}

export { AuthMiddleware };

