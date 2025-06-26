import Athlete from "@/component/admin/data/Athlete";
import Contingent from "@/component/admin/data/Contingent";
import AdminContainer from "@/component/extends/AdminContainer";
import { useApp } from "@/hooks/appStore";
import { Card } from "antd";
import { useEffect } from "react";

export default function Data() {
    const selectedTabKeyIndex = 0;
    const { selectedTabKeys, setSelectedTabKeys } = useApp();
    /** @param {string} key */
    const handleTabChange = key => setSelectedTabKeys({ ...selectedTabKeys, [selectedTabKeyIndex]: key });

    const tabList = [
        { label: "Contingent", key: "contingent" },
        { label: "Athletes", key: "athletes" },
    ];

    const tabContents = {
        "athletes": <Athlete />,
        "contingent": <Contingent />,
    };

    useEffect(() => {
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