import { useEffect, useState, useSyncExternalStore } from "react";
import { App, ConfigProvider, Drawer, Spin, theme } from "antd";
import { useSearchParams } from "react-router-dom";
import {
  workspaceSections,
  type WorkspaceSection,
} from "@/application/v2/workspace";
import Sidebar from "./Sidebar";
import SignIn from "./SignIn";
import WorkspaceHeader from "./WorkspaceHeader";
import Section from "./WorkspaceSection";
import { useWorkspaceSession } from "./useWorkspaceSession";
import "./console.css";

const themeStorageKey = "scoring-admin-v2-theme";
const wideSidebarQuery = "(min-width: 1024px)";

function subscribeToSidebarBreakpoint(onChange: () => void) {
  const media = window.matchMedia(wideSidebarQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function matchesWideSidebar() {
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

function sectionParams(current: URLSearchParams, section?: WorkspaceSection) {
  const next = new URLSearchParams(current);
  next.delete("id");
  next.delete("view");
  if (section) next.set("section", section);
  else next.delete("section");
  return next;
}

export default function V2Workspace() {
  const [params, setParams] = useSearchParams();
  const { session, logout } = useWorkspaceSession(() => {
    setParams((current) => sectionParams(current), { replace: true });
  });

  const [appearance, setAppearance] = useState(initialTheme);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarPreference, setSidebarPreference] = useState<boolean>();
  const wideSidebar = useSyncExternalStore(
    subscribeToSidebarBreakpoint,
    matchesWideSidebar,
  );
  const sidebarExpanded = sidebarPreference ?? wideSidebar;

  useEffect(() => {
    document.title = "Scoring Admin v2";
  }, []);

  const user = session.data;
  const isAdmin = user?.roles_info.level === 1;
  const requested = params.get("section");
  const resource =
    workspaceSections.find((section) => section === requested) ?? "events";
  const selected = resource === "logs" && !isAdmin ? "events" : resource;
  const dark = appearance === "dark";

  function toggleTheme() {
    const next = dark ? "light" : "dark";
    setAppearance(next);
    try {
      localStorage.setItem(themeStorageKey, next);
    } catch {
      /* Keep the in-memory choice when storage is unavailable. */
    }
  }

  function selectSection(section: WorkspaceSection) {
    if (section !== resource) {
      setParams((current) => sectionParams(current, section));
    }
    setDrawerOpen(false);
  }

  const navigation = (
    <Sidebar selected={selected} isAdmin={isAdmin} onSelect={selectSection} />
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
              <WorkspaceHeader
                user={user}
                sidebarExpanded={sidebarExpanded}
                drawerOpen={drawerOpen}
                dark={dark}
                signingOut={logout.isPending}
                onToggleSidebar={() => setSidebarPreference(!sidebarExpanded)}
                onOpenNavigation={() => setDrawerOpen(true)}
                onToggleTheme={toggleTheme}
                onSignOut={() => logout.mutate()}
              />
              {session.isPending ? (
                <main className="v2-content">
                  <Spin />
                </main>
              ) : !user ? (
                <main className="v2-signin">
                  <SignIn sessionError={session.error} />
                </main>
              ) : (
                <Section
                  section={selected}
                  isAdmin={isAdmin}
                  signOutError={logout.error}
                />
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
