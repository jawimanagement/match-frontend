import { Table } from "antd"
import React from "react";

interface StaticTableProps {
    columns: any[];
    data: { [k: string]: any }[];
    scroll?: {
        x?: number | true | string;
        y?: number | string;
    }
}

const StaticTable: React.FC<StaticTableProps> = ({ columns, data, scroll, ...rest }: StaticTableProps) => {

    return (
        <>
            <Table
                sticky={true}
                dataSource={data}
                columns={columns.map((col) => ({
                    ...col,
                    render: (text, record, idx) => (
                        <React.Fragment key={text}>
                            {/* <div> */}
                            {col.render ? col.render(text, record, idx) : text}
                            {/* </div> */}
                        </React.Fragment>
                    ),
                }))}
                pagination={false}
                rowKey={(record: any) => record?.key || record?.id || record?._id}
                bordered={false}
                className="!w-full"
                scroll={scroll ? { ...scroll, y: 700 } : { y: 700 }}
                {...rest}
            />
        </>
    )
}

export default React.memo(StaticTable);