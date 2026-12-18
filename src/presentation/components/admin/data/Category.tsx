import eventDetailActions from "@/application/actions/admin/weight";
import DataTable from "@/presentation/components/ui/DataTable";
import ModalFilters from "@/presentation/components/ui/ModalFilters";
import { useApp } from "@/presentation/stores/appStore";
import { AppstoreAddOutlined, ClockCircleOutlined, EditOutlined, ExportOutlined, FileExcelOutlined, FilePdfOutlined, MoreOutlined } from "@ant-design/icons";
import { Button, Dropdown, Form, Input, Modal, Radio, Space } from "antd";
import React from "react";

export default function Category() {
    const { setNotifier } = useApp();
    const [modalFilterOpen, setModalFilterOpen] = React.useState(false);
    const [showTableCheckbox, setShowTableCheckbox] = React.useState(false);
    /** @type {[string[], (value : string[]) => void]} */
    const [checkedKeys, settCheckedKeys] = React.useState([]);
    const [visibleExtrasBtn, setVisibleExtrasBtn] = React.useState({ 0: true, 1: false, 2: false, 3: false });
    const [disabledExtrasBtn, setDisabledExtrasBtn] = React.useState({ 0: false, 1: false, 2: true, 3: true });
    const [modalEditPropertiesOpen, setModalEditPropertiesOpen] = React.useState(false);
    const [filterData, setFilterData] = React.useState({});
    /** @type {React.MutableRefObject<import("@/presentation/components/ui/DataTable").DataTableRef | null>} */
    const tableRef = React.useRef(null);
    const [loading, setLoading] = React.useState({});
    const [editPropertiesForm] = Form.useForm();
    const [filterForm] = Form.useForm();
    const [isFiltered, setIsFiltered] = React.useState(false);

    const handleEditData = (/** @type {string} */ id) => {
        console.log({ id });
    }

    const getFilterData = (/** @type {{[s : string] : any[]}} */ value) => setFilterData(value);

    const columns = [
        {
            title: 'Category',
            dataIndex: 'kategori',
            alias: "kategori.name",
            searchable: true,
            align: "center",
            // width: 100,
            // sorter: () => { },
        },
        {
            title: 'Gender',
            dataIndex: 'gender',
            alias: "gender.alias",
            searchable: true,
            align: "center",
            // width: 100,
            sorter: () => { },
        },
        {
            title: 'Group',
            dataIndex: 'golongan',
            alias: "golongan.name",
            searchable: true,
            align: "center",
            // width: 100,
            sorter: () => { },
        },
        {
            title: 'Class',
            dataIndex: 'kelas',
            alias: "kelas_tdg.name",
            searchable: true,
            width: 100,
            align: "center",
            render: (/** @type {string | null} */ value) => value === null ? "-" : value,
            sorter: () => { },
        },
        {
            title: 'Duration',
            key: 'duration',
            // width: 100,
            align: "center",
            render: (/** @type {any} */ _,/** @type {{ min: number, sec : number, max_babak : number | null }} */ data) => {
                return (
                    <div className="flex flex-col justify-center items-center space-y-1">
                        {data.max_babak && (
                            <span className="text-xs !px-1 bg-green-200 rounded-sm">{data.max_babak} Round</span>
                        )}
                        <span className="text-xs !px-1 bg-green-200 rounded-sm">Time : {data.min.toString().padStart(2, "0")}:{data.sec.toString().padStart(2, "0")}</span>
                    </div>
                )
            }
        },
        {
            title: 'Athlete',
            dataIndex: 'athlete_count',
            width: 100,
            align: "center",
        },
        {
            title: "Action",
            key: "action",
            fixed: "right", //
            render: (/** @type {any} */ _, /** @type {{ id: string; }} */ data) => {
                const dMenu = {
                    items: [
                        { key: "edit", label: <div onClick={() => handleEditData(data.id)}><EditOutlined /> Edit</div> },
                        // {
                        //     key: "delete", label: <div onClick={() => {
                        //         Modal.confirm({
                        //             title: "WARNING",
                        //             content: "Anda yakin ingin menghapus data ini?",
                        //             centered: true,
                        //             onOk: () => handleDeleteData(data.id),
                        //             footer: (_, { OkBtn, CancelBtn }) => (
                        //                 <>
                        //                     <CancelBtn />
                        //                     <OkBtn />
                        //                 </>
                        //             )
                        //         })
                        //     }} className="text-red-500"><DeleteOutlined /> Delete</div>
                        // },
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

    const handleCheckboxChange = (/** @type {React.Key[]} */ checkedKeys, /** @type {any[]} */ checkedRows) => {
        setDisabledExtrasBtn((prev) => ({ ...prev, ...{ 2: checkedKeys.length < 1, 3: checkedKeys.length < 1 } }));
        settCheckedKeys(checkedKeys.map(String));
        // setCheckedRows(checkedRows);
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
        // setCheckedRows([]);
    }

    const handleCancelModalEditProperties = () => {
        setModalEditPropertiesOpen(false);
        editPropertiesForm.resetFields();
    }

    const handleOkModalEditProperties = () => editPropertiesForm.submit();

    const handleSubmitEditPropertiesForm = async (/** @type {{ round: number | undefined, min: string | undefined, sec: string | undefined }} */ data) => {
        const { round, min, sec } = data;
        const payloads = {
            round: round ?? null,
            min: min ?? null,
            sec: sec ?? null,
            id: checkedKeys,
        }
        console.log({ data, payloads });
        setLoading((prev) => ({ ...prev, [0]: true }))
        await eventDetailActions.editPorperties(payloads)
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                tableRef.current.resetCheckbox();
                tableRef.current.reload();
                handleCancelModalEditProperties();
                settCheckedKeys([]);
                setDisabledExtrasBtn((prev) => ({ ...prev, [3]: true }));
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [0]: false })))
    }

    const handleApplyModalFilter = (/** @type {{ [s: string]: any; }} */ data) => {
        data["status"] = data["status"] === true ? "1" : "0";
        const formattedPayloads = {
            "event_detail.event_id": data["event_id"],
            "event_detail.kategori_id": data["kategori_id"],
            "event_detail.gender_id": data["gender_id"],
            "event_detail.golongan_id": data["golongan_id"],
            "event_detail.kelas_id": data["kelas_id"],
        }
        const payloads = Object.entries(formattedPayloads).filter(([_, value]) => typeof value !== "undefined").map(([column, value]) => ({ column, value }));
        tableRef.current.filter(payloads);
        setModalFilterOpen(false);
        tableRef.current.resetCheckbox();
        setDisabledExtrasBtn((prev) => ({ ...prev, 2: true, 3: true }));
        settCheckedKeys([]);
        setIsFiltered(payloads.length > 0);
    }

    return (
        <>
            {/* Modal Edit Property */}
            <Modal
                title="Edit Property"
                open={modalEditPropertiesOpen}
                loading={loading?.[3] ?? false}
                onOk={handleOkModalEditProperties}
                onCancel={handleCancelModalEditProperties}
                className="!w-xl"
            >
                <Form
                    name="editPropertiesForm"
                    autoComplete="off"
                    onFinish={handleSubmitEditPropertiesForm}
                    labelCol={{ span: 24 }}
                    className="!space-y-4"
                    form={editPropertiesForm}
                >
                    <div className="flex flex-col justify-center my-5 !space-y-4">
                        <div className="flex items-center justify-center">
                            <Form.Item
                                name={"round"}
                                rules={[{ required: false }]}
                            >
                                <Radio.Group className="!flex !fle-row !space-x-4" optionType="button" buttonStyle="solid" options={[
                                    { label: "1 Round", value: 1 },
                                    { label: "2 Round", value: 2 },
                                    { label: "3 Round", value: 3 },
                                ]} />
                            </Form.Item>
                        </div>
                        <div className="flex flex-row !space-x-4 !justify-center !items-center mx-10 md:mx-40">
                            <Form.Item
                                name={"min"}
                                rules={[{ required: false }]}
                                className="!w-full"
                            >
                                <Input suffix={"Min"} placeholder="0" type="number" min={1} max={3} />
                            </Form.Item>
                            <Form.Item
                                name={"sec"}
                                rules={[{ required: false }]}
                                className="!w-full"
                            >
                                <Input suffix={"Sec"} placeholder="0" type="number" min={0} max={30} />
                            </Form.Item>
                        </div>
                    </div>
                </Form>
            </Modal>
            {/* Modal Edit Property */}
            {/* Modal Filter */}
            <ModalFilters
                getFilterData={getFilterData}
                showStatus={false}
                form={filterForm}
                onApply={handleApplyModalFilter}
                modalOpen={modalFilterOpen}
                onClose={() => setModalFilterOpen(false)}
                formChildrenClassName="lg:grid-cols-3"
            // modalClassName="lg:!w-3xl"
            />
            {/* Modal Filter */}
            <DataTable
                apiPath="/weight/list"
                columns={columns}
                showNumbering
                extra={[
                    {
                        type: "custom", label: "Export", extraType: "dropdown", dropdownItems: [
                            { type: "excel", label: "Excel", icon: <FileExcelOutlined />, exportOptions: { fileNamePrefix: "Schedule" }, key: "exportExcel" },
                            { type: "pdf", label: "PDF", icon: <FilePdfOutlined />, exportOptions: { fileNamePrefix: "Schedule" }, key: "exportPdfs" }
                        ], icon: <ExportOutlined />, disabled: disabledExtrasBtn?.[1] ?? false
                    },
                    {
                        type: "custom", label: <MoreOutlined className="!rotate-90" />, visible: visibleExtrasBtn[0], extraType: "dropdown", btnType: "text", btnVariant: "text", dropdownItems: [
                            // { type: "custom", label: "Reorder", icon: <ControlOutlined />, callback: handleClickReorder, key: "reorderFunc" },
                            { type: "custom", label: "Edit Properties", icon: <AppstoreAddOutlined />, callback: handleClickEditProperties, key: "editProps" },
                        ]
                    },
                    {
                        type: "custom", disabled: disabledExtrasBtn?.[3], label: "Edit Properties", icon: <AppstoreAddOutlined />, visible: visibleExtrasBtn[3], callback: () => setModalEditPropertiesOpen(true),
                    },
                    { type: "custom", label: "Cancel", color: "primary", callback: handleCancelOptions, visible: visibleExtrasBtn[2] },

                ]}
                onCheckboxChange={handleCheckboxChange}
                useCheckbox={showTableCheckbox}
                ref={tableRef}
                filterFunction={() => setModalFilterOpen(true)}
                isFiltered={isFiltered}
            />
        </>
    )
}