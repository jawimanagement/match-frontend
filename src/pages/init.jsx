import CardHeader from "@/component/ui/cardHeader";
import { useApp } from "@/hooks/appStore";
import { Button, Card, Form, Input } from "antd";
import React from "react";
import { useNavigate } from "react-router-dom";

function InitApp() {
    const [form] = Form.useForm();
    const navigate = useNavigate();
    const apiURL = useApp((state) => state.apiURL);
    const setApiURL = useApp((state) => state.setApiURL);

    const submitForm = async (/** @type {{ apiURL: any; }} */ values) => {
        const setURL = async () => {
            const { apiURL } = values;
            setApiURL(apiURL);
        }
        await setURL()
            .then(() => navigate('/'));
    }

    return (
        <div className="p-4 flex justify-center !items-center">
            <Card className="w-full !max-w-md">
                <CardHeader />
                <Form
                    name="apiURLForm"
                    autoComplete="off"
                    initialValues={{ apiURL: apiURL }}
                    onFinish={submitForm}
                    form={form}
                >

                    <Form.Item
                        name="apiURL"
                        rules={[
                            { required: true, message: "Please input your api URL" },
                        ]}
                    >
                        <Input placeholder="Api URL" />
                    </Form.Item>

                    <Form.Item>
                        <Button type="primary" htmlType="submit" className="w-full !font-bold">Save</Button>
                    </Form.Item>

                </Form>
            </Card>
        </div>
    )
}

export default InitApp;