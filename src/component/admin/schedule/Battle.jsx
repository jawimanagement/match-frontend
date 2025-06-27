import pesertaActions from "@/api/action/admin/peserta";
import scheduleActions from "@/api/action/admin/schedule";
import DataTable from "@/component/ui/DataTable";
import ModalFilters from "@/component/ui/ModalFilters";
import { useApp } from "@/hooks/appStore";
import formValidator from "@/models/utils";
import { DeleteOutlined, ExportOutlined, FileExcelOutlined, FilePdfOutlined, MoreOutlined, PlusCircleOutlined } from "@ant-design/icons";
import { Button, DatePicker, Divider, Dropdown, Form, Input, Modal, Select, Space, Tag } from "antd";
import dayjs from "dayjs";
import React from "react";

export default function BattleSchedule() {
    const { setNotifier } = useApp();
    const [modalFilterOpen, setModalFilterOpen] = React.useState(false);
    const [modalScheduleOpen, setModalScheduleOpen] = React.useState(false);
    const [formSchedule] = Form.useForm();
    const [filterForm] = Form.useForm();
    const [filterData, setFilterData] = React.useState({});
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
    const columns = [
        {
            title: 'Partai',
            dataIndex: 'partai',
            alias: "jadwal.partai",
            searchable: true,
            width: 100,
            align: "center",
            fixed: "left",
        },
        {
            title: "Category",
            key: "details",
            render: (/** @type {any} */ _, /** @type {{ kategori: string, gender : string, group : string, kelas : string | null }} */ data) => {
                return (
                    <div className="flex flex-col">
                        <span>{data.kategori} {data.group}</span>
                        <span>{data.gender}{data.kelas ? ` ${data.kelas}` : ""}</span>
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
                        <span className={`!p-1 text-xs text-gray-500 ${(data.winner !== null && data.winner !== data.red_corner) && "bg-yellow-300"}`}>{data.red_athletes}</span>
                        <span className={`!p-1 font-semibold ${(data.winner !== null && data.winner !== data.red_corner) && "bg-yellow-300"}`}>{data.contingent_red}</span>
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
            render: (/** @type {any} */ _, /** @type {{ id: string; }} */ data) => {
                const dMenu = {
                    items: [
                        {
                            key: "delete", label: <div onClick={() => {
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
                                    getContainer: () => document.getElementsByTagName("body")[0],
                                });
                                console.log({ asu: true })
                            }} className="text-red-500"><DeleteOutlined /> Delete</div>
                        },
                    ],
                }
                return (
                    <>
                        <Space size={"large"} className="!justify-center">
                            <Dropdown
                                trigger={["click"]}
                                placement="bottomLeft"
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
        }
        const payloads = Object.entries(formattedPayloads).filter(([_, value]) => typeof value !== "undefined").map(([column, value]) => ({ column, value }));
        tableRef.current.filter(payloads);
        setModalFilterOpen(false);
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
                    label: `${item.name} (${item.kontingen})`,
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
    }, [detailSelected])

    return (
        <>
            {/* Modal Schedule */}
            <Modal
                title="Add / Edit Schedule"
                open={modalScheduleOpen}
                onOk={handledOkModalSchedule}
                onCancel={handleCancelModalSchedule}
                closeIcon={null}
                maskClosable={false}
                className="!w-4xl"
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
            <ModalFilters getFilterData={getFilterData} showStatus={false} form={filterForm} onApply={handleApplyModalFilter} modalOpen={modalFilterOpen} onClose={() => setModalFilterOpen(false)} />
            {/* Modal Filters */}
            <DataTable
                apiPath="/schedule/battle/list"
                columns={columns}
                ref={tableRef}
                filterFunction={() => setModalFilterOpen(true)}
                addNewDataButton={<Button icon={<PlusCircleOutlined />} onClick={() => setModalScheduleOpen(true)} color="volcano" variant="solid" className="!font-bold">Add</Button>}
                extra={[
                    { type: "custom", label: "Export", extraType: "dropdown", dropdownItems: [{ type: "excel", label: "Excel", icon: <FileExcelOutlined />, exportOptions: { fileNamePrefix: "Schedule" } }, { type: "pdf", label: "PDF", icon: <FilePdfOutlined />, exportOptions: { fileNamePrefix: "Schedule" } }], icon: <ExportOutlined />, disabled: false }
                ]}
            />
        </>
    )
}