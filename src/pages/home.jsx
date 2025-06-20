import { getActiveSchedule } from "@/api/action/global";
import CardHeader from "@/component/ui/cardHeader";
import { useApp } from "@/hooks/appStore";
import { useAuth } from "@/hooks/authStore";
import { useMatch } from "@/hooks/matchStore";
import { Button, Card, Spin } from "antd";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function Home() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { setNotifier } = useApp();
    const { setKategori, setPartai, setGolongan, setKategoriID, setJadwalID } = useMatch(); //

    const getLatestSchedule = async () => {
        await getActiveSchedule({ eventID: user?.event_id, arena: user?.arena })
            .then((response) => {
                if (response.data !== null) {
                    setKategori(response.data.kategori);
                    setGolongan(response.data.golongan);
                    setPartai(response.data.partai);
                    setKategoriID(response.data.kategori_id);
                    setJadwalID(response.data.id);

                    const role = parseInt(user?.role_id);
                    let path = "dewan";
                    if (role === 5) {
                        path = "nilai";
                    }

                    navigate(`/${path}`);
                }
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }));
    }

    useEffect(() => {
        getLatestSchedule();
    }, []); //

    return (
        <div className="p-4 flex justify-center">
            <Card className="w-full !max-w-lg hover:!shadow-xl">
                <CardHeader />
                <div className="flex flex-row justify-center !space-x-5 items-center mb-4">
                    <Spin tip="loading" size="large" />
                    <h3 className="text-2xl font-bold">Waiting for active schedule</h3>
                </div>
                <div className="flex items-center justify-center mt-8">
                    <Button type="primary" onClick={() => navigate('/init-app')} className="!font-bold" >Back to App Init</Button>
                </div>
            </Card>
        </div>
    )
}