import { Card, Avatar, Tag, Space, Dropdown, Button, Modal } from "antd";
import AdminContainer from "../../component/extends/AdminContainer";
import { AreaChartOutlined, ArrowUpOutlined, BookOutlined, MoreOutlined, TagOutlined, UsergroupAddOutlined } from "@ant-design/icons";
import CountUp from "react-countup";
import DataTable from "@/component/ui/DataTable";
import React from "react";
import { convertISODate } from "@/utils/globals";
import authActions from "@/api/action/admin/auth";
import { useApp } from "@/hooks/appStore";

export default function AdminDashboard() {
    const { setNotifier } = useApp();
    /**
     * Renders a dashboard card component with a title, value, icon, percentage change, and a sparkline chart.
     *
     * @param {string} title - The title displayed on the card.
     * @param {number} value - The main value to display prominently.
     * @param {React.ReactNode} icon - The icon to display in the card's avatar.
     * @param {number} percentageChange - The percentage change value, determines color (green for positive, red for negative).
     * @param {string} [color="!bg-purple-300"] - Optional Tailwind CSS class for the avatar background color.
     * @returns {JSX.Element} The rendered dashboard card component.
     */
    const renderCard = (title, value, icon, percentageChange, color = "!bg-purple-300") => {
        return (
            <Card className="shadow-md rounded-xl p-4">
                <div className="flex flex-col justify-between items-center">
                    <div className="w-full flex flex-row !space-x-4 justify-start items-center">
                        <Avatar shape="square" size="large" className={color}>
                            {icon}
                        </Avatar>
                        <div className="flex flex-col items-start justify-start">
                            <h2 className="text-sm font-semibold text-gray-500 !mb-0">{title}</h2>
                            <p className="text-3xl font-bold text-blue-600 mt-0 !mb-0">
                                <CountUp separator="," end={value} duration={5} />
                            </p>
                            <span className={`mt-0 ${percentageChange > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                <ArrowUpOutlined className="!font-bold" /> {percentageChange}%
                            </span>
                        </div>
                    </div>
                </div>
            </Card>
        );
    };

    const authTableRef = React.useRef(null);

    const terminate = async (/** @type {string} */ id) => {
        await authActions.terminateSession(id)
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                authTableRef.current?.reload();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
    }

    const handleTerminate = (/** @type {string} */ id) => {
        Modal.confirm({
            title: "Are you sure?",
            content: "This users will be lost his login data",
            onOk: () => terminate(id),
            centered: true,
        });
    }

    const onlineUserColumns = [
        {
            title: 'Name',
            dataIndex: 'username',
            sorter: () => { },
            alias: `user.name`,
            searchable: false,
        },
        {
            title: 'Arena',
            dataIndex: 'arena',
            sorter: () => { },
            alias: "user_login.arena",
            searchable: true,
            render: value => <Tag color={value === null ? "volcano" : "green"}>{value === null ? "-" : value}</Tag>,
        },
        {
            title: 'Time',
            dataIndex: 'created_at',
            // sorter: () => { },
            // alias: "peserta.name",
            searchable: false,
            render: (/** @type {string} */ value) => convertISODate(value)
        },
        {
            title: "Action",
            key: "action",
            fixed: "right",
            render: (/** @type {any} */ _, /** @type {{ id: string; }} */ data) => {
                /** @type {{id : string}} */
                const { id } = data;
                return (
                    <>
                        <Space size={"middle"}>
                            <Dropdown trigger={["click"]} menu={{
                                items: [{
                                    key: "terminate",
                                    label: <div onClick={() => handleTerminate(id)} className="font-bold !text-red-500">Terminate Session</div>,
                                }]
                            }} >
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

    return (
        <AdminContainer>
            <div className="flex flex-col !space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    {renderCard("Event", 1234, <BookOutlined className="!text-3xl" />, 12.4, "!bg-orange-400")}
                    {renderCard("Contingent", 1234, <TagOutlined className="!text-3xl" />, 12.4, "!bg-sky-300")}
                    {renderCard("Athletes", 1234, <UsergroupAddOutlined className="!text-3xl" />, 12.4, "!bg-green-700")}
                    {renderCard("Matches", 1234, <AreaChartOutlined className="!text-3xl" />, 12.4, "!bg-purple-300")}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
                    <Card className="w-full" title="Online users">
                        <DataTable showNumbering={true} ref={authTableRef} apiPath="auth/online-user" columns={onlineUserColumns} />
                    </Card>
                    {/* <Card className="w-full" title="Events">

                    </Card> */}
                </div>
            </div>
        </AdminContainer>
    )
}