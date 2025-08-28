import AdminContainer from "@/component/extends/AdminContainer";
import DataTable, { DataTableRef } from "@/component/ui/DataTable";
import ModalFilters from "@/component/ui/ModalFilters";
import dataTableUtils from "@/utils/dataTable";
import { ExportOutlined, FileExcelOutlined, FilePdfOutlined, SyncOutlined } from "@ant-design/icons";
import { Card, Divider, Form, Select, Tag, Tooltip } from "antd";
import React from "react";

export default function Winner() {
    const tableRef = React.useRef<DataTableRef>(null);
    const medalTableRef = React.useRef<DataTableRef>(null);
    const [filterData, setFilterData] = React.useState({});
    const [modalFilterOpen, setModalFilterOpen] = React.useState(false);
    const [filterForm] = Form.useForm();
    const [isFiltered, setIsFiltered] = React.useState(false);

    const getFilterData = (value: { [s: string]: any[]; }) => setFilterData(value);

    const handleApplyModalFilter = (data: { [s: string]: any; }) => {
        data["status"] = data["status"] === true ? "1" : "0";

        const formattedPayloads = {
            "event_detail.event_id": data["event_id"],
            "event_detail.kategori_id": data["kategori_id"],
            "event_detail.gender_id": data["gender_id"],
            "event_detail.golongan_id": data["golongan_id"],
            "event_detail.kelas_id": data["kelas_id"],
            "winner.level": data["level"],
        }

        let payloads = Object.entries(formattedPayloads).filter(([_, value]) => typeof value !== "undefined").map(([column, value]) => ({ column, value }));
        tableRef.current.filter(payloads);

        const medalsPayloads = {
            "event_kontingen.event_id": data["event_id"],
        }

        payloads = Object.entries(medalsPayloads).filter(([_, value]) => typeof value !== "undefined").map(([column, value]) => ({ column, value }));
        medalTableRef.current.filter(payloads);
        setModalFilterOpen(false);
        tableRef.current.resetCheckbox();
        setIsFiltered(payloads.length > 0);
    }

    const columns = [
        {
            title: "Level",
            key: "winnerLevel",
            align: "center",
            render: (_: any, data: { level: 1 | 2 | 3 | 4 }) => dataTableUtils.formatWinner(data.level),
            width: 100,
            // sorter: () => { },
        },
        {
            title: "Category",
            key: "category",
            render: (_: any, data: { kategori: string; gender: string; golongan: string; kelas: string | null; }) => {
                return (
                    <div className="flex flex-col justify-center items-center">
                        <span className="text-xs">{data.kategori} {data.golongan}</span>
                        <span className="font-semibold">{data.kelas ? `${data.kelas} ` : ""}{data.gender}</span>
                    </div>
                )
            },
            align: "center",
        },
        {
            title: "Athletes",
            key: "athletes",
            align: "center",
            render: (_: any, data: { athletes: string[] }) => {
                return (
                    <div className="flex flex-col justify-center items-center">
                        {Array.from(data.athletes).map((item: string, idx: number) => (
                            <span key={idx} className="text-xs">{item}</span>
                        ))}
                    </div>
                )
            }
        },
        {
            title: "Contingent",
            dataIndex: "kontingen",
            alias: "event_kontingen.name",
            searchable: true,
        },
        {
            title: "Status",
            key: "winnerStatus",
            align: "center",
            fixed: "right",
            width: 100,
            render: (_: any, data: { status: 0 | 1 }) => <Tag color={data.status === 0 ? "geekblue" : "success"}>{data.status === 0 ? "Waiting" : "Verified"}</Tag>,
        },
    ];

    const medalColumns = [
        {
            title: "Contingent",
            key: "contingentName",
            alias: "event_kontingen.name",
            searchable: true,
            render: (_: any, data: { requiredCategories: number, minimumAthletesContingent: number, name: string }) => (
                <>
                    {(data.requiredCategories < 1 || data.minimumAthletesContingent < 1) ? <span key={data.name} className="text-red-500">{data.name}{data.requiredCategories < 1 && <>{" "}<Tooltip title="One or more of required categories are not applied">*</Tooltip></>}{data.minimumAthletesContingent < 1 && <>{" "}<Tooltip title="Athletes count are less than minimum athleted">*</Tooltip></>}</span> : data.name}
                </>
            ),
            width: 250,
        },
        {
            title: "Tanding",
            children: [
                {
                    title: "Gold",
                    dataIndex: "tandingGold",
                    width: 100,
                    align: "center",
                },
                {
                    title: "Silver",
                    dataIndex: "tandingSilver",
                    width: 100,
                    align: "center",
                },
                {
                    title: "Bronze",
                    dataIndex: "tandingBronze",
                    width: 100,
                    align: "center",
                },
            ],
        },
        {
            title: "TGR",
            children: [
                {
                    title: "Gold",
                    dataIndex: "tgrGold",
                    width: 100,
                    align: "center",
                },
                {
                    title: "Silver",
                    dataIndex: "tgrSilver",
                    width: 100,
                    align: "center",
                },
                {
                    title: "Bronze",
                    dataIndex: "tgrBronze",
                    width: 100,
                    align: "center",
                },
            ],
        },
        {
            title: "Subtotal",
            children: [
                {
                    title: "Gold",
                    dataIndex: "gold",
                    width: 100,
                    align: "center",
                    fixed: "right",
                },
                {
                    title: "Silver",
                    dataIndex: "silver",
                    width: 100,
                    align: "center",
                    fixed: "right",
                },
                {
                    title: "Bronze",
                    dataIndex: "bronze",
                    width: 100,
                    align: "center",
                    fixed: "right",
                },
                {
                    title: "Total",
                    dataIndex: "total",
                    width: 100,
                    align: "center",
                    fixed: "right"
                },
            ],
        }
    ];

    return (
        <>
            <ModalFilters
                getFilterData={getFilterData}
                showStatus={false}
                form={filterForm}
                onApply={handleApplyModalFilter}
                modalOpen={modalFilterOpen}
                onClose={() => setModalFilterOpen(false)}
                formChildrenClassName="lg:grid-cols-2"
                // modalClassName="lg:!w-3xl"
                addMoreFilters={(
                    <>
                        <Form.Item
                            name={"level"}
                            rules={[{ required: false }]}
                            label="Level"
                            className="py-0 !mb-2"
                        >
                            <Select
                                placeholder="Select Level"
                                allowClear
                                options={[
                                    { label: "I", value: 1 },
                                    { label: "II", value: 2 },
                                    { label: "III", value: 3 },
                                    { label: "IV", value: 4 },
                                ]}
                            />
                        </Form.Item>
                    </>
                )}
            />

            <AdminContainer>
                <Card className="grid grid-cols-1">
                    <Divider orientation="left" orientationMargin={0} className="!text-gray-400">Winners names</Divider>
                    <DataTable
                        apiPath="/winner/list"
                        columns={columns}
                        extra={[
                            {
                                type: "custom", label: "Export", extraType: "dropdown", dropdownItems: [
                                    { type: "excel", label: "Excel", icon: <FileExcelOutlined />, exportOptions: { fileNamePrefix: "Winner" }, key: "exportExcel" },
                                    { type: "pdf", label: "PDF", icon: <FilePdfOutlined />, exportOptions: { fileNamePrefix: "Winner" }, key: "exportPdfs" }
                                ], icon: <ExportOutlined />,
                            },
                            {
                                type: "custom", label: "Reload", extraType: "button", icon: <SyncOutlined />, callback: () => tableRef.current.reload(), key: "reload", color: "green",
                            }
                        ]}
                        ref={tableRef}
                        filterFunction={() => setModalFilterOpen(true)}
                        isFiltered={isFiltered}
                    // showNumbering
                    />
                    <Divider orientation="left" orientationMargin={0} className="!text-gray-400">Medals result</Divider>
                    <DataTable
                        apiPath="/winner/list-medals"
                        columns={medalColumns}
                        extra={[
                            {
                                type: "custom", label: "Export", extraType: "dropdown", dropdownItems: [
                                    // { type: "excel", label: "Excel", icon: <FileExcelOutlined />, exportOptions: { fileNamePrefix: "Winner" }, key: "exportExcel" },
                                    { type: "pdf", label: "PDF", icon: <FilePdfOutlined />, exportOptions: { fileNamePrefix: "Winner" }, key: "exportPdfs" }
                                ], icon: <ExportOutlined />,
                            },
                            {
                                type: "custom", label: "Reload", extraType: "button", icon: <SyncOutlined />, callback: () => medalTableRef.current.reload(), key: "reload", color: "green",
                            }
                        ]}
                        ref={medalTableRef}
                        showNumbering
                    />
                </Card>
            </AdminContainer>
        </>
    )
}