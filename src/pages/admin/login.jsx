import { Button, Card, Form, Input } from "antd";
import { useState } from "react";
import { LeftOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { dummyUserData } from "@/utils/globals";
import { useAuth } from "@/hooks/authStore";
import { useApp } from "@/hooks/appStore";
import CardHeader from "@/component/ui/cardHeader";
import { useAdmin } from "@/hooks/adminStore";

function AdminLogin() {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    // const setNotifier = useApp((state) => state.setNotifier);
    const setUser = useAuth((state) => state.setUser);
    const setIsAdmin = useAdmin((state) => state.setIsAdmin);
    // const setSelectedMenu = useApp((state) => state.setSelectedMenu);
    // const setBreadCrumbs = useApp((state) => state.setBreadCrumbs);

    const { setSelectedMenu, setBreadCrumbs, setNotifier } = useApp();

    const submitForm = async (/** @type {any} */ values) => {
        // Handle form submission
        setLoading(true);
        // await loginAction(values)
        //     .then(() => setNotifier({ type: "success", description: "Login success" }))
        //     .catch((error) => setNotifier({ type: "error", description: error?.message }))
        //     .finally(() => setLoading(false));
        setTimeout(async () => {
            try {
                setUser(dummyUserData);
                setIsAdmin(true);
                navigate('/admin/dashboard');
                setSelectedMenu(["Dashboard"]);
                setBreadCrumbs(["Dashboard"]);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false)
            }
        }, 3000);

    }

    return (
        <div className="p-4 flex justify-center">
            <Card className="w-full !max-w-lg">
                <CardHeader />
                <Form
                    name="adminLoginForm"
                    autoComplete="off"
                    onFinish={submitForm}
                    form={form}
                >

                    <Form.Item
                        name={"username"}
                        label="Username"
                        rules={[{ required: true, message: "Please input your username" }]}
                    >
                        <Input placeholder="Username or email" />
                    </Form.Item>

                    <Form.Item
                        name={"password"}
                        label="Password"
                        rules={[{ required: true, message: "Please input your password" }]}
                    >
                        <Input.Password placeholder="Password" />
                    </Form.Item>

                    <Form.Item>
                        <Button loading={loading} type="primary" htmlType="submit" className="w-full !font-bold">Login</Button>
                    </Form.Item>

                </Form>

                <span onClick={() => navigate('/init-app')} className="uppercase !font-bold !text-blue-500 !cursor-pointer" >
                    <LeftOutlined /> Back to Init App
                </span>
            </Card>
        </div>
    )
}

export default AdminLogin;