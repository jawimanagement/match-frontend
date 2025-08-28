import React from "react";
import CardHeader from "@/component/ui/cardHeader";
import { useApp } from "@/hooks/appStore";
import { Button, Card, Form, Input } from "antd";
import { useNavigate } from "react-router-dom";

function InitApp() {
    const [form] = Form.useForm();
    const navigate = useNavigate();
    const urlApi = useApp((state) => state.apiURL);
    const setApiURL = useApp((state) => state.setApiURL);

    /**
     * Asynchronously sets the API URL state and resolves when done.
     *
     * @returns {Promise<boolean>} A promise that resolves to true after setting the API URL.
     */
    const setURL = async (/** @type {{ apiURL: any; }} */ values) => {
        return new Promise((resolve) => {
            const { apiURL } = values;
            console.log({ apiURL });
            setApiURL(apiURL);
            resolve(true);
        });
    }

    const submitForm = async (/** @type {{ apiURL: any; }} */ values) => {
        await setURL(values);
        console.log({ navigate: true });
        navigate('/login');
    }

    return (
        <div className="p-4 flex justify-center !items-center">
            <Card className="w-full !max-w-md hover:!shadow-xl">
                <CardHeader />
                <Form
                    name="apiURLForm"
                    autoComplete="off"
                    initialValues={{ apiURL: urlApi }}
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