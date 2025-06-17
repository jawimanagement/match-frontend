import eventActions from "@/api/action/admin/event";
import genderActions from "@/api/action/admin/gender";
import golonganActions from "@/api/action/admin/golongan";
import kategoriActions from "@/api/action/admin/kategori";
import kelasActions from "@/api/action/admin/kelas";
import kontingenAction from "@/api/action/admin/kontingen";
import pesertaActions from "@/api/action/admin/peserta";
import DataTable from "@/component/ui/DataTable";
import { useApp } from "@/hooks/appStore";
import formValidator from "@/models/utils";
import { ucFirst } from "@/utils/globals";
import { DeleteFilled, EditFilled } from "@ant-design/icons";
import { Button, Form, Input, Modal, Select, Skeleton, Space, Switch, Tag } from "antd";
import React, { useRef } from "react";

export default function Athlete() {
    const { setNotifier } = useApp();
    const [loading, setLoading] = React.useState({});
    const [modalOpen, setModalOpen] = React.useState(false);
    const [events, setEvents] = React.useState([]);
    const [gender, setGender] = React.useState([]);
    const [golongan, setGolongan] = React.useState([]);
    const [kategori, setKategori] = React.useState([]);
    const [kontingen, setKontingen] = React.useState([]);
    const [kelas, setKelas] = React.useState([]);
    const tableRef = useRef(null);
    const [form] = Form.useForm();
    const handleEditButton = async (/** @type {string} */ id) => {
        setModalOpen(true);
        setLoading((prev) => ({ ...prev, [0]: true }));
        await pesertaActions.info(id)
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .then(async (response) => {
                form.setFieldsValue({
                    id: response.data.id,
                    genderId: response.data.gender_id,
                    golonganId: response.data.golongan_id,
                    kategoriId: response.data.kategori_id,
                    eventId: response.data.event_id,
                    name: response.data.name,
                    status: response.data.status === 1 ? true : false,
                    kelasId: response.data.kelas_id,
                    pesertaId: response.data.peserta_id,
                });

                await getKontingen(response.data.event_id);

                form.setFieldValue("kontingenId", response.data.kontingen_id);
            })
            .finally(() => setLoading((prev) => ({ ...prev, [0]: false })));
    }

    const handleDeleteData = (/** @type {string} */ id) => {
        console.log({ id });
    }
    const columns = [
        {
            title: 'Name',
            dataIndex: 'name',
            sorter: () => { },
            alias: "peserta.name",
            searchable: true,
        },
        {
            title: 'Contingent',
            dataIndex: 'kontingen',
            alias: "event_kontingen.name",
            searchable: true,
            sorter: () => { },
        },
        {
            title: 'Gender',
            dataIndex: 'gender',
            alias: "gender.alias",
            searchable: true,
            width: 100,
        },
        {
            title: 'Status',
            dataIndex: 'status',
            searchable: false,
            render: value => <Tag color={value === 0 ? "volcano" : "green"}>{value === 0 ? "Disk" : "Active"}</Tag>,
            width: 100,
        },
        {
            title: "Action",
            key: "action",
            fixed: "right", //
            render: (_, data) => (
                <>
                    <Space size={"large"} className="!justify-center">
                        {/* <EyeFilled style={{ fontSize: 18 }} className="!text-green-600/70 !cursor-pointer" /> */}
                        <EditFilled style={{ fontSize: 18 }} onClick={() => handleEditButton(data.id)} className="!text-blue-600 !cursor-pointer" />
                        <DeleteFilled
                            onClick={() => {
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
                            }}
                            style={{ fontSize: 18 }}
                            className="!text-red-600 !cursor-pointer"
                        />
                    </Space>
                </>
            ),
            width: 100,
        }
    ];

    const handleCancelModal = () => {
        setModalOpen(false);
        setKontingen([]);
        form.resetFields();
    }

    const handleOkModal = () => form.submit();

    const submitForm = async (data) => {
        data.name = ucFirst(data.name);
        data.status = data.status === true ? 1 : 0;

        console.log({ data });
        setLoading((prev) => ({ ...prev, [0]: true }));
        await pesertaActions.save(data)
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                handleCancelModal();
                tableRef.current?.reload();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [0]: false })));
    }

    const getEvent = async () => {
        setLoading((prev) => ({ ...prev, [1]: true }))
        await eventActions.all()
            .then((response) => {
                setEvents(Array.from(response.data).map(item => ({
                    label: item.name,
                    value: item.id,
                })));
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [1]: false })));
    }

    const getGender = async () => {
        setLoading((prev) => ({ ...prev, [2]: true }))
        await genderActions.all()
            .then((response) => {
                setGender(Array.from(response.data).map(item => ({
                    label: item.name,
                    value: item.id,
                })));
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [2]: false })));
    }

    const getGolongan = async () => {
        setLoading((prev) => ({ ...prev, [3]: true }))
        await golonganActions.all()
            .then((response) => {
                setGolongan(Array.from(response.data).map(item => ({
                    label: item.name,
                    value: item.id,
                })));
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [3]: false })));
    }

    const getKategori = async () => {
        setLoading((prev) => ({ ...prev, [4]: true }))
        await kategoriActions.all()
            .then((response) => {
                setKategori(Array.from(response.data).map(item => ({
                    label: item.name,
                    value: item.id,
                })));
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [4]: false })));
    }

    const getKelas = async () => {
        setLoading((prev) => ({ ...prev, [5]: true }))
        await kelasActions.all()
            .then((response) => {
                setKelas(Array.from(response.data).map(item => ({
                    label: item.name,
                    value: item.id,
                })));
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [5]: false })));
    }

    const getKontingen = async (/** @type {string} */ eventID) => {
        form.setFieldValue("kontingenId", undefined);
        setKontingen([]);
        if (eventID) {
            setLoading((prev) => ({ ...prev, [6]: true }))
            await kontingenAction.getByEvent(eventID)
                .then((response) => {
                    setKontingen(Array.from(response.data).map(item => ({
                        label: item.name,
                        value: item.id,
                    })));
                })
                .catch((error) => setNotifier({ type: "error", description: error?.message }))
                .finally(() => setLoading((prev) => ({ ...prev, [6]: false })));
        }
    }

    React.useEffect(() => {
        getEvent();
        getGender();
        getGolongan();
        getKategori();
        getKelas();
    }, []);

    return (
        <>
            <Modal
                title="Add / Edit Athlete"
                open={modalOpen}
                onCancel={handleCancelModal}
                onOk={handleOkModal}
                closeIcon={null}
                maskClosable={false}
                loading={loading?.[0] ?? false}
            >
                <Form
                    form={form}
                    name="saveAthlete"
                    labelCol={{ span: 24 }}
                    autoComplete="off"
                    labelAlign="left"
                    onFinish={submitForm}
                    labelWrap={true}
                    className="!space-y-0"
                    initialValues={{ status: true }}
                >
                    <Form.Item
                        name={"id"}
                        className="!hidden"
                        rules={formValidator.saveAthlete.id}
                    >
                        <Input />
                    </Form.Item>

                    <Form.Item
                        name={"pesertaId"}
                        className="!hidden"
                    >
                        <Input />
                    </Form.Item>

                    <Form.Item
                        rules={formValidator.saveAthlete.name}
                        name="name"
                        label="Name"
                        className="py-0"
                    >
                        <Input placeholder="John Doe" className="!capitalize" />
                    </Form.Item>

                    <div className="flex flex-col md:flex-row !space-x-4">
                        <Form.Item
                            name={"eventId"}
                            rules={formValidator.saveAthlete.eventId}
                            label="Event"
                            className="py-0 w-full !mb-0"
                        >
                            {loading?.[1] ? <Skeleton.Input active /> : <Select options={events} placeholder="Select Event" allowClear onChange={getKontingen} />}
                        </Form.Item>

                        <Form.Item
                            name={"kontingenId"}
                            rules={formValidator.saveAthlete.kontingenId}
                            label="Contingent"
                            className="py-0 w-full !mb-0"
                        >
                            {loading?.[6] ? <Skeleton.Input active /> : <Select options={kontingen} placeholder="Select Contingent" allowClear />}
                        </Form.Item>
                    </div>

                    <div className="flex flex-col md:flex-row !space-x-4">
                        <Form.Item
                            name={"genderId"}
                            rules={formValidator.saveAthlete.genderId}
                            label="Gender"
                            className="py-0 w-full !mb-0"
                        >
                            {loading?.[2] ? <Skeleton.Input active /> : <Select options={gender} placeholder="Select Gender" allowClear />}
                        </Form.Item>

                        <Form.Item
                            name={"golonganId"}
                            rules={formValidator.saveAthlete.golonganId}
                            label="Group"
                            className="py-0 w-full !mb-0"
                        >
                            {loading?.[3] ? <Skeleton.Input active /> : <Select options={golongan} placeholder="Select Golongan" allowClear />}
                        </Form.Item>
                    </div>

                    <div className="flex flex-col md:flex-row !space-x-4">
                        <Form.Item
                            name={"kategoriId"}
                            rules={formValidator.saveAthlete.kategoriId}
                            label="Category"
                            className="py-0 w-full !mb-0"
                        >
                            {loading?.[4] ? <Skeleton.Input active /> : <Select options={kategori} placeholder="Select Kategori" allowClear />}
                        </Form.Item>

                        <Form.Item
                            name={"kelasId"}
                            rules={formValidator.saveAthlete.kelasId}
                            label="Class"
                            className="py-0 w-full !mb-0"
                        >
                            {loading?.[4] ? <Skeleton.Input active /> : <Select options={kelas} placeholder="Select Kelas" allowClear />}
                        </Form.Item>
                    </div>

                    <Form.Item
                        rules={formValidator.saveAthlete.status}
                        name={"status"}
                        label="Active"
                        labelCol={{ span: 8 }}
                        className="!my-2"
                    >
                        <Switch />
                    </Form.Item>

                </Form>
            </Modal>
            <DataTable addNewDataButton={<Button variant="solid" color="volcano" onClick={() => setModalOpen(true)}>Add data</Button>} columns={columns} ref={tableRef} apiPath="/event/peserta/list" showNumbering />
        </>
    )
}