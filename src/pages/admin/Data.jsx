import Athlete from "@/component/admin/data/Athlete";
import Contingent from "@/component/admin/data/Contingent";
import AdminContainer from "@/component/extends/AdminContainer";
import { Card } from "antd";
import { useState } from "react";

export default function Data() {
    const [activeTab, setActiveTab] = useState("contingent");

    const handleTabChange = key => setActiveTab(key);

    const tabList = [
        { label: "Contingent", key: "contingent" },
        { label: "Athletes", key: "athletes" },
    ];

    const tabKeys = {
        "athlete": <Athlete />,
        "contingent": <Contingent />,
    };

    return (
        <AdminContainer>
            <Card
                tabList={tabList}
                activeTabKey={activeTab}
                onTabChange={handleTabChange}
            >
                {tabKeys[activeTab]}
            </Card>
        </AdminContainer>
    )
}