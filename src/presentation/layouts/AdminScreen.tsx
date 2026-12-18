import { Link, Outlet, useNavigate } from "react-router-dom";
import { Avatar, Dropdown, Empty, Layout, Modal } from "antd";
import { BellFilled, MenuUnfoldOutlined, PoweroffOutlined, UserSwitchOutlined } from "@ant-design/icons";
import { useApp } from "@/presentation/stores/appStore";
import { useAuth } from "@/presentation/stores/authStore";
import AdminSidebar from "@/presentation/components/extends/AdminSidebar";
import authActions from "@/application/actions/admin/auth";
import type { ScreenProps } from "./types";

export default function AdminScreen ({ params, userLocalStorage }: ScreenProps) {
  const { Header, Content, Footer } = Layout;
  const setSidebarCollapse = useApp((state) => state.setSidebarCollapse);
  const setDrawerOpen = useApp((state) => state.setDrawerOpen);
  const sidebarCollapse = useApp((state) => state.sideBarCollapse);
  const drawerOpen = useApp((state) => state.drawerOpen);

  const handleSidebar = () => {
    setSidebarCollapse(sidebarCollapse === true ? false : true);
  };

  const handleDrawer = () => {
    setDrawerOpen(drawerOpen === true ? false : true);
  };

  const user = useAuth((s) => s.user);
  const setNotifier = useApp((s) => s.setNotifier);
  const deleteUser = useAuth((s) => s.deleteUser);
  const navigate = useNavigate();

  const logout = async () => {
    if (user?.id) {
      await authActions
        .logout(user?.id)
        .then((response) => {
          setNotifier({ type: "success", description: response.message });
          deleteUser();
          navigate("/admin/login");
        })
        .catch((error) =>
          setNotifier({ type: "error", description: error?.message }),
        );
    } else {
      setNotifier({ type: "error", description: "User not found" });
    }
  };

  const handleLogout = () => {
    Modal.confirm({
      title: "Are you sure?",
      content: "You're about to leaving our sites",
      centered: true,
      onOk: () => logout(),
    });
  };

  const asize = 35;

  const userMenu = {
    items: [
      // {
      //     key: 'profile',
      //     label: <div className="flex flex-row justify-between font-semibold !space-x-3" onClick={handleClickProfile}><UserOutlined /><span>{" "} Profile</span></div>,
      // },
      {
        key: "logout",
        label: (
          <div
            className="flex flex-row justify-between font-semibold text-red-500 !space-x-3"
            onClick={handleLogout}
          >
            <PoweroffOutlined />
            <span> Logout</span>
          </div>
        ),
      },
    ],
  };

  return (
    <Layout hasSider={true} className={`!w-screen`}>
      {userLocalStorage && params.useHeader === true && <AdminSidebar />}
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
                  size={{
                    xs: asize,
                    sm: asize,
                    md: asize,
                    lg: asize,
                    xl: asize,
                    xxl: asize,
                  }}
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
                  size={{
                    xs: asize,
                    sm: asize,
                    md: asize,
                    lg: asize,
                    xl: asize,
                    xxl: asize,
                  }}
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
                &copy; 2025 {import.meta.env.VITE_SITE_NAME}
              </p>
            </div>
            <div className="md:justify-items-end justify-items-center ml-0 md:mr-3 col-span-2 md:col-span-1 md:mt-6">
              <div className="flex space-x-2 text-xs justify-center">
                <Link
                  to="/syarat-ketentuan"
                  className="hover:underline text-blue-400"
                  target="_blank"
                >
                  Syarat & Ketentuan
                </Link>
                <span>|</span>
                <Link
                  to="/kebijakan-privasi"
                  className="hover:underline text-blue-400"
                  target="_blank"
                >
                  Kebijakan Privasi
                </Link>
              </div>
            </div>
          </div>
        </Footer>
      </Layout>
    </Layout>
  );
  };


