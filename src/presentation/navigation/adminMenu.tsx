import { BarChartOutlined, ControlOutlined, DatabaseOutlined, PieChartOutlined, ScheduleOutlined, TrophyOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";

export type AdminMenuProps = {
    path: string;
    title: string;
    children?: AdminMenuProps[] | [],
    icon: ReactNode;
    disabled: boolean;
}

export const adminMenu: AdminMenuProps[] = [
    { path: "dashboard", title: "Dashboard", icon: <PieChartOutlined /> },
    { path: "data", title: "Data", icon: <DatabaseOutlined /> },
    { path: "lotting", title: "Lotting", icon: <ControlOutlined />, disabled: false },
    { path: "schedule", title: "Schedules", icon: <ScheduleOutlined />, disabled: false },
    { path: "mvp", title: "MVP", icon: <BarChartOutlined />, disabled: false },
    { path: "winner", title: "Winner", icon: <TrophyOutlined />, disabled: false },
    { path: "v2", title: "Admin v2", icon: <DatabaseOutlined /> },
].map(item => ({
    ...item,
    disabled: item.disabled ?? false,
}));

export const getPathByTitle = (title: string) => {
    const s = adminMenu.filter(item => item.title === title);

    if (s.length > 0) {
        return s[0].path;
    }
}

