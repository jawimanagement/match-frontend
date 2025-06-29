import React, { useState, useEffect, forwardRef, useImperativeHandle, useRef } from 'react';
import { Table, Input, Button, Select, Flex, Skeleton, Dropdown } from 'antd';
import { useApp } from '@/hooks/appStore';
import { ColumnsType, TableProps } from 'antd/es/table';
import { FilterFilled, MinusCircleOutlined, PlusCircleOutlined, SyncOutlined } from '@ant-design/icons';
import getAdminApiInstance from '@/api/admin.apiClient';
import { useLocation } from 'react-router-dom';
import { randomLetter } from '@/utils/globals';
import dataTableUtils from '@/utils/dataTable';

const LoadingTable = ({ columns, rows = 10 }: { columns: any[], rows: number }) => {
    // Create dummy data with 'key' required by Ant Design Table
    const dataSource = Array.from({ length: rows }, (_, index) => ({
        key: index,
    }));

    const skeletonColumns = columns.map(item => ({
        ...item,
        render: () => <Skeleton.Button active className="!w-full !h-[20px]" />,
    }));

    return (
        <Table
            columns={skeletonColumns}
            dataSource={dataSource}
            pagination={false}
        />
    );
};

interface ExtrasProps {
    type: "excel" | "pdf" | "custom";
    color?: "primary" | "default" | "danger" | "blue" | "purple" | "cyan" | "green" | "magenta" | "pink" | "red" | "orange" | "yellow" | "volcano" | "geekblue" | "lime" | "gold" | undefined;
    label?: React.ReactNode;
    callback?: () => void | Promise<any>;
    loading?: boolean;
    disabled?: boolean;
    icon?: React.ReactNode;
    extraType?: "button" | "dropdown";
    dropdownItems?: ExtrasProps[];
    exportFormat?: { column: string, format: any[][] }[];
    exportOptions?: { fileNamePrefix: string };
    visible?: boolean;
    btnVariant?: "link" | "dashed" | "text" | "solid" | "outlined" | "filled";
    btnType?: "link" | "dashed" | "primary" | "default" | "text";
}

type DataTableProps = {
    apiPath: string;
    columns: any[];
    defaultPageSize?: number;
    addNewDataButton?: React.ReactNode | null;
    extra?: ExtrasProps[];
    scroll?: boolean;
    afterFirstLoad?: () => Promise<any> | undefined;
    showNumbering?: boolean;
    numberingTitle?: string;
    expandable?: boolean;
    expandOptions?: {
        apiCall: (params?: any) => Promise<any>,
    },
    filterFunction?: () => void;
    useCheckbox?: boolean;
    pageSizeOptions?: number[];
    onCheckboxChange?: (checkedKeys: React.Key[], checkedRows: any[]) => any;
    fetchCallback?: () => void;
}

export type DataTableRef = {
    reload: () => void;
    filter: (value: { column: string; value: string }[]) => void;
    resetCheckbox: () => void;
};

type DataTablePayloads = {
    limit: number;
    offset: number;
    columns: { name: string, searchable: boolean, sortable: boolean, sortDir: "" | "asc" | "desc" }[];
    search: {
        column: string;
        value: string;
    },
    filter?: {
        column: string;
        value: string;
    }[]
}

const DataTable = forwardRef<DataTableRef, DataTableProps>(({ apiPath, columns, defaultPageSize = 10, addNewDataButton = null, extra = [], scroll = true, afterFirstLoad, showNumbering = false, numberingTitle = "No", expandable = false, expandOptions, filterFunction, useCheckbox = false, pageSizeOptions = [10, 25, 50, 100], onCheckboxChange, fetchCallback }, ref) => {
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [pagination, setPagination] = useState({ current: 1, pageSize: defaultPageSize, total: 0, pageSizeOptions: pageSizeOptions });
    const [filters, setFilters] = useState<Object>({});
    const [searchText, setSearchText] = useState('');
    const [pinnedRows, setPinnedRows] = useState<any[]>([]);
    const [expandedRowData, setExpandedRowData] = useState<{ [key: string]: any }>({});
    const [loadingRows, setLoadingRows] = useState<{ [key: string]: boolean }>({});
    const [cols, setCols] = useState<ColumnsType>([]);
    const tableRef = React.useRef(null);
    const [searchFilter, setSearchFilter] = useState<string>("");
    const [payloads, seetPayloads] = useState<DataTablePayloads>({
        limit: defaultPageSize,
        offset: 0,
        columns: [
            { name: "", searchable: false, sortable: false, sortDir: "" },
        ],
        search: {
            value: "",
            column: "",
        }
    });

    const [checkedKeys, setCheckedKeys] = React.useState<React.Key[]>([]);
    const [checkedRows, setCheckedRows] = React.useState<any[]>([]);

    const location = useLocation();

    const setNotifier = useApp((state) => state.setNotifier);

    useEffect(() => {
        setCols(columns);
        seetPayloads(() => {
            const newPayloads = { ...payloads };
            newPayloads.columns = columns.map(item => {
                return { name: item?.alias || item.dataIndex, searchable: item?.searchable ? true : false, sortable: item?.sorter ? true : false, sortDir: "" }
            })
            return newPayloads;
        });
    }, [cols]);

    const setExpandedRow = (record: any[], id: string) => {

        record = record.map(item => {
            const newRecord = { ...item };
            if (newRecord.child > 0) {
                newRecord["children"] = [];
            }
            return newRecord;
        });

        const update = (items: any[]): any[] =>
            items.map((item) => {
                if (item.id === id) {
                    return {
                        ...item,
                        children: record,
                    };
                }

                if (Array.isArray(item.children) && item.children.length > 0) {
                    return {
                        ...item,
                        children: update(item.children),
                    };
                }

                return item;
            });

        const newData = update(data);
        setData(newData);
    };

    const handleExpand = async (expanded: boolean, record: any) => {
        if (expanded && !expandedRowData[record.id]) {
            setLoadingRows(prev => ({ ...prev, [record.id]: true }));

            try {
                // Simulate an API call
                const response = await expandOptions?.apiCall(record);
                setExpandedRow(response, record.id);
                setExpandedRowData(prev => ({ ...prev, [record.id]: response.data }));
            } catch (error: any) {
                setNotifier({ type: "error", description: error?.message });
            } finally {
                setLoadingRows(prev => ({ ...prev, [record.id]: false }));
            }
        } else {
            setExpandedRow([], record.id);
        }
    };

    /** Should changed to axios ways */
    const fetchData = async (pylds: DataTablePayloads) => {
        setLoading(true);
        const api = await getAdminApiInstance();
        try {
            const response = await api.post(apiPath, pylds);

            let result = Array.from(response.data.data.list).map((item: any, index) => ({
                ...item,
                no: pylds.offset + (index + 1),
            }));

            if (expandable === true) {
                result = result.map(item => {
                    const newData = { ...item };

                    if (newData?.child > 0) {
                        newData["children"] = [];
                    }

                    return newData;
                });
            }

            console.log({ result: result, payloads: pylds });
            setData(result);

            /** should has something like total, totalFiltered */
            setPagination((prev) => ({ ...prev, total: response.data.data.total }));

            if (fetchCallback && typeof fetchCallback === "function") fetchCallback();

            setCheckedKeys([]);
            setCheckedRows([]);
        } catch (error: any) {
            console.log({ error: error });
            setNotifier({ type: "error", description: error?.message || error });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        seetPayloads(prev => ({
            ...prev,
            search: {
                ...prev?.search,
                column: searchFilter,
                value: searchText,
            }
        }));

        // fetchData();
    }, [searchFilter, searchText]);

    useEffect(() => {

        setLoading(true);

        const initialPayload: DataTablePayloads = {
            ...payloads,
            offset: (pagination.current - 1) * pagination.pageSize,
            limit: pagination.pageSize,
            search: {
                column: searchFilter,
                value: searchText,
            },
            columns: columns.map((item: {
                dataIndex?: string;
                searchable?: boolean;
                sorter?: boolean;
                alias?: string;
            }) => ({
                name: item?.alias || item?.dataIndex,
                searchable: item?.searchable ?? false,
                sortable: item?.sorter ? true : false,
                sortDir: "",
            })),
        } as const;

        seetPayloads(initialPayload);

        const fetch = async () => {
            await fetchData(initialPayload)
                .finally(() => {
                    if (typeof afterFirstLoad === "function") {
                        afterFirstLoad();
                    }
                });
        }

        fetch();

    }, [location.pathname]);

    const handleSearch = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
            event.preventDefault();
            const updatedPayload = {
                ...payloads,
                search: {
                    column: searchFilter,
                    value: searchText,
                },
                offset: 0,
            };

            fetchData(updatedPayload);
            setFilters({ ...filters, search: event.currentTarget.value });
            seetPayloads(updatedPayload);
            setPagination((prev) => ({ ...prev, current: 1 }));
        }
    };

    const handleTableChange = (pg: any, filters: any, sort: any) => {

        const updatedPayload: DataTablePayloads = {
            ...payloads,
            limit: pg.pageSize,
            offset: (pg.current - 1) * pg.pageSize,
            columns: payloads.columns.map(item => ({
                ...item,
                sortDir: sort.field && item.sortable && (item.name === sort.field || item.name === sort.column?.alias)
                    ? (sort.order === "descend"
                        ? "desc"
                        : sort.order === "ascend"
                            ? "asc"
                            : "")
                    : "",
            })) ?? [],
        };
        console.log({ sort, updatedPayload });

        setPagination({ ...pagination, current: pg.current, pageSize: pg.pageSize });
        seetPayloads(updatedPayload);
        fetchData(updatedPayload); // use latest payload
    };

    const payloadsRef = useRef(payloads);

    useEffect(() => {
        payloadsRef.current = payloads;
    }, [payloads]);

    useImperativeHandle(ref, () => ({
        reload: () => {
            fetchData(payloadsRef.current);
        },
        filter: (value: { column: string, value: string }[]) => {
            const newPayloads: DataTablePayloads = { ...payloads, filter: value, offset: 0 };
            setPagination((prev) => ({ ...prev, current: 1 }));
            seetPayloads(newPayloads);
            fetchData(newPayloads);
        },
        resetCheckbox: () => {
            setCheckedKeys([]);
            setCheckedRows([]);
        }
    }));

    const filteredData = data.filter((item) => {
        return Object.keys(filters).every((key) => {
            if (key === 'search') {
                // return item.name.toLowerCase().includes(searchText.toLowerCase());
                // console.log({ item: item })
            }
            return true;
        });
    });

    const numberingColumn = showNumbering === true ? [{
        title: numberingTitle,
        dataIndex: 'no',
        searchable: false,
        width: 100,
        align: "center",
    }] : [];

    const columnItems = [...numberingColumn, ...columns].map(item => ({
        ...item,
        // width: item?.width ? (isMobile ? item?.width + 15 : item.width) : (isMobile ? 100 : 20),
        align: item?.align ?? (item.key === "action" || item.dataIndex === "no" ? "center" : "auto"),
    }));

    const pinnedData = filteredData.filter((item) => pinnedRows.includes(item.key));
    const unpinnedData = filteredData.filter((item) => !pinnedRows.includes(item.key));

    return (
        <Flex key={randomLetter()} className='!flex-col !p-2'>
            <Flex key={randomLetter()} className="flex flex-col lg:!flex-row !justify-between !space-y-2 !space-x-2 my-2">

                <div key={randomLetter()} className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {addNewDataButton}
                    {extra.map(item => {
                        const { visible } = item;
                        const show = typeof visible === "undefined" ? true : visible;
                        return (
                            (item.type === "custom" && show) ? (
                                <>
                                    {item?.extraType === "dropdown" ? (
                                        <Dropdown
                                            placement='bottom'
                                            trigger={["click"]}
                                            key={randomLetter()}
                                            menu={{
                                                items: item?.dropdownItems?.map((dropdownItem: ExtrasProps) => ({
                                                    key: randomLetter(),
                                                    label: dropdownItem.label ?? dropdownItem.type.toUpperCase(),
                                                    icon: dropdownItem?.icon ?? null,
                                                    onClick: dropdownItem?.callback && typeof dropdownItem.callback === "function" ? dropdownItem.callback : (dropdownItem.type === "excel" ? async () => await dataTableUtils.exportToExcel(columnItems, data.map(item => {
                                                        const overrides = {};

                                                        if (Array.isArray(dropdownItem?.exportFormat)) {
                                                            dropdownItem.exportFormat.forEach(({ column, format }) => {
                                                                const value = item[column];
                                                                const mapFrom = format[0];
                                                                const mapTo = format[1];
                                                                const idx = mapFrom.indexOf(value);

                                                                if (idx !== -1) {
                                                                    overrides[column] = mapTo[idx];
                                                                }
                                                            });
                                                        }

                                                        return {
                                                            ...item,
                                                            ...overrides,
                                                        };
                                                    }), `${dropdownItem?.exportOptions?.fileNamePrefix ? `${dropdownItem?.exportOptions?.fileNamePrefix}_` : ""}${new Date().toString()}`) : async () => await dataTableUtils.exportToPDF(columnItems, data.map(item => {
                                                        const overrides = {};

                                                        if (Array.isArray(dropdownItem?.exportFormat)) {
                                                            dropdownItem.exportFormat.forEach(({ column, format }) => {
                                                                const value = item[column];
                                                                const mapFrom = format[0];
                                                                const mapTo = format[1];
                                                                const idx = mapFrom.indexOf(value);

                                                                if (idx !== -1) {
                                                                    overrides[column] = mapTo[idx];
                                                                }
                                                            });
                                                        }

                                                        return {
                                                            ...item,
                                                            ...overrides,
                                                        };
                                                    }), `${dropdownItem?.exportOptions?.fileNamePrefix ? `${dropdownItem?.exportOptions?.fileNamePrefix}_` : ""}${new Date().toString()}`)),
                                                    disabled: dropdownItem?.disabled ?? false,
                                                    loading: dropdownItem?.loading ?? false,
                                                    color: dropdownItem?.color ?? "default",
                                                }))
                                            }}
                                        >
                                            <Button disabled={item?.disabled ?? false} icon={item?.icon ?? null} loading={item?.loading ?? false} key={randomLetter()} color={item?.color ?? "default"} onClick={item?.callback} className="font-bold cursor-pointer" variant={item.btnVariant ?? "solid"} type={item.btnType ?? "default"}>{item.label ?? item.type.toUpperCase()}</Button>
                                        </Dropdown>
                                    ) : (
                                        <Button disabled={item?.disabled ?? false} icon={item?.icon ?? null} loading={item?.loading ?? false} key={randomLetter()} color={item?.color ?? "default"} onClick={item?.callback} className="font-bold cursor-pointer" variant={item.btnVariant ?? "solid"} type={item.btnType ?? "default"}>{item.label ?? item.type.toUpperCase()}</Button>
                                    )}
                                </>
                            ) : (
                                <>
                                    {show && (
                                        <>
                                            {item.extraType === "dropdown" ? (
                                                <Dropdown
                                                    trigger={["click"]}
                                                    placement='bottom'
                                                    key={randomLetter()}
                                                    menu={{
                                                        items: item?.dropdownItems?.map((dropdownItem: ExtrasProps) => ({
                                                            key: randomLetter(),
                                                            label: dropdownItem.label ?? dropdownItem.type.toUpperCase(),
                                                            icon: dropdownItem?.icon ?? null,
                                                            onClick: dropdownItem.type === "excel" ? () => console.log("excel") : dropdownItem?.callback,
                                                            disabled: dropdownItem?.disabled ?? false,
                                                            loading: dropdownItem?.loading ?? false,
                                                            color: dropdownItem?.color ?? "default",
                                                        }))
                                                    }}
                                                >
                                                    <Button type={item.btnType ?? "default"} disabled={item?.disabled ?? false} icon={item?.icon ?? null} loading={item?.loading ?? false} key={randomLetter()} color={item?.color ?? "default"} onClick={item?.callback} className="font-bold cursor-pointer" variant={item.btnVariant ?? "solid"}>{item.label ?? item.type.toUpperCase()}</Button>
                                                </Dropdown>
                                            ) : (
                                                <>
                                                    {item.type === "excel" ? <Button type={item.btnType ?? "default"} icon={item?.icon ?? null} disabled={item?.disabled ?? false} loading={item?.loading ?? false} key={item.type} color={item?.color ?? "primary"} className="font-bold cursor-pointer" variant={item.btnVariant ?? "solid"}>{item.label ?? item.type.toUpperCase()}</Button> : <Button key={item.type} color={item?.color ?? "primary"} className="font-bold cursor-pointer" variant="solid">{item.label ?? item.type.toUpperCase()}</Button>}
                                                </>
                                            )}
                                        </>
                                    )}
                                </>
                            )
                        )
                    })}
                </div>

                <div className='flex flex-col md:!flex-row !space-x-2 !space-y-2 md:!space-y-0 justify-center md:!items-center mb-2 md:!ml-auto'>

                    {columnItems.filter(item => item?.searchable === true).length > 0 && (
                        <Input
                            allowClear
                            placeholder="Type and press Enter"
                            onPressEnter={handleSearch}
                            onClear={() => setSearchText("")}
                            onChange={(e: any) => setSearchText(e.target.value)}
                            className='md:!w-[200px]'
                        />
                    )}

                    <div className='flex flex-row !space-x-2'>
                        {columnItems.filter(item => item?.searchable === true).length > 0 && (
                            <Select
                                onChange={setSearchFilter}
                                allowClear
                                className='md:!w-[200px] w-full'
                                placeholder={"Search Filter"}
                                options={columnItems.filter(item => item?.searchable === true).map((item) => ({
                                    label: item.title,
                                    value: item?.alias || item.dataIndex,
                                }))}
                            />
                        )}

                        {/* {filterRender && React.createElement(filterRender)} */}

                        {typeof filterFunction === "function" && (
                            <Button onClick={filterFunction} variant="text" type="text" color="default">
                                <FilterFilled />
                            </Button>
                        )}

                    </div>

                </div>

            </Flex>
            {loading ? (<LoadingTable columns={columnItems} rows={pagination.pageSize} />) : (
                <Table
                    sticky={true}
                    key={0}
                    columns={columnItems.map((col) => ({
                        ...col,
                        // width: col.title === numberingTitle ? (isMobile ? 20 : 5) : col.width,
                        render: (text: any, record) => (
                            <React.Fragment key={text}>
                                {/* <div> */}
                                {col.render ? col.render(text, record) : text}
                                {/* </div> */}
                            </React.Fragment>
                        ),
                    }))}
                    dataSource={[...pinnedData, ...unpinnedData]}
                    pagination={{ ...pagination, hideOnSinglePage: false, showSizeChanger: true, position: ["bottomCenter"], showLessItems: true, showTotal: (total, range) => `${range[0]} - ${range[1]} from ${total} data`, responsive: true }}
                    onChange={handleTableChange}
                    rowKey={(record: any) => record?.key || record?.id || record?._id}
                    bordered={false}
                    scroll={scroll === true ? { x: 1200 } : {}}
                    showSorterTooltip={false}
                    ref={tableRef}
                    expandable={expandable ? {
                        onExpand: handleExpand,
                        expandIcon: (props) => loadingRows?.[props.record?.id] === true ? <SyncOutlined className='!mr-2' spin={true} /> : (props.record?.child > 0 && expandable === true ? (props.expanded === false ? <PlusCircleOutlined className='!mr-2' onClick={(e) => props.onExpand(props.record, e)} /> : <MinusCircleOutlined className='!mr-2' onClick={(e) => props.onExpand(props.record, e)} />) : null),
                    } : {}}
                    rowSelection={useCheckbox ? {
                        type: "checkbox",
                        selectedRowKeys: checkedKeys, // ✅ bind the selection
                        onChange: (selectedRowKeys, selectedRow) => {
                            setCheckedRows(selectedRow);
                            setCheckedKeys(selectedRowKeys);
                            if (onCheckboxChange && typeof onCheckboxChange === "function") onCheckboxChange(selectedRowKeys, selectedRow);
                        },
                        getCheckboxProps: (record: any) => ({
                            name: record.id,
                            disabled: record?.disabled ?? false,
                        }),
                        fixed: true,
                        columnWidth: 50,
                    } : undefined}
                // virtual
                />
            )}
        </Flex>
    );
});

export default React.memo(DataTable);