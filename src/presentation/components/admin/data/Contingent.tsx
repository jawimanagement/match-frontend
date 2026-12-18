import eventActions from "@/application/actions/admin/event";
import kontingenAction from "@/application/actions/admin/kontingen";
import DataTable from "@/presentation/components/ui/DataTable";
import { useApp } from "@/presentation/stores/appStore";
import formValidator from "@/presentation/validation/utils";
import { ucFirst } from "@/shared/utils/globals";
import { CheckCircleOutlined, DeleteOutlined, EditOutlined, ExportOutlined, FileExcelOutlined, FilePdfOutlined, MoreOutlined, PlusCircleOutlined } from "@ant-design/icons";
import { Button, Dropdown, Form, Input, Modal, Select, Space, Switch, Tag } from "antd";
import React, { useRef } from "react";

export default function Contingent() {
    const [modalOpen, setModalOpen] = React.useState(false);
    const [events, setEvents] = React.useState([]);
    const [loading, setLoading] = React.useState({});
    const { setNotifier } = useApp();

    const handleEditButton = (data) => {
        console.log({ data });
        form.setFieldsValue({
            id: data.id,
            name: data.name,
            status: data.status === 1 ? true : false,
            eventId: data.event_id,
        });
        setModalOpen(true);
    }

    const handleDeleteData = async (/** @type {string} */ id) => {
        console.log({ id });
        await kontingenAction.remove(id)
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                tableRef.current?.reload();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }));
    }

    const handleUpdateStatus = async (/** @type {string} */ id) => {
        await kontingenAction.updateStatus(id)
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                tableRef.current?.reload();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }));
    }

    const tableRef = useRef(null);
    const columns = [
        {
            title: 'Name',
            dataIndex: 'name',
            sorter: () => { },
            searchable: true,
            alias: 'event_kontingen.name',
        },
        {
            title: 'Event',
            dataIndex: 'event_name',
            sorter: () => { },
            searchable: true,
            alias: "events.name",
        },
        {
            title: 'Status',
            dataIndex: 'status',
            searchable: false,
            render: value => <Tag color={value === 0 ? "volcano" : "green"}>{value === 0 ? "Inactive" : "Active"}</Tag>,
            width: 100,
        },
        {
            title: 'Athletes',
            dataIndex: 'athlete_count',
            searchable: false,
            width: 100,
        },
        {
            title: "Action",
            key: "action",
            fixed: "right", //
            render: (/** @type {any} */ _, /** @type {{ id: string; }} */ data) => {
                const dMenu = {
                    items: [
                        { key: "edit", label: <div onClick={() => handleEditButton(data)}><EditOutlined /> Edit</div> },
                        {
                            key: "updateStatus", label: <div onClick={() => {
                                Modal.confirm({
                                    title: "WARNING",
                                    content: "Anda yakin ingin mengubah status dari data ini?",
                                    centered: true,
                                    onOk: () => handleUpdateStatus(data.id),
                                    footer: (_, { OkBtn, CancelBtn }) => (
                                        <>
                                            <CancelBtn />
                                            <OkBtn />
                                        </>
                                    )
                                })
                            }}><CheckCircleOutlined /> Update Status</div>
                        },
                        {
                            key: "delete", label: <div onClick={() => {
                                Modal.confirm({
                                    title: "WARNING",
                                    content: "Anda yakin ingin menghapus data ini?",
                                    centered: true,
                                    onOk: () => handleDeleteData(data.id),
                                    footer: (_, { OkBtn, CancelBtn }) => (
                                        <>
                                            <CancelBtn />
                                            <OkBtn />
                                        </>
                                    )
                                })
                            }} className="text-red-500"><DeleteOutlined /> Delete</div>
                        },
                    ],
                }
                return (
                    <>
                        <Space size={"large"} className="!justify-center">
                            {/* <EyeFilled style={{ fontSize: 18 }} className="!text-green-600/70 !cursor-pointer" /> */}
                            <Dropdown
                                trigger={["click"]}
                                placement="bottomCenter"
                                menu={dMenu}
                            >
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

    const [form] = Form.useForm();

    const handleSubmitModal = () => form.submit();

    const handleCancelModal = () => {
        setModalOpen(false);
        form.resetFields();
    }

    const submitForm = async (data) => {
        data.status = data.status === true ? 1 : 0;
        data.name = ucFirst(data.name);
        const { id, name, status, eventId } = data;
        setLoading((prev) => ({ ...prev, [0]: true }));
        await kontingenAction.save({ id, name, status, eventId })
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                handleCancelModal();
                tableRef.current?.reload();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [0]: false })));

    }

    const getAllEvent = async () => {
        setLoading((prev) => ({ ...prev, [1]: true }));
        await eventActions.all()
            .then((response) => {
                setEvents(Array.from<{ id: string; name: string }>(response.data).map(item => ({
                    label: item.name,
                    value: item.id,
                })));
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [1]: false })));
    }

    React.useEffect(() => {
        getAllEvent();
    }, []);

    return (
        <>
            <Modal
                title="Add / Edit Contingent"
                open={modalOpen}
                onOk={handleSubmitModal}
                onCancel={handleCancelModal}
                closeIcon={null}
                maskClosable={false}
                loading={loading?.[0] ?? false}
            >
                <Form
                    form={form}
                    name="saveKontingen"
                    labelCol={{ span: 8 }}
                    autoComplete="off"
                    labelAlign="left"
                    onFinish={submitForm}
                    labelWrap={true}
                    className="!space-y-2"
                    initialValues={{ status: true }}
                >
                    <Form.Item
                        name={"id"}
                        className="!hidden"
                        rules={formValidator.saveKontingen.id}
                    >
                        <Input />
                    </Form.Item>

                    <Form.Item
                        name={"name"}
                        rules={formValidator.saveKontingen.name}
                        label="Name"
                    >
                        <Input placeholder="Contingent Name" className="!capitalize" />
                    </Form.Item>

                    <Form.Item
                        name={"eventId"}
                        rules={formValidator.saveKontingen.eventId}
                        label="Event"
                    >
                        <Select options={events} allowClear placeholder={"Select Event"} />
                    </Form.Item>

                    <Form.Item
                        name={"status"}
                        rules={formValidator.saveKontingen.status}
                        label="Active"
                        labelCol={{ span: 8 }}
                    >
                        <Switch />
                    </Form.Item>
                </Form>
            </Modal>
            <DataTable
                addNewDataButton={<Button icon={<PlusCircleOutlined />}
                    variant="solid"
                    color="volcano"
                    onClick={() => setModalOpen(true)}>Add</Button>}
                showNumbering
                columns={columns}
                ref={tableRef}
                apiPath="/event/kontingen/list"
                extra={[
                    {
                        type: "custom", label: "Export", extraType: "dropdown", dropdownItems: [
                            { type: "excel", label: "Excel", icon: <FileExcelOutlined />, exportFormat: [{ column: "status", format: [[0, 1], ["Inactive", "Active"]] }], exportOptions: { fileNamePrefix: "Contingent" }, key: "exportExcel" },
                            { type: "pdf", label: "PDF", icon: <FilePdfOutlined />, exportFormat: [{ column: "status", format: [[0, 1], ["Inactive", "Active"]] }], exportOptions: { fileNamePrefix: "Contingent" }, key: "exportPdf" }
                        ], icon: <ExportOutlined />, disabled: false
                    }
                ]}
            />
        </>
    )
}