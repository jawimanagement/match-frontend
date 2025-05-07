import CardHeader from "@/component/ui/cardHeader";
import { Button, Card, Spin } from "antd";
import { useNavigate } from "react-router-dom";

export default function Home() {
    const navigate = useNavigate();
    return (
        <div className="p-4 flex justify-center">
            <Card className="w-full !max-w-lg">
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