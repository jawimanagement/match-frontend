import Athlete from "@/presentation/components/admin/data/Athlete";
import Category from "@/presentation/components/admin/data/Category";
import Contingent from "@/presentation/components/admin/data/Contingent";
import AdminContainer from "@/presentation/components/extends/AdminContainer";
import { useApp } from "@/presentation/stores/appStore";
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
        { label: "Category", key: "category" },
    ];

    const tabContents = {
        "athletes": <Athlete />,
        "contingent": <Contingent />,
        "category": <Category />,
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