import React from "react";
import DataTable, { type DataTableRef } from "@/presentation/components/ui/DataTable";
import { CloudSyncOutlined, QuestionCircleOutlined } from "@ant-design/icons";
import { Tag, Tooltip } from "antd";
// import { useApp } from "@/presentation/stores/appStore";

interface TableDrawProps {
    filterFunction: () => void;
    tableRef: React.MutableRefObject<DataTableRef | null>;
    drawBtnCallback: () => void;
    onCheckboxChange: (c: React.Key[], k: any[]) => void;
    isPool?: boolean;
    isFiltered?: boolean;
}

export default function TableDraw(props: TableDrawProps) {
    const [btnDrawDisabled, setBtnDrawDisabled] = React.useState(true);
    const [selectedAthletes, setSelectedAthletes] = React.useState([]);
    const tableFetchCallback = () => setBtnDrawDisabled(true);
    // const { setNotifier } = useApp();

    React.useEffect(() => {
        if (selectedAthletes.length > 0) setBtnDrawDisabled(false);
        if (selectedAthletes.length < 1) setBtnDrawDisabled(true);
    }, [selectedAthletes]);

    const getCheckedCells = (c: React.Key[], k: any[]) => {
        props.onCheckboxChange(c, k);
        setSelectedAthletes(k);
    };

    const columns = [
        {
            title: 'Athletes',
            dataIndex: 'athletes',
            searchable: false,
            render: (/** @type {string} */ value, /** @type {Object} */ data) => {
                // 0 = less, 2 = over
                return (
                    <>
                        {data.group_count !== 1 ? <span className="text-red-500">{value} {<Tooltip title={data.group_count === 0 ? "This athletes's Team Members count are currently less than expected" : "This athletes's Team Members count are currently more than expected"}><QuestionCircleOutlined className="!text-gray-600 !text-xs" /></Tooltip>}</span> : value}
                    </>
                )
            },
        },
        {
            title: 'Contingent',
            dataIndex: 'contingent',
            alias: "event_kontingen.name",
            searchable: true,
            sorter: () => { },
        },
        {
            title: 'Category',
            dataIndex: 'category',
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
            dataIndex: 'group',
            alias: "golongan.name",
            searchable: true,
            width: 100,
        },
        {
            title: 'Class',
            dataIndex: 'class',
            alias: "kelas_tdg.name",
            searchable: true,
            width: 100,
            render: (/** @type {string | null} */ value) => value === null ? "-" : value,
        },
        {
            title: 'Status',
            dataIndex: 'status',
            searchable: false,
            fixed: "right",
            render: (value: number) => <Tag color={value === 0 ? "volcano" : "green"}>{value === 0 ? "Disk" : "Active"}</Tag>,
            width: 100,
        },
        // {
        //     title: "Action",
        //     key: "action",
        //     fixed: "right", //
        //     render: (_, data) => {
        //         const dMenu = {
        //             items: [
        //                 {
        //                     key: "deleteData", label: <div
        //                         onClick={() => {
        //                             // Modal.confirm({
        //                             //     title: "WARNING",
        //                             //     content: "Are you sure want to delete this data?",
        //                             //     centered: true,
        //                             //     onOk: () => handleDeleteData(data.id as string),
        //                             //     footer: (_, { OkBtn, CancelBtn }) => (
        //                             //         <>
        //                             //             <CancelBtn />
        //                             //             <OkBtn />
        //                             //         </>
        //                             //     ),
        //                             //     getContainer: () => document.getElementsByTagName("body")[0],
        //                             // });
        //                             console.log({ asu: true })
        //                         }}
        //                     ><UsergroupAddOutlined /> Update Team Members</div>
        //                 },
        //             ],
        //         }
        //         return (
        //             <>
        //                 <Space size={"large"} className="!justify-center">
        //                     <Dropdown
        //                         trigger={["click"]}
        //                         placement="bottomLeft"
        //                         menu={dMenu}
        //                     >
        //                         <Button variant="text" type="text" color="default">
        //                             <MoreOutlined className="!rotate-90" />
        //                         </Button>
        //                     </Dropdown>
        //                 </Space>
        //             </>
        //         )
        //     },
        //     width: 100,
        // }
    ];

    return (
        <DataTable
            useCheckbox
            defaultPageSize={4}
            pageSizeOptions={[4, 10, 25, 50, 100]}
            ref={props.tableRef}
            showNumbering
            columns={columns}
            apiPath={props.isPool ? "draw/pool/list" : "draw/battle/list"}
            filterFunction={props.filterFunction}
            extra={[{ type: "custom", color: "volcano", label: "Draw", disabled: btnDrawDisabled, callback: props.drawBtnCallback, icon: <CloudSyncOutlined /> }]}
            onCheckboxChange={getCheckedCells}
            fetchCallback={tableFetchCallback}
            isFiltered={props.isFiltered ?? false}
        />
    )
}