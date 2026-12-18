import { FrownOutlined } from "@ant-design/icons";
import { Button, Card, Layout } from "antd";
import CardHeader from "@/presentation/components/ui/cardHeader";

export default function ErrorPage() {
    return (
        <Layout hasSider={false} className="!w-screen">
            <Layout.Content className="!bg-white !w-screen !h-screen flex justify-center items-center !bg-[url(/v2/main.svg)] !bg-no-repeat !bg-size-[500px] !bg-left">
                <div className="p-4 flex justify-center">
                    <Card className="w-full !max-w-md hover:!shadow-xl">
                        <CardHeader />
                        <div className="flex flex-row justify-center !space-x-5 items-center">
                            <FrownOutlined style={{ fontSize: 30 }} />
                            <h3 className="text-2xl font-bold uppercase">Unexpected Error</h3>
                        </div>
                        <p className="text-justify my-5 mx-2">An unexpected error has occured. If this error still happened immediately, call the administrator anyway.</p>
                        <div className="flex flex-col items-center justify-center mt-8">
                            <Button type="primary" onClick={() => window.location.reload()} className="!font-bold" >Reload this Page</Button>
                        </div>
                    </Card>
                </div>
            </Layout.Content>
        </Layout>
    )
}