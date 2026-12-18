import NilaiSeni from "@/presentation/components/nilai/seni";
import NilaiTanding from "@/presentation/components/nilai/tanding";
import { useMatch } from "@/presentation/stores/matchStore";
import { scoringComponent } from "@/domain/categorySelection";
import { Alert } from "antd";

export default function Nilai() {
    const { categoryCode } = useMatch();
    const component = scoringComponent(categoryCode);
    if (component === "seni") return <NilaiSeni key="seni" />;
    if (component === "tanding") return <NilaiTanding key="tanding" />;
    return <Alert type="info" title="Waiting for a supported category" />;
}
