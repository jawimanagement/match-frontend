import AdminContainer from "@/presentation/components/extends/AdminContainer";
import DataTable, { type DataTableRef } from "@/presentation/components/ui/DataTable";
import ModalFilters from "@/presentation/components/ui/ModalFilters";
import { ExportOutlined, FileExcelOutlined, FilePdfOutlined, SyncOutlined } from "@ant-design/icons";
import { Card, Form, Tag } from "antd";
import React from "react";

export default function MVP() {
    const tableRef = React.useRef<DataTableRef>(null);
    const [filterData, setFilterData] = React.useState({});
    const [modalFilterOpen, setModalFilterOpen] = React.useState(false);
    const [filterForm] = Form.useForm();
    const [isFiltered, setIsFiltered] = React.useState(false);

    const getFilterData = (value: { [s: string]: any[]; }) => setFilterData(value);

    const handleApplyModalFilter = (data: { [s: string]: any; }) => {
        data["status"] = data["status"] === true ? "1" : "0";

        const formattedPayloads = {
            "jadwal.event_id": data["event_id"],
            "jadwal.kategori_id": data["kategori_id"],
            "jadwal.gender_id": data["gender_id"],
            "jadwal.golongan_id": data["golongan_id"],
            "jadwal.kelas_id": data["kelas_id"],
        }

        let payloads = Object.entries(formattedPayloads).filter(([_, value]) => typeof value !== "undefined").map(([column, value]) => ({ column, value }));
        tableRef.current.filter(payloads);
        setModalFilterOpen(false);
        tableRef.current.resetCheckbox();
        setIsFiltered(payloads.length > 0);
    }

    const columns = [
        {
            title: "Category",
            key: "category",
            render: (_: any, data: { kategori: string; gender: string; group: string; kelas: string | null; }) => {
                return (
                    <div className="flex flex-col justify-center items-center">
                        <span className="text-xs">{data.kategori} {data.group}</span>
                        <span className="font-semibold">{data.kelas ? `${data.kelas} ` : ""}{data.gender}</span>
                    </div>
                )
            },
            align: "center",
            width: 200,
        },
        {
            title: "Athlete",
            dataIndex: "pesertaName",
            // align: "center",
            width: 200,

        },
        {
            title: "Contingent",
            dataIndex: "kontingen",
            alias: "event_kontingen.name",
            searchable: true,
            width: 200,
        },
        {
            title: "Next partai",
            key: "athleteNextPartai",
            width: 150,
            render: (_: any, data: { nextPartai: number | null }) => <Tag color={data.nextPartai === null ? "success" : "yellow"}>{data.nextPartai === null ? "Win" : data.nextPartai}</Tag>
        },
        {
            title: "Points",
            key: "points",
            render: (_: any, data: { totalJatuhanScore: number, totalTendanganScore: number, totalPukulanScore: number }) => (
                <div className="flex flex-col">
                    <span>Drop : {data.totalJatuhanScore}</span>
                    <span>Kick : {data.totalTendanganScore}</span>
                    <span>Punch : {data.totalPukulanScore}</span>
                </div>
            ),
            width: 150,
        },
        {
            title: "Penalties",
            key: "points",
            render: (_: any, data: { totalPeringatanScore: number, totalHukumScore: number, totalBinaScore: number }) => (
                <div className="flex flex-col">
                    <span>Warning : {data.totalPeringatanScore}</span>
                    <span>Penalty : {data.totalHukumScore}</span>
                    <span>Bina : {data.totalBinaScore}</span>
                </div>
            ),
            width: 150,
        },
        {
            title: "Total",
            dataIndex: "totalScore",
            align: "center",
            fixed: "right",
            width: 100,
        },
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
                modalClassName="lg:!w-3xl"
            />

            <AdminContainer>
                <Card className="grid grid-cols-1">
                    <DataTable
                        apiPath="/mvp/list"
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
                        showNumbering
                        isFiltered={isFiltered}
                    />
                </Card>
            </AdminContainer>
        </>
    )
}