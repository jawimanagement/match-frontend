import LottingBattle from "@/component/admin/lottings/Battle";
import LottingPool from "@/component/admin/lottings/Pool";
import AdminContainer from "@/component/extends/AdminContainer";
import { Card } from "antd";
import { useState } from "react";

export default function Lotting() {
    const [activeTab, setActiveTab] = useState("battle");

    const handleTabChange = key => setActiveTab(key);

    const tabList = [
        { label: "Battle", key: "battle" },
        { label: "Pool", key: "pool" },
    ];

    const tabKeys = {
        "battle": <LottingBattle />,
        "pool": <LottingPool />,
    };

    return (
        <AdminContainer>
            <Card
                tabList={tabList}
                onTabChange={handleTabChange}
                activeTabKey={activeTab}
            >
                {tabKeys[activeTab]}
            </Card>
        </AdminContainer>
    )
}