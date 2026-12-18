import DewanSeni from "@/presentation/components/dewan/seni";
import DewanTanding from "@/presentation/components/dewan/tanding";
import { useMatch } from "@/presentation/stores/matchStore";
import { scoringComponent } from "@/domain/categorySelection";
import { Alert } from "antd";

export default function Dewan() {
    const { categoryCode } = useMatch();
    const component = scoringComponent(categoryCode);
    if (component === "seni") return <DewanSeni key="seni" />;
    if (component === "tanding") return <DewanTanding key="tanding" />;
    return <Alert type="info" title="Waiting for a supported category" />;
}
