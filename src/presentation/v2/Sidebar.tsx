import type { ReactNode } from "react";
import {
  ApartmentOutlined,
  AuditOutlined,
  BarChartOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  ClusterOutlined,
  ColumnWidthOutlined,
  DashboardOutlined,
  FileDoneOutlined,
  FlagOutlined,
  KeyOutlined,
  NotificationOutlined,
  OrderedListOutlined,
  SafetyCertificateOutlined,
  SafetyOutlined,
  SettingOutlined,
  TagsOutlined,
  TeamOutlined,
  TrophyOutlined,
  UserOutlined,
  UsergroupAddOutlined,
  WechatOutlined,
} from "@ant-design/icons";
import { Link } from "react-router-dom";
import type { WorkspaceSection } from "@/application/v2/workspace";
import { views } from "./resources";
import { Flex } from "antd";

const icons: Record<WorkspaceSection, ReactNode> = {
  events: <CalendarOutlined />,
  draw: <ApartmentOutlined />,
  match_schedule: <ClockCircleOutlined />,
  match_schedule_calls: <NotificationOutlined />,
  weight_verification: <SafetyCertificateOutlined />,
  weight_verification_calls: <WechatOutlined />,
  scores: <BarChartOutlined />,
  final_score: <FileDoneOutlined />,
  winner: <TrophyOutlined />,
  athletes: <TeamOutlined />,
  participant_team: <UsergroupAddOutlined />,
  participant: <OrderedListOutlined />,
  contingent: <FlagOutlined />,
  category: <TagsOutlined />,
  age_group: <ClusterOutlined />,
  weight_class: <ColumnWidthOutlined />,
  weight: <DashboardOutlined />,
  users: <UserOutlined />,
  roles: <SafetyOutlined />,
  sessions: <KeyOutlined />,
  logs: <AuditOutlined />,
  log_service: <SettingOutlined />,
};

const sections: { title: string; keys: WorkspaceSection[] }[] = [
  {
    title: "Competition",
    keys: [
      "events",
      "draw",
      "match_schedule",
      "match_schedule_calls",
      "weight_verification",
      "weight_verification_calls",
      "scores",
      "final_score",
      "winner",
    ],
  },
  {
    title: "Registration",
    keys: ["athletes", "contingent", "participant_team", "participant"],
  },
  {
    title: "Reference data",
    keys: ["category", "age_group", "weight_class", "weight"],
  },
  { title: "Administration", keys: ["users", "roles", "sessions", "logs"] },
  { title: "Configuration", keys: ["log_service"] },
];

/** Placeholder app mark that can be replaced independently of navigation. */
export function Brand({ subtitle = "Webadmin" }: { subtitle?: string }) {
  return (
    <div className="v2-brand">
      <span className="v2-brand-mark" aria-hidden="true">
        <svg viewBox="0 0 36 36" width="25" height="25" fill="none">
          <path
            d="M7 10h7l4 8-4 8H7l4-8-4-8ZM22 10h7l-4 8 4 8h-7l-4-8 4-8Z"
            fill="currentColor"
          />
          <circle cx="18" cy="7" r="2" fill="#a5f3fc" />
        </svg>
      </span>
      <Flex dir="col" className="flex flex-col">
        <div className="font-semibold">{import.meta.env.VITE_SITE_NAME}</div>
        <div className="text-xs opacity-60">{subtitle}</div>
      </Flex>
    </div>
  );
}

/** Supply the same sections to the desktop sidebar, tablet rail, and mobile drawer. */
export default function Sidebar({
  selected,
  isAdmin,
  onSelect,
}: {
  selected: WorkspaceSection;
  isAdmin: boolean;
  onSelect: (key: WorkspaceSection) => void;
}) {
  const visibleSections = sections.map(section => ({
    ...section,
    keys: section.keys.filter(key => isAdmin || !["logs", "log_service"].includes(key)),
  })).filter(section => section.keys.length > 0);
  return (
    <div className="v2-nav">
      <div className="v2-sidebar-brand">
        <Brand />
      </div>
      <nav aria-label="Admin sections">
        {visibleSections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            {section.keys.map((key) => (
                <button
                  key={key}
                  type="button"
                  title={key === "log_service" ? "Log Service" : views[key].label}
                  aria-label={key === "log_service" ? "Log Service" : views[key].label}
                  aria-current={selected === key ? "page" : undefined}
                  onClick={() => onSelect(key)}
                >
                  {icons[key]}
                  <span className="v2-nav-label">{key === "log_service" ? "Log Service" : views[key].label}</span>
                </button>
              ))}
          </section>
        ))}
      </nav>
      <div className="v2-sidebar-footer">
        <Link to="/admin/login">Legacy admin</Link>
        <span>V2</span>
      </div>
    </div>
  );
}
