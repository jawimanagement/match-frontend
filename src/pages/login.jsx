import { Button, Card, Col, Form, Input, Row, Select } from "antd";
import React, { useState } from "react";
import { LeftOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { dummyUserData } from "@/utils/globals";
import { useAuth } from "@/hooks/authStore";
import { useApp } from "@/hooks/appStore";
import CardHeader from "@/component/ui/cardHeader";

function Login() {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const setNotifier = useApp((state) => state.setNotifier);
    const setUser = useAuth((state) => state.setUser)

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
                navigate('/home')
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false)
            }
        }, 3000);

    }

    const userItems = [
        { label: "Monitor", value: "monitor" },
        { label: "Dewan", value: "dewan" },
    ];

    const eventItems = [
        { label: "Karni Ilyas Cup", value: "1" },
        { label: "Owi CUP", value: "2" },
    ];

    const arenaItems = Array.from({ length: 10 }, (_, i) => ({
        label: `Arena ${i + 1}`,
        value: i + 1,
    }));

    return (
        <div className="p-4 flex justify-center">
            <Card className="w-full !max-w-lg">
                <CardHeader />
                <Form
                    name="loginForm"
                    autoComplete="off"
                    onFinish={submitForm}
                    form={form}
                >

                    <Row gutter={24}>
                        <Col span={12}>
                            <Form.Item
                                name="eventID"
                                rules={[{ required: true, message: "Please select event!" }]}
                            >
                                <Select placeholder={"Event"} options={eventItems} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="userID"
                                rules={[{ required: true, message: "Please select user!" }]}
                            >
                                <Select placeholder={"User"} options={userItems} />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Row gutter={24}>
                        <Col span={12}>
                            <Form.Item
                                name="arena"
                                rules={[{ required: true, message: "Please select arena!" }]}
                            >
                                <Select placeholder={"Arena"} options={arenaItems} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="accessPin"
                                rules={[
                                    { required: true, message: "Please input your Access PIN" },
                                    { len: 6, message: "Access PIN must be 6 digits" }
                                ]}
                            >
                                <Input.Password placeholder="Access PIN" />
                            </Form.Item>
                        </Col>
                    </Row>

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

/** @type {React.JSX.Element} */
export default Login;