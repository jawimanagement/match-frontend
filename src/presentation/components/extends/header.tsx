import { logoutAction } from "@/application/actions/auth";
import { useFullscreen } from "@/presentation/context/FullScreenContext";
import { useApp } from "@/presentation/stores/appStore";
import { useAuth } from "@/presentation/stores/authStore";
import { useMatch } from "@/presentation/stores/matchStore";
import { ExclamationCircleFilled, FireOutlined, FullscreenExitOutlined, FullscreenOutlined, PoweroffOutlined, SettingFilled } from "@ant-design/icons";
import { FloatButton, Form, Input, Modal, Skeleton, Typography } from "antd";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
const { confirm } = Modal;

export default function Headers() {
    const { kategori, partai, golongan } = useMatch();
    const { user, deleteUser } = useAuth();
    const { requestFullscreen, isFullScreen, exitFullscreen } = useFullscreen();
    const [height, setHeight] = useState(window.innerHeight);
    const navigate = useNavigate();
    const [modalOpen, setModalOpen] = useState(false);
    const { apiURL, setApiURL, isLoading, setIsLoading, setNotifier } = useApp();

    const [form] = Form.useForm();

    const triggerLogout = async () => {
        setIsLoading(true);
        await logoutAction({ userLoginID: user?.user_login_id, id: user?.id })
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                deleteUser();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setIsLoading(false));
    }

    const showPropsConfirm = () => {
        confirm({
            title: 'Warning',
            icon: <ExclamationCircleFilled />,
            content: 'Are you sure log out?',
            okText: 'Yes',
            cancelText: 'No',
            onOk: async () => {
                await triggerLogout()
                    .then(() => navigate('/login'));
                // .then(() => window.location.reload());
            },
            onCancel() { },
            centered: true,
            getContainer: () => document.getElementById("fullScreenRoot"),
            closable: true,
        });
    };

    useEffect(() => {
        const handleResize = () => {
            setHeight(window.innerHeight);
        };
        // Add event listener
        window.addEventListener("resize", handleResize);

        // Clean up the event listener on unmount
        return () => {
            window.removeEventListener("resize", handleResize);
        };
    }, [isFullScreen]);

    const submitForm = async values => {
        const setURL = async () => {
            const { apiURL } = values;
            setApiURL(apiURL);
        }
        // Handle form submission
        setIsLoading(true);
        await setURL()
            .then(() => setModalOpen(false));
    }

    const handleCancelModal = () => {
        setModalOpen(false);
        form.resetFields();
    };

    return (
        <>
            {/* Modal */}
            <Modal
                title="Edit API URL"
                centered
                open={modalOpen}
                okText="Simpan"
                cancelText="Batal"
                onOk={() => form.submit()}
                onCancel={handleCancelModal}
                getContainer={() => document.getElementById("fullScreenRoot")}
            >
                <Form
                    name="setApiURL"
                    onFinish={submitForm}
                    autoComplete="off"
                    initialValues={{ apiURL: apiURL }}
                    form={form}
                    className="!my-4"
                    labelCol={{ span: 8 }}
                    labelAlign="left"
                >

                    <div className="flex justify-center">

                        <Form.Item
                            name="apiURL"
                            label="API URL"
                            rules={[
                                { required: true, message: "Please input your api URL" },
                            ]}
                            className="!w-full"
                        >
                            <Input placeholder="Api URL" />
                        </Form.Item>
                    </div>

                </Form>

            </Modal>
            {/* Modal */}
            <div className="grid grid-cols-11 !items-start !justify-center">
                {isLoading === true ? (
                    <Skeleton.Button className="!col-span-4 !mt-2 !ml-2 !mb-0" active />
                ) : (
                    <Typography.Text className="!col-span-4 !ml-2 !text-6xl !font-bold mt-2">A{user?.arena} - {partai ?? 0}</Typography.Text>
                )}
                <div className="!col-span-3 !h-[42px] shadow-md !rounded-t-none !bg-purple-400 !rounded-b-[40px] !px-15 !py-0 !flex !items-center !justify-center !w-max">
                    <span className="font-bold text-md uppercase text-white !inline-block !text-center">{user?.eventName ?? "Pencak Silat"}</span>
                </div>
                <div className="!col-span-4 !flex !flex-col !space-y-0 !mr-2 mt-2">
                    {isLoading === true ? (
                        <>
                            <Skeleton.Button className="!mt-2 !ml-2 !mb-0 !text-end" active />
                        </>
                    ) : (
                        <>
                            <Typography.Text className="!font-bold !text-2xl !text-right !capitalize">{kategori ?? "Kategori Name"}</Typography.Text>
                            <Typography.Text className="!font-bold !text-2xl !text-right !capitalize">{golongan ?? "Gender Golongan"}</Typography.Text>
                        </>
                    )}
                </div>
                <FloatButton.Group
                    icon={<SettingFilled className="!text-blue-500" />}
                    placement="left"
                    trigger="click"
                    className="!transition-all !duration-300 !opacity-0 hover:!opacity-100"
                    style={{
                        position: "absolute",
                        bottom: height - 60,
                        right: 18,
                    }}
                >
                    <FloatButton onClick={() => setModalOpen(true)} icon={<FireOutlined />} />
                    <FloatButton onClick={showPropsConfirm} icon={<PoweroffOutlined />} />
                    <FloatButton
                        onClick={() => isFullScreen === false ? requestFullscreen() : exitFullscreen()}
                        icon={isFullScreen === false ? <FullscreenOutlined /> : <FullscreenExitOutlined />} />
                </FloatButton.Group>
            </div>
        </>
    )
}