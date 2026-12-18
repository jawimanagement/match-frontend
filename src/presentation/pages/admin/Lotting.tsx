// import LottingBattle from "@/component/admin/lottings/Battle";
// import BracketViewer from "@/component/admin/lottings/BracketViewer";
// import LottingPool from "@/presentation/components/admin/lottings/Pool";
import AdminContainer from "@/presentation/components/extends/AdminContainer";
import { useApp } from "@/presentation/stores/appStore";
import { Card } from "antd";
import { useEffect } from "react";

export default function Lotting() {
  const selectedTabKeyIndex = 1;
  const { selectedTabKeys, setSelectedTabKeys } = useApp();
  /** @param {string} key */
  const handleTabChange = (key) =>
    setSelectedTabKeys({ ...selectedTabKeys, [selectedTabKeyIndex]: key });

  const tabList = [
    { label: "Battle", key: "battle" },
    { label: "Pool", key: "pool" },
    // { label: "Bracket", key: "bracket" },
  ];

  const tabContents = {
    battle: <div />,
    pool: <div />,
    // "bracket": <BracketViewer />,
  };

  useEffect(() => {
    if (!selectedTabKeys || !selectedTabKeys?.[selectedTabKeyIndex]) {
      setSelectedTabKeys({
        ...selectedTabKeys,
        [selectedTabKeyIndex]: tabList[0].key,
      }); //
    }
  }, []);

  return (
    <AdminContainer>
      <Card
        tabList={tabList}
        tabProps={{ type: "card", style: { fontWeight: "bold" } }}
        onTabChange={handleTabChange}
        activeTabKey={selectedTabKeys?.[selectedTabKeyIndex] ?? tabList[0].key}
      >
        {tabContents[selectedTabKeys?.[selectedTabKeyIndex]] ?? tabList[0].key}
      </Card>
    </AdminContainer>
  );
}
