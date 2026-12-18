import eventActions from "@/application/actions/admin/event";
import genderActions from "@/application/actions/admin/gender";
import golonganActions from "@/application/actions/admin/golongan";
import kategoriActions from "@/application/actions/admin/kategori";
import kelasActions from "@/application/actions/admin/kelas";
import kontingenAction from "@/application/actions/admin/kontingen";
import pesertaActions from "@/application/actions/admin/peserta";
import DataTable from "@/presentation/components/ui/DataTable";
import { useApp } from "@/presentation/stores/appStore";
import formValidator from "@/presentation/validation/utils";
import { ucFirst } from "@/shared/utils/globals";
import { CheckCircleOutlined, DeleteOutlined, EditOutlined, ExportOutlined, FileExcelOutlined, FilePdfOutlined, MoreOutlined, PlusCircleOutlined, QuestionCircleFilled, SyncOutlined, UsergroupAddOutlined, UserSwitchOutlined } from "@ant-design/icons";
import { Button, Dropdown, Form, Input, Modal, Select, Skeleton, Space, Switch, Tag, Tooltip } from "antd";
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
    /** @type {React.MutableRefObject<import("@/presentation/components/ui/DataTable").DataTableRef | null>} */
    const tableRef = useRef(null);
    const [form] = Form.useForm();
    const [modalTeamsOpen, setModalTeamsOpen] = React.useState(false);
    const [saveTeamsForm] = Form.useForm();
    const [maxTeamMembers, setMaxTeamMembers] = React.useState(0);
    const [memberOptions, setMemberOptions] = React.useState([]);
    const [selectedMembers, setSelectedMembers] = React.useState([]);
    const [isFiltered, setIsFiltered] = React.useState(false);

    const handleEditButton = async (/** @type {string} */ id) => {
        setModalOpen(true);
        setLoading((prev) => ({ ...prev, [0]: true }));
        await pesertaActions.info(id)
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .then(async (/** @type {import("@/application/actions/admin/utils").DataResponse} */ response) => {
                if (!response) return;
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

    const handleDeleteData = async (/** @type {string} */ id) => {
        await pesertaActions.remove(id)
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .then((/** @type {import("@/application/actions/admin/utils").DataResponse} */ response) => {
                if (!response) return;
                setNotifier({ type: "success", description: response.message });
                tableRef.current?.reload();
            });
    }

    const handleUpdateGroupID = async (/** @type {string} */ id) => {
        await pesertaActions.updateGroupID(id)
            .then((response) => {
                if (!response) return;
                setNotifier({ type: "success", description: response.message });
                tableRef.current?.reload();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
    }

    const handleUpdateTeamMembers = async (/** @type {string} */ id) => {
        setModalTeamsOpen(true);
        setLoading((prev) => ({ ...prev, [7]: true }));

        await pesertaActions.getTeamMembers(id)
            .catch((error) => {
                setNotifier({ type: "error", description: error?.message });
                setModalTeamsOpen(false);
            })
            .then((/** @type {import("@/application/actions/admin/utils").DataResponse} */ response) => {
                if (!response) return;
                setMemberOptions(Array.from<{ id: string; name: string }>(response.data.athletes).map(item => ({
                    value: item.id,
                    label: item.name,
                })));
                setMaxTeamMembers(parseInt(response.data.detail.max_athlete) - 1);
                setSelectedMembers(Array.from(response.data.teams));
                saveTeamsForm.setFieldsValue({ "teamsId": Array.from(response.data.teams), id });
            })
            .finally(() => setLoading((prev) => ({ ...prev, [7]: false })))

    }

    const handleUpdateStatus = async (/** @type {string} */ id) => {
        await pesertaActions.updateStatus(id)
            .then((response) => {
                if (!response) return;
                setNotifier({ type: "success", description: response.message });
                tableRef.current?.reload();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }));
    }

    const columns = [
        {
            title: 'Name',
            dataIndex: 'name',
            sorter: () => { },
            alias: "peserta.name",
            searchable: true,
            render: (/** @type {string} */ value, /** @type {Object} */ data) => {
                // 0 = less, 2 = over
                return (
                    <>
                        {data.group_count !== 1 ? <span className="text-red-500">{value} {<Tooltip title={data.group_count === 0 ? "This athletes's Team Members count are currently less than expected" : "This athletes's Team Members count are currently more than expected"}>*</Tooltip>}</span> : value}
                    </>
                )
            },
        },
        {
            title: 'Contingent',
            dataIndex: 'kontingen',
            alias: "event_kontingen.name",
            searchable: true,
            sorter: () => { },
        },
        {
            title: 'Category',
            dataIndex: 'kategori',
            alias: "kategori.name",
            searchable: true,
            width: 100,
        },
        {
            title: 'Gender',
            dataIndex: 'gender',
            alias: "gender.alias",
            searchable: true,
            width: 100,
        },
        {
            title: 'Group',
            dataIndex: 'golongan',
            alias: "golongan.name",
            searchable: true,
            width: 100,
        },
        {
            title: 'Class',
            dataIndex: 'kelas',
            alias: "kelas_tdg.name",
            searchable: true,
            width: 100,
            render: (/** @type {string | null} */ value) => value === null ? "-" : value,
        },
        {
            title: 'Status',
            dataIndex: 'status',
            searchable: false,
            render: value => <Tag color={value === 0 ? "error" : "success"}>{value === 0 ? "Inactive" : "Active"}</Tag>,
            width: 100,
        },
        {
            title: "Action",
            key: "action",
            fixed: "right", //
            render: (/** @type {any} */ _, /** @type {{ id: string; }} */ data) => {
                const dMenu = {
                    items: [
                        { key: "edit", label: <div onClick={() => handleEditButton(data.id)}><EditOutlined /> Edit</div> },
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
                        { key: "updateGroupId", label: <div onClick={() => handleUpdateGroupID(data.id)}><SyncOutlined /> Update Group ID</div> },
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
                        { key: "updateTeamMembers", label: <div onClick={() => handleUpdateTeamMembers(data.id)}><UsergroupAddOutlined /> Update Team Members</div> },
                    ],
                }
                return (
                    <>
                        <Space size={"large"} className="!justify-center">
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
                if (!response) return;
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
                setEvents(Array.from<{ id: string; name: string }>(response.data).map(item => ({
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
                setGender(Array.from<{ id: string; name: string }>(response.data).map(item => ({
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
                setGolongan(Array.from<{ id: string; name: string }>(response.data).map(item => ({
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
                setKategori(Array.from<{ id: string; name: string }>(response.data).map(item => ({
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
                setKelas(Array.from<{ id: string; name: string }>(response.data).map(item => ({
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
                    setKontingen(Array.from<{ id: string; name: string }>(response.data).map(item => ({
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

    const handleOkModalTeams = () => saveTeamsForm.submit();

    const handleCancelModalTeams = () => {
        setModalTeamsOpen(false);
        saveTeamsForm.resetFields();
    }

    const submitFormTeams = async (data) => {
        /** @type {{id : string, teamsId : string[]}} */
        const { id, teamsId } = data;

        setLoading((prev) => ({ ...prev, [7]: true }))
        await pesertaActions.saveTeamMembers(id, teamsId)
            .then((response) => {
                if (!response) return;
                setNotifier({ type: "success", description: response.message });
                handleCancelModal();
                tableRef.current?.reload();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [7]: false })));

    }

    const [modalFilterOpen, setModalFilterOpen] = React.useState(false);

    const [filterForm] = Form.useForm();

    const handleOkModalFilter = () => filterForm.submit();

    const handleResetFilters = () => filterForm.resetFields();

    const handleSubmitFilterForm = (/** @type {{ [s: string]: any; } | ArrayLike<any>} */ data) => {
        const payloads = Object.entries(data).filter(([_, value]) => typeof value !== "undefined").map(([column, value]) => ({ column, value }));

        console.log({ payloads });

        tableRef.current.filter(payloads);
        setModalFilterOpen(false);
        setIsFiltered(payloads.length > 0);
    }

    return (
        <>

            {/* Modal Filters */}
            <Modal
                open={modalFilterOpen}
                title="More filters"
                onCancel={() => setModalFilterOpen(false)}
                footer={[
                    <Button key={"reset"} onClick={handleResetFilters} variant="outlined" color="default">
                        Reset
                    </Button>,
                    <Button key={"apply"} onClick={handleOkModalFilter} variant="solid" color="primary">
                        Apply
                    </Button>,
                ]}
                centered
            >
                <Form
                    name="filterForm"
                    form={filterForm}
                    labelCol={{ span: 24 }}
                    autoComplete="off"
                    labelAlign="left"
                    labelWrap
                    // className="!space-y-1"
                    onFinish={handleSubmitFilterForm}
                >
                    <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-x-4 my-4 !gap-y-0">
                        <Form.Item
                            name={"event_detail.kategori_id"}
                            label="Category"
                            className="py-0 !mb-2"
                        >

                            <Select
                                filterOption={(input, option) => {
                                    var _a;
                                    return (
                                        (_a = option === null || option === void 0 ? void 0 : option.label) !== null &&
                                            _a !== void 0
                                            ? _a
                                            : ''
                                    )
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={kategori}
                                placeholder="Select Category"
                                allowClear
                                mode="multiple"
                                maxTagCount={"responsive"}
                            />
                        </Form.Item>

                        <Form.Item
                            name={"peserta.gender_id"}
                            label="Gender"
                            className="py-0 !mb-2"
                        >

                            <Select
                                options={gender}
                                placeholder="Select Gender"
                                allowClear
                                mode="multiple"
                                maxTagCount={"responsive"}
                            />
                        </Form.Item>

                        <Form.Item
                            name={"event_detail.golongan_id"}
                            label="Group"
                            className="py-0 !mb-2"
                        >

                            <Select
                                filterOption={(input, option) => {
                                    var _a;
                                    return (
                                        (_a = option === null || option === void 0 ? void 0 : option.label) !== null &&
                                            _a !== void 0
                                            ? _a
                                            : ''
                                    )
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={golongan}
                                placeholder="Select Group"
                                allowClear
                                mode="multiple"
                                maxTagCount={"responsive"}
                            />
                        </Form.Item>

                        <Form.Item
                            name={"event_detail.kelas_id"}
                            label="Class"
                            className="py-0 !mb-2"
                        >

                            <Select
                                filterOption={(input, option) => {
                                    var _a;
                                    return (
                                        (_a = option === null || option === void 0 ? void 0 : option.label) !== null &&
                                            _a !== void 0
                                            ? _a
                                            : ''
                                    )
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={kelas}
                                placeholder="Select Class"
                                allowClear
                                mode="multiple"
                                maxTagCount={"responsive"}
                            />
                        </Form.Item>
                    </div>
                </Form>

            </Modal>
            {/* Modal Filters */}
            {/* Modal Teams */}
            <Modal
                title="Update Team Members"
                open={modalTeamsOpen}
                closeIcon={null}
                maskClosable={false}
                loading={loading?.[7] ?? false}
                onOk={handleOkModalTeams}
                onCancel={handleCancelModalTeams}
            >
                <Form
                    form={saveTeamsForm}
                    name="updateTeamMembersForm"
                    labelCol={{ span: 24 }}
                    autoComplete="off"
                    labelAlign="left"
                    labelWrap
                    className="!space-y-2"
                    onFinish={submitFormTeams}
                >
                    <Form.Item
                        name={"id"}
                        rules={formValidator.saveAthleteTeams.id}
                        className="!hidden"
                    >
                        <Input />
                    </Form.Item>

                    <Form.Item
                        name={"teamsId"}
                        rules={formValidator.saveAthleteTeams.teamsId}
                        label="Members"

                    >
                        <Select mode="multiple" placeholder="Select Members" options={memberOptions} defaultValue={selectedMembers} maxCount={maxTeamMembers} />
                    </Form.Item>
                </Form>
            </Modal>
            {/* Modal Teams */}

            {/* Modal Save */}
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
                    className="!space-y-2"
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
                            {loading?.[6] ? <Skeleton.Input active /> : <Select
                                filterOption={(input, option) => {
                                    var _a;
                                    return (
                                        (_a = option === null || option === void 0 ? void 0 : option.label) !== null &&
                                            _a !== void 0
                                            ? _a
                                            : ''
                                    )
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={kontingen}
                                placeholder="Select Contingent"
                                allowClear />}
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
                            {loading?.[3] ? <Skeleton.Input active /> : <Select
                                filterOption={(input, option) => {
                                    var _a;
                                    return (
                                        (_a = option === null || option === void 0 ? void 0 : option.label) !== null &&
                                            _a !== void 0
                                            ? _a
                                            : ''
                                    )
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={golongan}
                                placeholder="Select Golongan" allowClear />}
                        </Form.Item>
                    </div>

                    <div className="flex flex-col md:flex-row !space-x-4">
                        <Form.Item
                            name={"kategoriId"}
                            rules={formValidator.saveAthlete.kategoriId}
                            label="Category"
                            className="py-0 w-full !mb-0"
                        >
                            {loading?.[4] ? <Skeleton.Input active /> : <Select
                                filterOption={(input, option) => {
                                    var _a;
                                    return (
                                        (_a = option === null || option === void 0 ? void 0 : option.label) !== null &&
                                            _a !== void 0
                                            ? _a
                                            : ''
                                    )
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={kategori}
                                placeholder="Select Kategori"
                                allowClear />}
                        </Form.Item>

                        <Form.Item
                            name={"kelasId"}
                            rules={formValidator.saveAthlete.kelasId}
                            label="Class"
                            className="py-0 w-full !mb-0"
                        >
                            {loading?.[4] ? <Skeleton.Input active /> : <Select
                                filterOption={(input, option) => {
                                    var _a;
                                    return (
                                        (_a = option === null || option === void 0 ? void 0 : option.label) !== null &&
                                            _a !== void 0
                                            ? _a
                                            : ''
                                    )
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={kelas}
                                placeholder="Select Kelas"
                                allowClear />}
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
            {/* Modal Save */}

            <DataTable
                filterFunction={() => setModalFilterOpen(true)}
                addNewDataButton={<Button icon={<PlusCircleOutlined />} variant="solid" color="volcano" onClick={() => setModalOpen(true)}>Add</Button>}
                columns={columns}
                ref={tableRef}
                apiPath="/event/peserta/list"
                showNumbering
                isFiltered={isFiltered}
                extra={[
                    {
                        type: "custom", label: "Export", extraType: "dropdown", dropdownItems: [
                            { type: "excel", label: "Excel", icon: <FileExcelOutlined />, exportFormat: [{ column: "status", format: [[0, 1], ["Inactive", "Active"]] }], exportOptions: { fileNamePrefix: "Atletes" }, key: "exportExcel" },
                            { type: "pdf", label: "PDF", icon: <FilePdfOutlined />, exportFormat: [{ column: "status", format: [[0, 1], ["Inactive", "Active"]] }], exportOptions: { fileNamePrefix: "Athletes" }, key: "eportPdf" }
                        ], icon: <ExportOutlined />, disabled: false
                    }
                ]}
            />
        </>
    )
}