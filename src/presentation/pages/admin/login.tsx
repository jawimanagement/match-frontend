import { Button, Card, Checkbox, Form, Input, Switch, Typography } from "antd";
import { useState } from "react";
import { LeftOutlined, UserOutlined } from "@ant-design/icons";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/presentation/stores/authStore";
import { useApp } from "@/presentation/stores/appStore";
import CardHeader from "@/presentation/components/ui/cardHeader";
import { useAdmin } from "@/presentation/stores/adminStore";
import authActions from "@/application/actions/admin/auth";

function AdminLogin() {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const setUser = useAuth((state) => state.setUser);
    const setIsAdmin = useAdmin((state) => state.setIsAdmin);

    const { setSelectedMenu, setBreadCrumbs, setNotifier } = useApp();

    const submitForm = async (/** @type {any} */ values) => {
        // Handle form submission
        setLoading(true);
        /** @type {{username : string, password : string, remember : "on" | undefined}} */
        const { username, password, remember } = values;
        const isRemember = typeof remember !== "undefined" && remember === "on";
        console.log({ values })
        await authActions.login({ username, password, remember: isRemember })
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                const userData = { ...response.data.user, token: response.data.token };
                setUser(userData);
                setIsAdmin(true);
                navigate('/admin/dashboard');
                setSelectedMenu(["Dashboard"]);
                setBreadCrumbs(["Dashboard"]);
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading(false));
    }

    return (
        <div className="p-4 flex justify-center">
            <Card className="w-full !max-w-md hover:!shadow-xl">
                <CardHeader />
                <Form
                    name="adminLoginForm"
                    autoComplete="off"
                    onFinish={submitForm}
                    form={form}
                    labelCol={{ span: 24 }}
                    className="!space-y-4"
                >

                    <Form.Item
                        name={"username"}
                        // label="Username"
                        rules={[{ required: true, message: "Please input your username" }]}

                    >
                        <Input variant="underlined" placeholder="Username or email" suffix={<UserOutlined className="!text-gray-500 hover:!text-gray-700" />} />
                    </Form.Item>

                    <Form.Item
                        name={"password"}
                        // label="Password"
                        rules={[{ required: true, message: "Please input your password" }]}
                    // className="py-0"
                    >
                        <Input.Password variant="underlined" placeholder="Password" />
                    </Form.Item>

                    <Form.Item
                        name={"remember"}
                    // rules={[{ type: "boolean" }]}
                    >
                        <div className="flex flex-row !space-x-3">
                            <Checkbox onChange={e => {
                                form.setFieldValue("remember", e.target.value)
                            }} />
                            <Typography.Text>
                                Remember me
                            </Typography.Text>
                        </div>
                    </Form.Item>

                    <Form.Item className="!mt-8">
                        <Button loading={loading} type="primary" htmlType="submit" className="w-full !font-bold">Login</Button>
                    </Form.Item>

                </Form>

                <Link to="/admin/v2" className="mb-4 block font-medium">Open v2 admin</Link>
                <span onClick={() => navigate('/login')} className="uppercase !font-bold !text-blue-500 !cursor-pointer" >
                    <LeftOutlined /> Back
                </span>
            </Card>
        </div>
    )
}

export default AdminLogin;
