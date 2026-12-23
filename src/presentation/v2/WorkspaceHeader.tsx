import {
  FrownFilled,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  MoonOutlined,
  SmileFilled,
  SunOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Avatar, Button, Dropdown, Flex, Spin, Tag } from "antd";
import { Link } from "react-router-dom";
import type { UserInfo } from "@/application/v2/contracts";
import { useV2Api } from "./queries";
import { Brand } from "./Sidebar";

function ApiHealth({ signedIn }: { signedIn: boolean }) {
  const api = useV2Api();
  const health = useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => api.health(signal),
  });

  let label = "Starting";
  let color = "default";
  if (health.data?.ready) {
    label = "Healthy";
    color = "green";
  } else if (health.isError) {
    label = "Unavailable";
    color = "red";
  } else if (health.isPending) {
    label = "Checking";
  }

  return (
    <Tag
      variant="outlined"
      className={signedIn ? "v2-api-health group" : "v2-api-health"}
      color={color}
    >
      {health.isPending ? (
        <Spin />
      ) : health.data?.ready ? (
        <SmileFilled
          className={
            signedIn
              ? "mr-2 !text-blue-500 group-hover:!text-blue-200 transition-colors duration-500"
              : "mr-2 !text-blue-500"
          }
        />
      ) : (
        <FrownFilled className="mr-2 animate-pulse transition-colors duration-500 !text-red-500" />
      )}
      {label}
    </Tag>
  );
}

function AccountMenu({
  user,
  pending,
  onSignOut,
}: {
  user: UserInfo;
  pending: boolean;
  onSignOut: () => void;
}) {
  return (
    <Dropdown
      trigger={["click"]}
      menu={{
        items: [
          {
            key: "identity.name",
            label: (
              <div className="flex flex-col font-normal max-w-40">
                <div className="truncate">{user.name}</div>
                <div className="text-xs opacity-80 font-semibold truncate">
                  {user.roles_info.name}
                </div>
              </div>
            ),
            disabled: true,
          },
          { type: "divider" },
          { key: "legacy", label: <Link to="/admin/login">Legacy admin</Link> },
          {
            key: "logout",
            label: "Sign out",
            icon: <LogoutOutlined />,
            danger: true,
            onClick: onSignOut,
          },
        ],
      }}
    >
      <Button
        type="text"
        aria-label="Account menu"
        loading={pending}
        icon={
          <Avatar size={28} style={{ backgroundColor: "#315fcb" }}>
            {user.name.slice(0, 1).toUpperCase()}
          </Avatar>
        }
      />
    </Dropdown>
  );
}

interface WorkspaceHeaderProps {
  user: UserInfo | null | undefined;
  sidebarExpanded: boolean;
  drawerOpen: boolean;
  dark: boolean;
  signingOut: boolean;
  onToggleSidebar: () => void;
  onOpenNavigation: () => void;
  onToggleTheme: () => void;
  onSignOut: () => void;
}

export default function WorkspaceHeader({
  user,
  sidebarExpanded,
  drawerOpen,
  dark,
  signingOut,
  onToggleSidebar,
  onOpenNavigation,
  onToggleTheme,
  onSignOut,
}: WorkspaceHeaderProps) {
  return (
    <header className="v2-topbar">
      <div className="flex min-w-0 items-center gap-2">
        {user ? (
          <>
            <Button
              className="v2-sidebar-toggle"
              type="text"
              icon={
                sidebarExpanded ? <MenuFoldOutlined /> : <MenuUnfoldOutlined />
              }
              aria-label={
                sidebarExpanded ? "Collapse sidebar" : "Expand sidebar"
              }
              aria-controls="v2-sidebar"
              aria-expanded={sidebarExpanded}
              onClick={onToggleSidebar}
            />
            <Button
              className="v2-mobile-menu"
              type="text"
              icon={<MenuOutlined />}
              aria-label="Open navigation"
              aria-expanded={drawerOpen}
              onClick={onOpenNavigation}
            />
            <ApiHealth signedIn />
          </>
        ) : (
          <Flex dir="row" className="items-center gap-4">
            <Brand />
            <ApiHealth signedIn={false} />
          </Flex>
        )}
      </div>
      <div className="v2-header-actions">
        <Button
          type="text"
          icon={dark ? <SunOutlined /> : <MoonOutlined />}
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          title={dark ? "Light mode" : "Dark mode"}
          onClick={onToggleTheme}
        />
        {user ? (
          <AccountMenu user={user} pending={signingOut} onSignOut={onSignOut} />
        ) : (
          <Link to="/admin/login">Legacy admin</Link>
        )}
      </div>
    </header>
  );
}
