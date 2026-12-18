import { useEffect, useState, useSyncExternalStore } from "react";
import {
  Alert,
  App,
  Avatar,
  Button,
  Card,
  ConfigProvider,
  Drawer,
  Dropdown,
  Flex,
  Form,
  Input,
  Spin,
  Tag,
  theme,
} from "antd";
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
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
  V2ApiError,
} from "@/application/v2/contracts";
import { workspaceSections, type WorkspaceSection } from "@/application/v2/workspace";
import LogServiceSettings from "./LogServiceSettings";
import { useV2Api, useV2Write } from "./queries";
import { clearPrivateV2Queries, currentUserKey } from "./query-cache";
import { useScoringChanges } from "./useScoringChanges";
import { views } from "./resources";
import Records from "./Records";
import Draws from "./Draws";
import Sidebar, { Brand } from "./Sidebar";
import "./console.css";

const themeStorageKey = "scoring-admin-v2-theme";
const wideSidebarQuery = "(min-width: 1024px)";

function subscribeToSidebarBreakpoint(onChange: () => void) {
  const media = window.matchMedia(wideSidebarQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function defaultSidebarExpanded() {
  return window.matchMedia(wideSidebarQuery).matches;
}

/** Restore this workspace's theme, falling back to the system preference. */
function initialTheme(): "light" | "dark" {
  try {
    const saved = localStorage.getItem(themeStorageKey);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* Storage may be unavailable in a private context. */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

/** Sign in and discard form state when the authenticated workspace opens. */
function SignIn({ sessionError }: { sessionError?: Error | null }) {
  const api = useV2Api();
  const client = useQueryClient();
  const login = useV2Write(api.auth.login, (data) => {
    clearPrivateV2Queries(client);
    client.setQueryData(currentUserKey, data.user_info);
  });
  return (
    <Card title={"Sign in to continue"} className="v2-login-card">
      {(sessionError || login.error) && (
        <Alert
          className="mb-4"
          type="error"
          title={(login.error ?? sessionError)?.message}
        />
      )}
      <Form layout="vertical" onFinish={(values) => login.mutate(values)}>
        <Form.Item
          name="username"
          label="Username"
          rules={[{ required: true }]}
        >
          <Input autoComplete="username" />
        </Form.Item>
        <Form.Item
          name="password"
          label="Password"
          rules={[{ required: true }]}
        >
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Button
          type="primary"
          htmlType="submit"
          loading={login.isPending}
          block
        >
          Sign in
        </Button>
      </Form>
    </Card>
  );
}

/** Keep the canonical v2 session and records within the opt-in admin workspace. */
export default function V2Workspace() {
  const api = useV2Api();
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const section = searchParams.get("section");
  const resource = workspaceSections.find((key) => key === section) ?? "events";
  const [appearance, setAppearance] = useState(initialTheme);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarPreference, setSidebarPreference] = useState<boolean>();
  const wideSidebar = useSyncExternalStore(
    subscribeToSidebarBreakpoint,
    defaultSidebarExpanded,
  );
  const sidebarExpanded = sidebarPreference ?? wideSidebar;
  useEffect(() => {
    document.title = "Scoring Admin v2";
  }, []);
  const session = useQuery({
    queryKey: currentUserKey,
    queryFn: async ({ signal }) => {
      try {
        return await api.auth.me(signal);
      } catch (error) {
        if (error instanceof V2ApiError && error.status === 401) return null;
        throw error;
      }
    },
  });
  useScoringChanges(!!session.data);
  const health = useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => api.health(signal),
  });
  const logout = useV2Write(api.auth.logout, () => {
    clearPrivateV2Queries(client);
    client.setQueryData(currentUserKey, null);
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete("section");
        next.delete("id");
        next.delete("view");
        return next;
      },
      { replace: true },
    );
  });
  const user = session.data;
  const isAdmin = user?.roles_info.level === 1;
  const selected = resource === "logs" && !isAdmin ? "events" : resource;
  const dark = appearance === "dark";
  function toggleTheme() {
    const next = dark ? "light" : "dark";
    setAppearance(next);
    try {
      localStorage.setItem(themeStorageKey, next);
    } catch {
      /* Keep the in-memory choice. */
    }
  }
  function selectResource(key: WorkspaceSection) {
    if (key !== resource) {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        next.set("section", key);
        next.delete("id");
        next.delete("view");
        return next;
      });
    }
    setDrawerOpen(false);
  }
  const navigation = (
    <Sidebar selected={selected} isAdmin={isAdmin} onSelect={selectResource} />
  );

  return (
    <ConfigProvider
      theme={{
        algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: { colorPrimary: dark ? "#779ff7" : "#315fcb", borderRadius: 8 },
      }}
    >
      <App>
        <div className={`v2-console${dark ? " is-dark" : ""}`}>
          <div
            className={user ? "v2-shell" : undefined}
            data-sidebar-expanded={user ? sidebarExpanded : undefined}
          >
            {user && (
              <aside className="v2-sidebar" id="v2-sidebar">
                {navigation}
              </aside>
            )}
            <div className="v2-body">
              <header className="v2-topbar">
                <div className="flex min-w-0 items-center gap-2">
                  {user && (
                    <>
                      <Button
                        className="v2-sidebar-toggle"
                        type="text"
                        icon={
                          sidebarExpanded ? (
                            <MenuFoldOutlined />
                          ) : (
                            <MenuUnfoldOutlined />
                          )
                        }
                        aria-label={
                          sidebarExpanded
                            ? "Collapse sidebar"
                            : "Expand sidebar"
                        }
                        aria-controls="v2-sidebar"
                        aria-expanded={sidebarExpanded}
                        onClick={() => setSidebarPreference(!sidebarExpanded)}
                      />
                      <Button
                        className="v2-mobile-menu"
                        type="text"
                        icon={<MenuOutlined />}
                        aria-label="Open navigation"
                        aria-expanded={drawerOpen}
                        onClick={() => setDrawerOpen(true)}
                      />
                    </>
                  )}
                  {user ? (
                    <Tag
                      variant={"outlined"}
                      className="v2-api-health group"
                      color={
                        health.data?.ready
                          ? "green"
                          : health.isError
                            ? "red"
                            : "default"
                      }
                    >
                      {health.isPending ? (
                        <Spin />
                      ) : health.data?.ready ? (
                        <SmileFilled className="mr-2 !text-blue-500 group-hover:!text-blue-200 transition-colors duration-500" />
                      ) : (
                        <FrownFilled className="mr-2 animate-pulse transition-colors duration-500 !text-red-500" />
                      )}

                      {health.data?.ready
                        ? "Healthy"
                        : health.isError
                          ? "Unavailable"
                          : health.isPending
                            ? "Checking"
                            : "Starting"}
                    </Tag>
                  ) : (
                    <Flex dir="row" className="items-center gap-4">
                      <Brand />
                      <Tag
                        className="v2-api-health"
                        variant={"outlined"}
                        color={
                          health.data?.ready
                            ? "green"
                            : health.isError
                              ? "red"
                              : "default"
                        }
                      >
                        {health.isPending ? (
                          <Spin />
                        ) : health.data?.ready ? (
                          <SmileFilled className="mr-2 !text-blue-500" />
                        ) : (
                          <FrownFilled className="mr-2 animate-pulse transition-colors duration-500 !text-red-500" />
                        )}
                        {health.data?.ready
                          ? "Healthy"
                          : health.isError
                            ? "Unavailable"
                            : health.isPending
                              ? "Checking"
                              : "Starting"}
                      </Tag>
                    </Flex>
                  )}
                </div>
                <div className="v2-header-actions">
                  <Button
                    type="text"
                    icon={dark ? <SunOutlined /> : <MoonOutlined />}
                    aria-label={
                      dark ? "Switch to light mode" : "Switch to dark mode"
                    }
                    title={dark ? "Light mode" : "Dark mode"}
                    onClick={toggleTheme}
                  />
                  {user ? (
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
                            // className: "max-w-50",
                          },
                          {
                            type: "divider",
                          },
                          {
                            key: "legacy",
                            label: <Link to="/admin/login">Legacy admin</Link>,
                          },
                          {
                            key: "logout",
                            label: "Sign out",
                            icon: <LogoutOutlined />,
                            danger: true,
                            onClick: () => logout.mutate(),
                          },
                        ],
                        // className: "px-4",
                      }}
                    >
                      <Button
                        type="text"
                        aria-label="Account menu"
                        loading={logout.isPending}
                        icon={
                          <Avatar
                            size={28}
                            style={{ backgroundColor: "#315fcb" }}
                          >
                            {user.name.slice(0, 1).toUpperCase()}
                          </Avatar>
                        }
                      />
                    </Dropdown>
                  ) : (
                    <Link to="/admin/login">Legacy admin</Link>
                  )}
                </div>
              </header>
              {session.isPending ? (
                <main className="v2-content">
                  <Spin />
                </main>
              ) : !user ? (
                <main className="v2-signin">
                  <SignIn sessionError={session.error} />
                </main>
              ) : (
                <main className="v2-content">
                  <div className="v2-heading">
                    <span>{selected === "log_service" ? "Configuration" : "Competition workspace"}</span>
                    <h1>{selected === "log_service" ? "Log Service" : views[selected].label}</h1>
                    <p>
                      {selected === "log_service"
                        ? "Manage processing and database integrations."
                        : selected === "draw"
                        ? "Manage draw groups, placements, and knockout brackets."
                        : selected === "match_schedule"
                          ? "Review matches and assign their running order."
                          : "Browse and manage records for this section."}
                    </p>
                  </div>
                  {logout.error && (
                    <Alert
                      className="mb-4"
                      type="error"
                      title={logout.error.message}
                    />
                  )}
                  <section className="v2-panel">
                    {selected === "log_service" ? (
                      <LogServiceSettings isAdmin={!!isAdmin} />
                    ) : selected === "draw" ? (
                      <Draws />
                    ) : (
                      <Records
                        key={selected}
                        resource={selected}
                        isAdmin={isAdmin}
                      />
                    )}
                  </section>
                </main>
              )}
            </div>
          </div>
          {user && (
            <Drawer
              title="Navigation"
              placement="left"
              size={265}
              open={drawerOpen}
              rootClassName="v2-drawer-nav"
              onClose={() => setDrawerOpen(false)}
            >
              {navigation}
            </Drawer>
          )}
        </div>
      </App>
    </ConfigProvider>
  );
}
