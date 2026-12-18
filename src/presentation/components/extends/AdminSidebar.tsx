import { Layout } from "antd";
import React, { useState } from "react";
import AdminMenu from "@/presentation/components/extends/AdminMenu";
import MenuHeader from "@/presentation/components/extends/MenuHeader";
import { useApp } from "@/presentation/stores/appStore";

function AdminSidebar() {
    const { Sider } = Layout;
    const { sideBarCollapse, setMenuMode, setDrawerOpen } = useApp();
    const [collapsedWidth, setCollapsedWidth] = useState(80);

    return (
        <Sider
            collapsible
            collapsed={sideBarCollapse}
            trigger={null}
            className="!h-screen !relative !sticky !top-0 !bottom-0 !left-0 !overflow-y-auto !hidden md:!block !z-10"
            defaultCollapsed={sideBarCollapse}
            breakpoint="lg"
            collapsedWidth={collapsedWidth}
            onBreakpoint={(broken) => {
                setCollapsedWidth(broken ? 0 : 80);
                setMenuMode(broken ? "inline" : "vertical");
                setDrawerOpen(false);
            }}
            style={{
                insetInlineStart: 0,
                top: 0,
                bottom: 0,
                scrollbarWidth: 'thin',
                scrollbarGutter: 'stable',
            }}
        >
            <MenuHeader />
            <AdminMenu />
        </Sider>
    );
}


export default React.memo(AdminSidebar);
