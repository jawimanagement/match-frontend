import React from "react";
import BattleSchedule from "@/presentation/components/admin/schedule/Battle";
import PoolSchedule from "@/presentation/components/admin/schedule/Pool";
import { useApp } from "@/presentation/stores/appStore";
import AdminContainer from "@/presentation/components/extends/AdminContainer";
import { Card } from "antd";
import AllSchedule from "@/presentation/components/admin/schedule/All";

export default function Schedules() {
    const selectedTabKeyIndex = 3;
    const { selectedTabKeys, setSelectedTabKeys } = useApp();
    /** @param {string} key */
    const handleTabChange = key => setSelectedTabKeys({ ...selectedTabKeys, [selectedTabKeyIndex]: key });

    const tabList = [
        { label: "Battle", key: "battleSchedule" },
        { label: "Pool", key: "poolSchedule" },
        { label: "All", key: "allSchedule" },
    ];

    const tabContents = {
        "battleSchedule": <BattleSchedule />,
        "poolSchedule": <PoolSchedule />,
        "allSchedule": <AllSchedule />,
    };

    React.useEffect(() => {
        if (!selectedTabKeys || !selectedTabKeys?.[selectedTabKeyIndex]) {
            setSelectedTabKeys({ ...selectedTabKeys, [selectedTabKeyIndex]: tabList[0].key }); //
        }
    }, []);

    return (
        <AdminContainer>
            <Card
                tabProps={{ type: "card", style: { fontWeight: "bold" } }}
                tabList={tabList}
                activeTabKey={selectedTabKeys?.[selectedTabKeyIndex] ?? tabList[0].key}
                onTabChange={handleTabChange}
            >
                {tabContents[selectedTabKeys?.[selectedTabKeyIndex]] ?? tabList[0].key}
            </Card>
        </AdminContainer>
    )
}