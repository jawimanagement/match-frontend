import React from "react";
import { Card, Avatar, Tag, Space, Dropdown, Button, Modal, Form, Input, DatePicker, Upload } from "antd";
import AdminContainer from "../../component/extends/AdminContainer";
import { AreaChartOutlined, ArrowUpOutlined, BookOutlined, DeleteOutlined, EditOutlined, ImportOutlined, MoreOutlined, PoweroffOutlined, SettingOutlined, TagOutlined, UndoOutlined, UsergroupAddOutlined } from "@ant-design/icons";
import CountUp from "react-countup";
import DataTable from "@/component/ui/DataTable";
import { convertDateToISOString, convertISODate, readFileAsBase64, ucFirst } from "@/utils/globals";
import authActions from "@/api/action/admin/auth";
import { useApp } from "@/hooks/appStore";
import eventActions from "@/api/action/admin/event";
import formValidator from "@/models/utils";
import dayjs from "dayjs";

export default function AdminDashboard() {
    const { setNotifier } = useApp();
    const [modalEditOpen, setModalEditOpen] = React.useState(false);
    const [modalImportOpen, setModalImportOpen] = React.useState(false);
    const [loading, setLoading] = React.useState({});
    const [editEventForm] = Form.useForm();
    const [importDataForm] = Form.useForm();
    /**
     * Renders a dashboard card component with a title, value, icon, percentage change, and a sparkline chart.
     *
     * @param {string} title - The title displayed on the card.
     * @param {number} value - The main value to display prominently.
     * @param {React.ReactNode} icon - The icon to display in the card's avatar.
     * @param {number} percentageChange - The percentage change value, determines color (green for positive, red for negative).
     * @param {string} [color="!bg-purple-300"] - Optional Tailwind CSS class for the avatar background color.
     * @returns {JSX.Element} The rendered dashboard card component.
     */
    const renderCard = (title, value, icon, percentageChange, color = "!bg-purple-300") => {
        return (
            <Card className="rounded-xl p-4 hover:!shadow-xl">
                <div className="flex flex-col justify-between items-center">
                    <div className="w-full flex flex-row !space-x-4 justify-start items-center">
                        <Avatar shape="square" size="large" className={color}>
                            {icon}
                        </Avatar>
                        <div className="flex flex-col items-start justify-start">
                            <h2 className="text-sm font-semibold text-gray-500 !mb-0">{title}</h2>
                            <p className="text-3xl font-bold text-blue-600 mt-0 !mb-0">
                                <CountUp separator="," end={value} duration={5} />
                            </p>
                            <span className={`mt-0 ${percentageChange > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                <ArrowUpOutlined className="!font-bold" /> {percentageChange}%
                            </span>
                        </div>
                    </div>
                </div>
            </Card>
        );
    };

    /** @type {React.MutableRefObject<import("@/component/ui/DataTable").DataTableRef | null>} */
    const authTableRef = React.useRef(null);

    const terminate = async (/** @type {string} */ id) => {
        await authActions.terminateSession(id)
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                authTableRef.current?.reload();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
    }

    const handleTerminate = (/** @type {string} */ id) => {
        Modal.confirm({
            title: "Are you sure?",
            content: "This users will be lost his login data",
            onOk: () => terminate(id),
            centered: true,
        });
    }

    const onlineUserColumns = [
        {
            title: 'Name',
            dataIndex: 'username',
            sorter: () => { },
            alias: `user.name`,
            searchable: false,
        },
        {
            title: 'Arena',
            dataIndex: 'arena',
            sorter: () => { },
            alias: "user_login.arena",
            searchable: true,
            render: value => <Tag color={value === null ? "volcano" : "green"}>{value === null ? "-" : value}</Tag>,
            width: 100,
        },
        {
            title: 'Time',
            dataIndex: 'created_at',
            // sorter: () => { },
            // alias: "peserta.name",
            searchable: false,
            render: (/** @type {string} */ value) => convertISODate(value),
            width: 300,
        },
        {
            title: "Action",
            key: "action",
            fixed: "right",
            render: (/** @type {any} */ _, /** @type {{ id: string; }} */ data) => {
                /** @type {{id : string}} */
                const { id } = data;
                return (
                    <>
                        <Space size={"middle"}>
                            <Dropdown trigger={["click"]} menu={{
                                items: [{
                                    key: "terminate",
                                    label: <div onClick={() => handleTerminate(id)} className="font-bold !text-red-500"><PoweroffOutlined /> Terminate Session</div>,
                                }]
                            }} >
                                <Button variant="text" type="text" color="default">
                                    <MoreOutlined className="!rotate-90" />
                                </Button>
                            </Dropdown>
                        </Space>
                    </>
                )
            },
            width: 100,
        }
    ];

    /** @type {React.MutableRefObject<import("@/component/ui/DataTable").DataTableRef | null>} */
    const eventTableRef = React.useRef(null);

    const handleEditEvent = async (/** @type {string} */ id) => {
        setModalEditOpen(true);
        setLoading((prev) => ({ ...prev, [0]: true }))
        await eventActions.info(id)
            .then((response) => {
                editEventForm.setFieldsValue({
                    id,
                    name: response.data.name,
                    certificatePrefix: response.data.certificate_prefix,
                    arena: response.data.arena,
                    date: [dayjs(convertISODate(response.data.date_start, false)), dayjs(convertISODate(response.data.date_end, false))],
                    // date: [dayjs(response.data.date_start).format("YYYY-MM-DD"), dayjs(response.data.date_end).format("YYYY-MM-DD")],
                });
            })
            .catch((error) => {
                setNotifier({ type: "error", description: error?.message });
                setModalEditOpen(false);
            })
            .finally(() => setLoading((prev) => ({ ...prev, [0]: false })))
    }

    const eventColumns = [
        {
            title: 'Name',
            dataIndex: 'name',
            sorter: () => { },
            alias: `events.name`,
            searchable: true,
        },
        {
            title: 'Contingent',
            dataIndex: 'contingent_count',
            searchable: false,
        },
        {
            title: 'Athletes',
            dataIndex: 'athlete_count',
            searchable: false,
        },
        {
            title: "Date",
            key: "date",
            render: (/** @type {any} */ _, /** @type {{date_start : string, date_end : string}} */ data) => {
                return (
                    <>
                        <div className="flex flex-col !space-y-1">
                            <div className="flex">Start : {dayjs(data.date_start).format("DD MMM YYYY")}</div>
                            <div className="flex">End : {dayjs(data.date_end).format("DD MMM YYYY")}</div>
                        </div>
                    </>
                )
            }
        },
        {
            title: "Action",
            key: "action",
            fixed: "right",
            render: (/** @type {any} */ _, /** @type {{ id: string; }} */ data) => {
                /** @type {{id : string}} */
                const { id } = data;
                return (
                    <>
                        <Space size={"middle"}>
                            <Dropdown trigger={["click"]} menu={{
                                items: [
                                    {
                                        key: "import",
                                        label: <div onClick={() => triggerImportData(data.id)}><ImportOutlined /> Import Data</div>,
                                    },
                                    {
                                        key: "edit",
                                        label: <div onClick={() => handleEditEvent(data.id)}><EditOutlined /> Edit</div>,
                                    },
                                    {
                                        key: "settings",
                                        label: <div onClick={() => handleEditEvent(data.id)}><SettingOutlined /> Settings</div>,
                                    },
                                    {
                                        key: "reset",
                                        label: <div className="!text-red-500"><UndoOutlined /> Reset Data</div>,
                                    },
                                    {
                                        key: "delete",
                                        label: <div className="!text-red-500"><DeleteOutlined /> Delete Event</div>,
                                    },
                                ]
                            }} >
                                <Button variant="text" type="text" color="default">
                                    <MoreOutlined className="!rotate-90" />
                                </Button>
                            </Dropdown>
                        </Space>
                    </>
                )
            },
            width: 100,
        }
    ];

    const handleOkModalEdit = () => editEventForm.submit();
    const handleCancelModalEdit = () => {
        setModalEditOpen(false);
        editEventForm.resetFields();
    }

    const submitFormEditEvent = async (/** @type {{ arena: string; certificatePrefix: string; date: any[]; id: string; name: string; }} */ data) => {
        const { date, name } = data;
        const payloads = { ...data };
        payloads.name = ucFirst(name);
        payloads.date[0] = dayjs(date[0].$d).format("YYYY-MM-DD");
        payloads.date[1] = dayjs(date[1].$d).format("YYYY-MM-DD");
        setLoading((prev) => ({ ...prev, [0]: true }))
        await eventActions.update(payloads)
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                handleCancelModalEdit();
                eventTableRef.current?.reload();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [0]: false })));
    }

    const handleOkModalImport = () => importDataForm.submit();

    const handleCancelModalImport = () => {
        setModalImportOpen(false);
        importDataForm.resetFields();
    }

    const submitFormImportData = async (/** @type {{ id: string; file: {file : import("antd/es/upload").RcFile, fileList : import("antd/es/upload").RcFile[]}; }} */ data) => {
        const { id, file } = data;
        if (file.fileList.length > 0) {
            const { result, extension, size } = await readFileAsBase64(file.file);
            const payloads = { id, file: { content: result, extension, size } };
            console.log({ data, payloads });
            setLoading((prev) => ({ ...prev, [1]: true }));
            await eventActions.importData(payloads)
                .then((response) => {
                    console.log({ response });
                    setNotifier({ type: "success", description: response.message });
                    handleCancelModalImport();
                    eventTableRef.current?.reload();
                })
                .catch((error) => setNotifier({ type: "error", description: error?.message }))
                .finally(() => setLoading((prev) => ({ ...prev, [1]: false })));
        } else {
            setNotifier({ type: "warning", description: "Invalid file input" });
        }
    }

    const triggerImportData = (/** @type {string} */ id) => {
        if (id) {
            importDataForm.setFieldValue("id", id);
            setModalImportOpen(true);
        }
    }

    return (
        <>

            {/* Modal Edit Peserta */}
            <Modal
                open={modalEditOpen}
                title="Edit Event"
                closeIcon={null}
                maskClosable={false}
                loading={loading?.[0] ?? false}
                onOk={handleOkModalEdit}
                onCancel={handleCancelModalEdit}
            >
                <Form
                    name="editEventForm"
                    form={editEventForm}
                    labelCol={{ span: 24 }}
                    autoComplete="off"
                    labelAlign="left"
                    labelWrap
                    className="!space-y-2"
                    onFinish={submitFormEditEvent}
                >
                    <Form.Item
                        name={"id"}
                        className="!hidden"
                        rules={formValidator.saveEvents.id}
                    >
                        <Input />
                    </Form.Item>

                    <div className="flex flex-col md:flex-row !space-x-4">
                        <Form.Item
                            name={"name"}
                            rules={formValidator.saveEvents.name}
                            label="Name"
                            className="w-full"
                        >
                            <Input placeholder="Example Championship" className="!capitalize" />
                        </Form.Item>

                        <Form.Item
                            name={"certificatePrefix"}
                            rules={formValidator.saveEvents.certificatePrefix}
                            label="Certificate Prefix"
                            className="w-full"
                        >
                            <Input placeholder="/xx/xx/xx" />
                        </Form.Item>
                    </div>

                    <div className="grid grid-cols-2 gap-4">

                        <Form.Item
                            name={"date"}
                            rules={formValidator.saveEvents.date}
                            label="Date"
                            className="w-full"
                        >
                            <DatePicker.RangePicker
                                // defaultValue={defaultDateValue} 
                                format={{ format: "DD-MM-YYYY", type: "mask" }}
                                className="w-full" />
                        </Form.Item>

                        <Form.Item
                            name={"arena"}
                            rules={formValidator.saveEvents.arena}
                            label="Arena"
                        >
                            <Input type="number" />
                        </Form.Item>
                    </div>

                </Form>

            </Modal>
            {/* Modal Edit Peserta */}

            {/* Modal Import Data */}
            <Modal
                title="Import Data"
                open={modalImportOpen}
                closeIcon={null}
                maskClosable={false}
                loading={loading?.[1] ?? false}
                onCancel={handleCancelModalImport}
                onOk={handleOkModalImport}
            >
                <Form
                    name="importDataForm"
                    form={importDataForm}
                    labelCol={{ span: 24 }}
                    autoComplete="off"
                    labelAlign="left"
                    labelWrap
                    className="!space-y-1 !my-6"
                    onFinish={submitFormImportData}
                >
                    <Form.Item
                        name={"id"}
                        className="!hidden"
                        rules={formValidator.saveEvents.id}
                    >
                        <Input />
                    </Form.Item>

                    <Form.Item
                        name={"file"}
                        rules={[{ required: true, message: "File cannot be empty" }]}
                        label="File"
                        className="py-0"
                    >
                        <Upload
                            listType="text"
                            maxCount={1}
                            accept=".xlsx"
                            beforeUpload={() => { return false }}
                            onRemove={() => importDataForm.setFieldValue("file", undefined)}
                        >
                            <Button variant="filled" color="volcano">Upload File</Button>
                        </Upload>

                    </Form.Item>

                </Form>

            </Modal>
            {/* Modal Import Data */}

            <AdminContainer>
                <div className="flex flex-col !space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                        {renderCard("Event", 1234, <BookOutlined className="!text-3xl" />, 12.4, "!bg-orange-400")}
                        {renderCard("Contingent", 1234, <TagOutlined className="!text-3xl" />, 12.4, "!bg-sky-300")}
                        {renderCard("Athletes", 1234, <UsergroupAddOutlined className="!text-3xl" />, 12.4, "!bg-green-700")}
                        {renderCard("Matches", 1234, <AreaChartOutlined className="!text-3xl" />, 12.4, "!bg-purple-300")}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
                        <Card className="w-full" title="Online users">
                            <DataTable showNumbering={true} ref={authTableRef} apiPath="auth/online-user" columns={onlineUserColumns} />
                        </Card>
                        <Card className="w-full" title="Events">
                            <DataTable showNumbering ref={eventTableRef} apiPath="event/list" columns={eventColumns} />
                        </Card>
                    </div>
                </div>
            </AdminContainer>
        </>
    )
}