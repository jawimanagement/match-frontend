import CardHeader from "@/presentation/components/ui/cardHeader";
import { FrownOutlined } from "@ant-design/icons";
import { Button, Card, Layout } from "antd";
import { useNavigate } from "react-router-dom";

export default function NotFound() {
    const navigate = useNavigate();
    return (
        <Layout hasSider={false} className="!w-screen">
            <Layout.Content className="!bg-white !w-screen !h-screen flex justify-center items-center !bg-[url(/main.svg)] !bg-no-repeat !bg-size-[500px] !bg-left">
                <div className="p-4 flex justify-center">
                    <Card className="w-full !max-w-lg hover:!shadow-xl">
                        <CardHeader />
                        <div className="flex flex-row justify-center !space-x-5 items-center">
                            <FrownOutlined style={{ fontSize: 30 }} />
                            <h3 className="text-2xl font-bold uppercase">404 not found</h3>
                        </div>
                        <p className="text-justify my-5 mx-2">The page you browse are temporarely disabled, deleted or unavailable. If this error looks doesn't relevant to you, call the administrator anyway.</p>
                        <div className="flex flex-col items-center justify-center mt-8">
                            <Button type="primary" onClick={() => navigate('/')} className="!font-bold" >Back to Home</Button>
                        </div>
                    </Card>
                </div>
            </Layout.Content>
        </Layout>
    )
}