import React from "react";
import pesertaActions from "@/api/action/admin/peserta";
import scheduleActions from "@/api/action/admin/schedule";
import DataTable from "@/component/ui/DataTable";
import ModalFilters from "@/component/ui/ModalFilters";
import { useApp } from "@/hooks/appStore";
import formValidator from "@/models/utils";
import { AppstoreAddOutlined, ArrowDownOutlined, ArrowUpOutlined, ControlOutlined, DeleteOutlined, EditOutlined, ExportOutlined, FileExcelOutlined, FilePdfOutlined, MoreOutlined, PlusCircleOutlined, SaveOutlined, TrophyOutlined } from "@ant-design/icons";
import { Button, DatePicker, Divider, Dropdown, Form, Input, Modal, Radio, Select, Space, Tag } from "antd";
import dayjs from "dayjs";

export default function BattleSchedule() {
    const { setNotifier } = useApp();
    const [modalFilterOpen, setModalFilterOpen] = React.useState(false);
    const [modalScheduleOpen, setModalScheduleOpen] = React.useState(false);
    const [formSchedule] = Form.useForm();
    const [filterForm] = Form.useForm();
    const [winnerForm] = Form.useForm();
    const [editPropertiesForm] = Form.useForm();
    const [modalWinnerOpen, setModalWinnerOpen] = React.useState(false);
    const [modalEditPropertiesOpen, setModalEditPropertiesOpen] = React.useState(false);
    const [filterData, setFilterData] = React.useState({});
    const [showTableCheckbox, setShowTableCheckbox] = React.useState(false);
    const [visibleExtrasBtn, setVisibleExtrasBtn] = React.useState({ 0: true, 1: false, 2: false, 3: false });
    const [disabledExtrasBtn, setDisabledExtrasBtn] = React.useState({ 0: false, 1: false, 2: true, 3: true });
    /** @type {[string[], (value : string[]) => void]} */
    const [checkedKeys, settCheckedKeys] = React.useState([]);
    const [checkedRows, setCheckedRows] = React.useState([]);
    /**
     * @typedef DetailSelected
     * @type {{ eventId?: string | undefined, kategoriId?: string | undefined, genderId?: string | undefined, golonganId?: string | undefined, kelasId?: string | undefined }}
     */
    /** @type {[DetailSelected, React.Dispatch<React.SetStateAction<DetailSelected>>]} */
    const [detailSelected, setDetailSelected] = React.useState({});
    const [loading, setLoading] = React.useState({});
    const [athleteData, setAthleteData] = React.useState([]);
    /** @type {React.MutableRefObject<import("@/component/ui/DataTable").DataTableRef | null>} */
    const tableRef = React.useRef(null);
    const [isFiltered, setIsFiltered] = React.useState(false);

    const handleEditData = async (/** @type {string} */ id) => {
        setLoading((prev) => ({ ...prev, [0]: true }));
        setModalScheduleOpen(true);
        await scheduleActions.all.info(id)
            .then(async (response) => {
                console.log({ response });
                const { id, blue_corner: blueCorner, red_corner: redCorner, cualification, event_id: eventId, gender_id: genderId, golongan_id: golonganId, kategori_id: kategoriId, kelas_id: kelasId, partai, pool, sesi, arena, date } = response.data;
                formSchedule.setFieldsValue({
                    id,
                    cualification,
                    eventId,
                    genderId,
                    golonganId,
                    kategoriId,
                    kelasId,
                    partai,
                    pool,
                    sesi,
                    arena,
                    date: dayjs(date),
                });

                await getByDetail({ eventId, genderId, golonganId, kategoriId, kelasId });

                formSchedule.setFieldsValue({
                    redCorner,
                    blueCorner,
                });
            })
            .catch((error) => {
                setNotifier({ type: "error", description: error?.message });
                handleCancelModalSchedule();
            })
            .finally(() => setLoading((prev) => ({ ...prev, [0]: false })))
    }

    const handleSetWinner = (/** @type {string} */ id) => {
        winnerForm.setFieldsValue({ id });
        setModalWinnerOpen(true);
    }

    const columns = [
        {
            title: 'Partai',
            dataIndex: 'partai',
            alias: "jadwal.partai",
            searchable: true,
            width: 100,
            align: "center",
            fixed: "left",
            sorter: () => { },
        },
        {
            title: "Category",
            key: "category",
            render: (/** @type {any} */ _, /** @type {{ kategori: string, gender : string, group : string, kelas : string | null }} */ data) => {
                return (
                    <div className="flex flex-col justify-center items-center">
                        <span className="text-xs">{data.kategori} {data.group}</span>
                        <span className="font-semibold">{data.kelas ? `${data.kelas} ` : ""}{data.gender}</span>
                    </div>
                )
            },
            align: "center",
        },
        {
            title: "Detail",
            key: "details",
            render: (/** @type {any} */ _, /** @type {{ arena : number, pool : number, cualification : number }} */ data) => {
                return (
                    <div className="flex flex-col justify-center items-center space-y-1">
                        <span className="text-xs !px-1 bg-blue-200 rounded-sm">{data.cualification === 1 ? "Penyisihan" : (data.cualification === 2 ? "Semi Final" : "Final")}</span>
                        <div className="flex flex-row justify-center items-center space-x-1">
                            <span className="text-xs !px-1 bg-green-200 rounded-sm">Arena {data.arena}</span>
                            <span className="text-xs !px-1 bg-green-200 rounded-sm">Pool {data.pool}</span>
                        </div>
                    </div>
                )
            },
            align: "center",
        },
        {
            title: "Blue Corner",
            key: "blueCorner",
            render: (/** @type {any} */ _, /** @type {{ blue_athletes: string, contingent_blue : string, winner : string | null, blue_corner : string }} */ data) => {
                return (
                    <div className="flex flex-col justify-center items-center">
                        <span className={`text-xs text-gray-500 ${(data.winner !== null && data.winner !== data.blue_corner) && "bg-yellow-300"}`}>{data.blue_athletes}</span>
                        <span className={`font-semibold ${(data.winner !== null && data.winner !== data.blue_corner) && "bg-yellow-300"}`}>{data.contingent_blue}</span>
                    </div>
                )
            },
            align: "center",
        },
        {
            title: "Red Corner",
            key: "redCorner",
            render: (/** @type {any} */ _, /** @type {{ red_athletes: string, contingent_red : string, winner : string | null, red_corner : string }} */ data) => {
                return (
                    <div className="flex flex-col justify-center items-center">
                        <span className={`text-xs text-gray-500 ${(data.winner !== null && data.winner !== data.red_corner) && "bg-yellow-300"}`}>{data.red_athletes}</span>
                        <span className={`font-semibold ${(data.winner !== null && data.winner !== data.red_corner) && "bg-yellow-300"}`}>{data.contingent_red}</span>
                    </div>
                )
            },
            align: "center",
        },
        {
            title: "Score",
            children: [
                {
                    title: "Blue",
                    key: "score_blue",
                    // dataIndex: "score.blue",
                    align: "center",
                    width: 100,
                    render: (/** @type {any} */ _, /** @type {{ score: { blue: number; }; }} */ data) => data.score?.blue ?? 0,
                },
                {
                    title: "Red",
                    key: "score_red",
                    // dataIndex: "score.red",
                    align: "center",
                    width: 100,
                    render: (/** @type {any} */ _, /** @type {{ score: { red: number; }; }} */ data) => data.score?.red ?? 0,
                }
            ]
        },
        {
            title: "Action",
            key: "action",
            fixed: "right", //
            render: (/** @type {any} */ _, /** @type {{ id: string, blue_corner : string, red_corner : String, }} */ data) => {
                const dMenu = {
                    items: [
                        {
                            key: "edit",
                            label: <div><EditOutlined /> Edit</div>,
                            onClick: () => handleEditData(data.id),
                        },
                        {
                            key: "setWinner",
                            label: <div><TrophyOutlined /> Set Winner</div>,
                            onClick: () => handleSetWinner(data.id),
                        },
                        {
                            key: "delete", label: <div className="text-red-500"><DeleteOutlined /> Delete</div>,
                            onClick: () => {
                                Modal.confirm({
                                    title: "WARNING",
                                    content: "Are you sure want to delete this data?",
                                    centered: true,
                                    // onOk: () => handleDeleteData(data.id),
                                    onOk: () => console.log(data.id),
                                    footer: (_, { OkBtn, CancelBtn }) => (
                                        <>
                                            <CancelBtn />
                                            <OkBtn />
                                        </>
                                    ),
                                });
                            }
                        },
                    ],
                }
                return (
                    <>
                        <Space size={"large"} className="!justify-center">
                            <Dropdown
                                trigger={["click"]}
                                placement="bottom"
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

    const handleApplyModalFilter = (/** @type {{ [s: string]: any; }} */ data) => {
        data["status"] = data["status"] === true ? "1" : "0";
        const formattedPayloads = {
            "jadwal.event_id": data["event_id"],
            "jadwal.kategori_id": data["kategori_id"],
            "jadwal.gender_id": data["gender_id"],
            "jadwal.golongan_id": data["golongan_id"],
            "jadwal.kelas_id": data["kelas_id"],
            "jadwal.cualification": data["cualification"],
            "jadwal.sesi": data["sesi"],
            "jadwal.arena": data["arena"],
            "jadwal.pool": data["pool"],
        }
        const payloads = Object.entries(formattedPayloads).filter(([_, value]) => typeof value !== "undefined").map(([column, value]) => ({ column, value }));
        tableRef.current.filter(payloads);
        setModalFilterOpen(false);
        tableRef.current.resetCheckbox();
        setDisabledExtrasBtn((prev) => ({ ...prev, 2: true, 3: true }));
        settCheckedKeys([]);
        setCheckedRows([]);
        setIsFiltered(payloads.length > 0);
    }

    const getFilterData = (/** @type {{[s : string] : any[]}} */ value) => setFilterData(value);

    const handleCancelModalSchedule = () => {
        setAthleteData([]);
        setDetailSelected({});
        formSchedule.resetFields();
        setModalScheduleOpen(false);
    }

    const handledOkModalSchedule = () => formSchedule.submit();

    const handleSubmitScheduleForm = async (/** @type {{ [s: string]: any; }} */ data) => {
        data["date"] = data["date"] ? dayjs(data["date"].$d).format("YYYY-MM-DD") : undefined;
        console.log({ data });

        setLoading((prev) => ({ ...prev, [0]: true }))
        await scheduleActions.battle.save(data)
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                handleCancelModalSchedule();
                tableRef.current.reload();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [0]: false })))
    }

    const getByDetail = async (/** @type {{[s : string] : any}} */ params) => {
        setLoading((prev) => ({ ...prev, [1]: true }));
        await pesertaActions.getByDetail(params)
            .then((response) => {
                setAthleteData(response.data.map((/** @type {{ name: string; kontingen: string; id: string; }} */ item) => ({
                    label: <div>{item.name} <strong>{`(${item.kontingen})`}</strong></div>,
                    value: item.id,
                })));
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [1]: false })));
    }

    React.useEffect(() => {
        setAthleteData([]);
        const { eventId, kategoriId, genderId, golonganId, kelasId } = detailSelected;
        if (eventId && kategoriId && genderId && golonganId) {
            getByDetail({ eventId, kategoriId, genderId, golonganId, kelasId })
        }
    }, [detailSelected]);

    const handleOkModalWinner = () => winnerForm.submit();

    const handleCancelModalWinner = () => {
        setModalWinnerOpen(false);
        winnerForm.resetFields();
    }

    const handleSubmitWinnerForm = async (/** @type {{ id: string, winBy: number, corner: number }} */ data) => {
        // console.log({ data });
        setLoading((prev) => ({ ...prev, [2]: true }))
        await scheduleActions.battle.setWinner(data)
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                tableRef.current.reload();
                handleCancelModalWinner();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [2]: false })));
    }

    const handleClickReorder = () => {
        setShowTableCheckbox(true);
        setDisabledExtrasBtn({ 0: true, 1: true, 2: true, 3: true });
        setVisibleExtrasBtn({ 0: false, 1: true, 2: true, 3: false });
    }

    const handleClickEditProperties = () => {
        setShowTableCheckbox(true);
        setDisabledExtrasBtn({ 0: true, 1: true, 2: true, 3: true });
        setVisibleExtrasBtn({ 0: false, 1: false, 2: true, 3: true });
    }

    const handleCancelOptions = () => {
        setShowTableCheckbox(false);
        setDisabledExtrasBtn({ 0: false, 1: false, 2: true, 3: true });
        setVisibleExtrasBtn({ 0: true, 1: false, 2: false, 3: false });
        tableRef.current.resetCheckbox();
        settCheckedKeys([]);
        setCheckedRows([]);
    }

    const handleCheckboxChange = (/** @type {React.Key[]} */ checkedKeys, /** @type {any[]} */ checkedRows) => {
        setDisabledExtrasBtn((prev) => ({ ...prev, ...{ 2: checkedKeys.length < 1, 3: checkedKeys.length < 1 } }));
        settCheckedKeys(checkedKeys.map(String));
        setCheckedRows(checkedRows);
    }

    const handleOkModalEditProperties = () => editPropertiesForm.submit();

    const handleCancelModalEditProperties = () => {
        setModalEditPropertiesOpen(false);
        editPropertiesForm.resetFields();
    }

    const handleSubmitEditPropertiesForm = async (/** @type {{ arena: number; date: string; sesi: number; }} */ data) => {

        const { arena, date, sesi } = data;

        const payloads = {
            arena: typeof arena !== "undefined" ? arena : null,
            sesi: typeof sesi !== "undefined" ? sesi : null,
            date: date ? dayjs(date).format("YYYY-MM-DD") : null,
            id: checkedKeys,
        }

        console.log({ data, payloads });

        setLoading((prev) => ({ ...prev, [3]: true }))
        await scheduleActions.all.editProperties(payloads)
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                tableRef.current.resetCheckbox();
                handleCancelModalEditProperties();
                tableRef.current.reload();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [3]: false })));
    }

    const moreFilters = () => {
        return (
            <>
                <Form.Item
                    name={"arena"}
                    rules={[{ required: false }]}
                    label="Arena"
                    className="py-0 !mb-2"
                >
                    <Select
                        placeholder="Select Arena"
                        options={Array.from({ length: 10 }, (_, i) => ({ label: `Arena ${i + 1}`, value: i + 1 }))}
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
                        allowClear
                    />
                </Form.Item>
                <Form.Item
                    name={"cualification"}
                    rules={[{ required: false }]}
                    label="Cualification"
                    className="py-0 !mb-2"
                >
                    <Select
                        allowClear
                        placeholder="Select Cualification"
                        options={[{ label: "Penyisihan", value: 1 }, { label: "Semi Final", value: 2 }, { label: "Final", value: 3 }]}
                    />
                </Form.Item>
                <Form.Item
                    name={"sesi"}
                    rules={[{ required: false }]}
                    label="Session"
                    className="py-0 !mb-2"
                >
                    <Select
                        allowClear
                        placeholder="Select Session"
                        options={[{ label: "Pagi", value: 1 }, { label: "Siang", value: 2 }, { label: "Malam", value: 3 }]}
                    />
                </Form.Item>
                <Form.Item
                    name={"pool"}
                    rules={[{ required: false }]}
                    label="Pool"
                    className="py-0 !mb-2"
                >
                    <Select
                        allowClear
                        placeholder="Select Pool"
                        options={Array.from({ length: 10 }, (_, i) => ({ label: `Pool ${i + 1}`, value: i + 1 }))}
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
                    />
                </Form.Item>
            </>
        )
    }

    const handleMove = (/** @type {"up" | "down"} */ direction) => {
        const data = tableRef.current.getTableData();
        const index = data.findIndex(d => d.id === checkedKeys); // use selectedKey from row selection
        tableRef.current.moveRow(index, direction, checkedKeys);
    };

    const handleSaveOrder = async () => {
        setLoading((prev) => ({ ...prev, [4]: true }));
        await scheduleActions.all.moveOrdering(checkedKeys)
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                tableRef.current.resetCheckbox();
                tableRef.current.reload();
                setDisabledExtrasBtn((prev) => ({ ...prev, [2]: true }));
                settCheckedKeys([]);
                setCheckedRows([]);
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [4]: false })));
    }

    return (
        <>
            {/* Modal Edit Properties */}
            <Modal
                title="Edit Schedule Properties"
                open={modalEditPropertiesOpen}
                loading={loading?.[3] ?? false}
                onOk={handleOkModalEditProperties}
                onCancel={handleCancelModalEditProperties}
                className="!w-2xl"
            >
                <Form
                    name="editPropertiesForm"
                    autoComplete="off"
                    onFinish={handleSubmitEditPropertiesForm}
                    labelCol={{ span: 24 }}
                    className="!space-y-4"
                    form={editPropertiesForm}
                >
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-y-1 md:gap-x-4 md:gap-y-0 my-7">
                        <Form.Item
                            name={"date"}
                            rules={[{ required: false }]}
                            label="Date"
                            className="py-0"
                        >
                            <DatePicker className="!w-full" />
                        </Form.Item>
                        <Form.Item
                            name={"arena"}
                            rules={[{ required: false }]}
                            label="Arena"
                            className="py-0"
                        >
                            <Select
                                placeholder="Select Arena"
                                options={Array.from({ length: 10 }, (_, i) => ({ label: `Arena ${i + 1}`, value: i + 1 }))}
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
                                allowClear
                            />
                        </Form.Item>

                        <Form.Item
                            name={"sesi"}
                            rules={[{ required: false }]}
                            label="Session"
                            className="py-0"
                        >
                            <Select
                                allowClear
                                placeholder="Select Session"
                                options={[{ label: "Pagi", value: 1 }, { label: "Siang", value: 2 }, { label: "Malam", value: 3 }]}
                            />
                        </Form.Item>
                    </div>
                </Form>
            </Modal>
            {/* Modal Edit Properties */}
            {/* Modal Set Winner */}
            <Modal
                title="Set Winner"
                open={modalWinnerOpen}
                loading={loading?.[2] ?? false}
                onOk={handleOkModalWinner}
                onCancel={handleCancelModalWinner}
            >
                <Form
                    name="winnerForm"
                    form={winnerForm}
                    autoComplete="off"
                    onFinish={handleSubmitWinnerForm}
                    labelCol={{ span: 24 }}
                    className="!space-y-4"
                    initialValues={{ winBy: 1 }}
                >
                    <Form.Item
                        name={"id"}
                        rules={[{ required: true }]}
                        className="!hidden"
                    >
                        <Input />
                    </Form.Item>

                    <div className="flex flex-col justify-center my-7 !space-y-4">
                        <div className="flex items-center justify-center">
                            <Form.Item
                                name={"corner"}
                                rules={[{ required: true, message: "Corner should be selected" }]}
                            >
                                <Radio.Group className="!flex !fle-row !space-x-4" optionType="button" buttonStyle="solid" options={[
                                    { label: "Blue Corner", value: 2 },
                                    { label: "Red Corner", value: 1 },
                                    { label: "No Winner", value: 0 },
                                ]} />
                            </Form.Item>
                        </div>

                        <div className="flex justify-center">
                            <Form.Item
                                name={"winBy"}
                                rules={[{ required: true, message: "Win by should be selected" }]}
                                label="Win By"
                                labelCol={{ span: 8 }}
                                className="w-xs"
                            >
                                <Select
                                    options={[
                                        { label: "Nilai", value: 1 },
                                        { label: "Teknik", value: 2 },
                                        { label: "Mutlak", value: 3 },
                                        { label: "WMP", value: 4 },
                                        { label: "Disk", value: 5 },
                                    ]}
                                    placeholder="Win by options"
                                    className="!text-center"
                                />
                            </Form.Item>
                        </div>
                    </div>

                </Form>
            </Modal>
            {/* Modal Set Winner */}
            {/* Modal Schedule */}
            <Modal
                title="Add / Edit Schedule"
                open={modalScheduleOpen}
                onOk={handledOkModalSchedule}
                onCancel={handleCancelModalSchedule}
                closeIcon={null}
                maskClosable={false}
                className="!w-4xl"
                loading={loading?.[0] ?? false}
            >
                <Form
                    form={formSchedule}
                    name="saveScheduleForm"
                    autoComplete="off"
                    onFinish={handleSubmitScheduleForm}
                    labelCol={{ span: 24 }}
                    className="!space-y-4"
                >

                    <Form.Item
                        name={"id"}
                        className="!hidden"
                        rules={formValidator.saveSchedule.id}
                    >
                        <Input />
                    </Form.Item>

                    <Divider orientation="left" orientationMargin={0} className="!text-gray-400 !my-0">Match data</Divider>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-1 md:gap-x-4">
                        <Form.Item
                            name={"partai"}
                            label="Partai"
                            rules={formValidator.saveSchedule.partai}
                            className="py-0"
                        >
                            <Input type="number" placeholder="e.g. 100" min={1} />
                        </Form.Item>
                        <Form.Item
                            name={"date"}
                            rules={formValidator.saveSchedule.date}
                            label="Date"
                            className="py-0"
                        >
                            <DatePicker className="!w-full" />
                        </Form.Item>
                        <Form.Item
                            name={"arena"}
                            rules={formValidator.saveSchedule.arena}
                            label="Arena"
                            className="py-0"
                        >
                            <Select
                                placeholder="Select Arena"
                                options={Array.from({ length: 10 }, (_, i) => ({ label: `Arena ${i + 1}`, value: i + 1 }))}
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
                            />
                        </Form.Item>
                        <Form.Item
                            name={"cualification"}
                            rules={formValidator.saveSchedule.cualification}
                            label="Cualification"
                            className="py-0"
                        >
                            <Select
                                placeholder="Select Cualification"
                                options={[{ label: "Penyisihan", value: 1 }, { label: "Semi Final", value: 2 }, { label: "Final", value: 3 }]}
                            />
                        </Form.Item>
                        <Form.Item
                            name={"eventId"}
                            label="Event"
                            className="py-0"
                            rules={formValidator.saveSchedule.eventId}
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
                                        // @ts-ignore
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={filterData["events"] ?? []}
                                placeholder="Select Event"
                                allowClear
                                onChange={(value) => setDetailSelected((prev) => ({ ...prev, eventId: value }))}
                            />

                        </Form.Item>

                        <Form.Item
                            name={"kategoriId"}
                            label="Category"
                            className="py-0"
                            rules={formValidator.saveSchedule.kategoriId}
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
                                        // @ts-ignore
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={filterData["kategori"] ?? []}
                                placeholder="Select Category"
                                allowClear
                                onChange={(value) => setDetailSelected((prev) => ({ ...prev, kategoriId: value }))}
                            />

                        </Form.Item>

                        <Form.Item
                            name={"genderId"}
                            label="Gender"
                            className="py-0"
                            rules={formValidator.saveSchedule.genderId}
                        >
                            <Select
                                options={filterData["gender"] ?? []}
                                placeholder="Select Gender"
                                allowClear
                                onChange={(value) => setDetailSelected((prev) => ({ ...prev, genderId: value }))}
                            />
                        </Form.Item>

                        <Form.Item
                            name={"golonganId"}
                            label="Group"
                            className="py-0"
                            rules={formValidator.saveSchedule.golonganId}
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
                                        // @ts-ignore
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={filterData["golongan"] ?? []}
                                placeholder="Select Group"
                                allowClear
                                onChange={(value) => setDetailSelected((prev) => ({ ...prev, golonganId: value }))}
                            />
                        </Form.Item>

                        <Form.Item
                            name={"kelasId"}
                            label="Class"
                            className="py-0"
                            rules={formValidator.saveSchedule.kelasId}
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
                                        // @ts-ignore
                                        .toLowerCase()
                                        .includes(input.toLowerCase());
                                }}
                                showSearch
                                options={filterData["kelas"] ?? []}
                                placeholder="Select Class"
                                allowClear
                                onChange={(value) => setDetailSelected((prev) => ({ ...prev, kelasId: value }))}
                            />
                        </Form.Item>
                        <Form.Item
                            name={"sesi"}
                            rules={formValidator.saveSchedule.sesi}
                            label="Session"
                            className="py-0"
                        >
                            <Select
                                placeholder="Select Session"
                                options={[{ label: "Pagi", value: 1 }, { label: "Siang", value: 2 }, { label: "Malam", value: 3 }]}
                            />
                        </Form.Item>
                        <Form.Item
                            name={"pool"}
                            rules={formValidator.saveSchedule.pool}
                            label="Pool"
                            className="py-0"
                        >
                            <Select
                                placeholder="Select Pool"
                                options={Array.from({ length: 10 }, (_, i) => ({ label: `Pool ${i + 1}`, value: i + 1 }))}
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
                            />
                        </Form.Item>
                    </div>

                    <Divider orientation="left" orientationMargin={0} className="!text-gray-400 !my-0">Athletes</Divider>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1 md:gap-x-4">
                        <Form.Item
                            name={"blueCorner"}
                            rules={formValidator.saveSchedule.blueCorner}
                            label="Blue Corner"
                            className="py-0"
                        >
                            <Select
                                loading={loading?.[1] ?? false}
                                options={athleteData}
                                placeholder="Select Athlete"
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
                            />
                        </Form.Item>
                        <Form.Item
                            name={"redCorner"}
                            rules={formValidator.saveSchedule.redCorner}
                            label="Red Corner"
                            className="py-0"
                        >
                            <Select
                                loading={loading?.[1] ?? false}
                                options={athleteData}
                                placeholder="Select Athlete"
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
                            />
                        </Form.Item>
                    </div>

                </Form>
            </Modal>
            {/* Modal Schedule */}
            {/* Modal Filters */}
            <ModalFilters
                addMoreFilters={moreFilters()}
                getFilterData={getFilterData}
                showStatus={false}
                form={filterForm}
                onApply={handleApplyModalFilter}
                modalOpen={modalFilterOpen}
                onClose={() => setModalFilterOpen(false)}
                formChildrenClassName="lg:grid-cols-3"
            // modalClassName="lg:!w-3xl"
            />
            {/* Modal Filters */}
            <DataTable
                apiPath="/schedule/battle/list"
                columns={columns}
                ref={tableRef}
                filterFunction={() => setModalFilterOpen(true)}
                addNewDataButton={<Button disabled={disabledExtrasBtn?.[0] ?? false} icon={<PlusCircleOutlined />} onClick={() => setModalScheduleOpen(true)} color="volcano" variant="solid" className="!font-bold">Add</Button>}
                extra={[
                    {
                        type: "custom", label: "Export", extraType: "dropdown", dropdownItems: [
                            { type: "excel", label: "Excel", icon: <FileExcelOutlined />, exportOptions: { fileNamePrefix: "Schedule" }, key: "exportExcel" },
                            { type: "pdf", label: "PDF", icon: <FilePdfOutlined />, exportOptions: { fileNamePrefix: "Schedule" }, key: "exportPdfs" }
                        ], icon: <ExportOutlined />, disabled: disabledExtrasBtn?.[1] ?? false
                    },
                    {
                        type: "custom", label: <MoreOutlined className="!rotate-90" />, visible: visibleExtrasBtn[0], extraType: "dropdown", btnType: "text", btnVariant: "text", dropdownItems: [
                            { type: "custom", label: "Reorder", icon: <ControlOutlined />, callback: handleClickReorder, key: "reorderFunc" },
                            { type: "custom", label: "Edit Properties", icon: <AppstoreAddOutlined />, callback: handleClickEditProperties, key: "editProps" },
                        ]
                    },
                    {
                        type: "custom", disabled: disabledExtrasBtn?.[2], loading: loading?.[4] ?? false, label: "Reorder", icon: <ControlOutlined />, visible: visibleExtrasBtn[1], extraType: "dropdown", dropdownItems: [
                            { type: "custom", label: "Move Up", icon: <ArrowUpOutlined />, callback: () => handleMove("up"), dropdownOptions: { closeOnClick: false }, key: "moveUp" },
                            { type: "custom", label: "Move Down", icon: <ArrowDownOutlined />, callback: () => handleMove("down"), dropdownOptions: { closeOnClick: false }, key: "moveDown" },
                            { type: "custom", label: "Save", icon: <SaveOutlined />, callback: handleSaveOrder, key: "saveOrder" },
                        ]
                    },
                    {
                        type: "custom", disabled: disabledExtrasBtn?.[3], label: "Edit Properties", icon: <AppstoreAddOutlined />, visible: visibleExtrasBtn[3], callback: () => setModalEditPropertiesOpen(true),
                    },
                    { type: "custom", label: "Cancel", color: "primary", callback: handleCancelOptions, visible: visibleExtrasBtn[2] },
                ]}
                useCheckbox={showTableCheckbox}
                onCheckboxChange={handleCheckboxChange}
                isFiltered={isFiltered}
            />
        </>
    )
}