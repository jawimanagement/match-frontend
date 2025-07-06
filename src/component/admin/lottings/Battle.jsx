import React from "react";
import { CustomMatch } from "@/component/ui/CustomMatch";
import DataTable from "@/component/ui/DataTable";
import { Match, SingleEliminationBracket } from "react-tournament-brackets";
import { useApp } from "@/hooks/appStore";
import eventActions from "@/api/action/admin/event";
import { Button, Divider, Dropdown, Empty, Form, Modal, Radio, Space, Tabs, Tag, Tooltip } from "antd";
import { DeleteOutlined, FileSyncOutlined, MoreOutlined, PauseCircleFilled, PlayCircleFilled, QuestionCircleOutlined, SaveFilled } from "@ant-design/icons";
import StaticTable from "@/component/ui/StaticTable";
import lottingActions from "@/api/action/admin/lotting";
import TableDraw from "./battle/tableDraw";
import { generateBracketData } from "@/utils/globals";
import ModalFilters from "@/component/ui/ModalFilters";
import { SingleElimination } from 'tournament-pairings';
import jawiBrackets from "@/utils/brackets";
import BracketViewer from "./BracketViewer";
// import BracketTry from "@/component/ui/BracketTry";

export default function LottingBattle() {
    const { setNotifier } = useApp();
    /** @type {React.MutableRefObject<import("@/component/ui/DataTable").DataTableRef | null>} */
    const tableRef = React.useRef(null);
    const [loading, setLoading] = React.useState({});
    const [modalFilterOpen, setModalFilterOpen] = React.useState(false);
    const [filterForm] = Form.useForm();
    const [selectedAthletes, setSelectedAthletes] = React.useState([]);
    const [shuffleBtn, setShuffleBtn] = React.useState({ 0: false, 1: true, 2: true });
    const counterTimeoutRef = React.useRef(null);
    const [modalDrawOpen, setModalDrawOpen] = React.useState(false);
    const [selectedUndian, setSelectedUndian] = React.useState([]);
    const [btnGenerateDisabled, setBtnGenerateDisabled] = React.useState(true);
    const [modalGenerateOpen, setModalGenerateOpen] = React.useState(false);
    const [arenaCount, setArenaCount] = React.useState(0);
    const [bracketSource, setBracketSource] = React.useState([]);
    const [isFiltered, setIsFiltered] = React.useState(false);

    const handleApplyModalFilter = (/** @type {{ [s: string]: any; }} */ data) => {
        data["status"] = data["status"] === true ? "1" : "0";
        const formattedPayloads = {
            "event_peserta.event_id": data["event_id"],
            "event_detail.kategori_id": data["kategori_id"],
            "peserta.gender_id": data["gender_id"],
            "event_detail.golongan_id": data["golongan_id"],
            "event_detail.kelas_id": data["kelas_id"],
        }
        const payloads = Object.entries(formattedPayloads).filter(([_, value]) => typeof value !== "undefined").map(([column, value]) => ({ column, value }));
        tableRef.current.filter(payloads);
        const formatted = {
            "undian.event_id": data["event_id"],
            "undian.kategori_id": data["kategori_id"],
            "undian.gender_id": data["gender_id"],
            "undian.golongan_id": data["golongan_id"],
            "undian.kelas_id": data["kelas_id"],
        }
        const tableByUndianPayloads = Object.entries(formatted).filter(([_, value]) => typeof value !== "undefined").map(([column, value]) => ({ column, value }));
        tableByUndianRef.current.filter(tableByUndianPayloads);
        console.log({ payloads, data, formatted, tableByUndianPayloads });
        setModalFilterOpen(false);
        setSelectedAthletes([]);
        setSelectedUndian([]);
        setIsFiltered(payloads.length > 0);
    }


    const drawTableColumns = [
        {
            title: 'No',
            dataIndex: 'no',
            width: 100,
            align: "center"
        },
        {
            title: 'Athletes',
            dataIndex: 'athletes',
            render: (/** @type {string} */ value, /** @type {Object} */ data) => {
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
        },
    ];

    const shuffle = () => {
        const d = [];
        const a = SingleElimination(selectedAthletes.map(item => item.id), 1, false);
        for (let i = 0; i < a.length; i++) {
            if (a[i]?.player1) d.push(a[i].player1);
            if (a[i]?.player2) d.push(a[i].player2);
        }
        const order = d.map(id => selectedAthletes.find(item => item.id === id))
            .filter(Boolean);
        setBracketSource(a);
        setSelectedAthletes(order);
    }

    const handleStartTimer = () => {
        setShuffleBtn({ 0: true, 1: false, 2: true });
    };

    const handleStopTimer = () => {
        if (counterTimeoutRef.current) {
            clearInterval(counterTimeoutRef.current); // ✅ stop interval
            counterTimeoutRef.current = null;
        }
        setShuffleBtn({ 0: false, 1: true, 2: false });
    };

    React.useEffect(() => {
        if (shuffleBtn?.[1] === false && !counterTimeoutRef.current) {
            counterTimeoutRef.current = setInterval(() => {
                shuffle();
            }, 200);
        }

        // Optional cleanup if `shuffleBtn` changes again
        return () => {
            if (counterTimeoutRef.current) {
                clearInterval(counterTimeoutRef.current);
                counterTimeoutRef.current = null;
            }
        };
    }, [shuffleBtn]);

    const handleCloseModalDraw = () => {
        setModalDrawOpen(false);
        setShuffleBtn({ 1: true, 2: true, 0: false });
        setBracketSource([]);
    }

    const [bracketData, setBracketData] = React.useState([]);

    React.useEffect(() => {
        if (bracketSource.length > 0) {
            // const data = jawiBrackets.convert(selectedAthletes);
            // console.log({ selectedAthletes });
            // const data = jawiBrackets.generator(bracketSource, selectedAthletes);
            // const grouped = Object.keys(bracketSource.reduce((acc, item) => {
            //     const key = item.round;
            //     if (!acc[key]) {
            //         acc[key] = [];
            //     }
            //     acc[key].push(item);
            //     return acc;
            // }, {}));

            // const build = jawiBrackets.create(selectedAthletes, grouped.length);
            // console.log({ build });
            // setBracketData(data);
        } else {
            setBracketData([]);
        }
    }, [bracketSource]);

    const handleSaveDrawBtn = async () => {
        const details = filterForm.getFieldsValue();
        /** @type {string[]} */
        const groupID = selectedAthletes.map(item => {
            return item.id;
        })
        const {
            ["event_id"]: eventId,
            ["kategori_id"]: kategoriId,
            ["gender_id"]: genderId,
            ["golongan_id"]: golonganId,
            ["kelas_id"]: kelasId,
        } = details;

        if (typeof eventId === "undefined" || typeof kategoriId === "undefined" || typeof genderId === "undefined" || typeof golonganId === "undefined") {
            // setNotifier({ "type": "warning", description: "Please use filter feature first" });
            // return;
        }

        const grouped = Object.keys(bracketSource.reduce((acc, item) => {
            const key = item.round;
            if (!acc[key]) {
                acc[key] = [];
            }
            acc[key].push(item);
            return acc;
        }, {}));

        const generated = jawiBrackets.generator(bracketSource, selectedAthletes);
        // const build = jawiBrackets.generateMatch(selectedAthletes);
        // const buildRound = jawiBrackets.convert(selectedAthletes);
        // jawiBrackets.createBracket(build, document.querySelector("#brackets"), options);

        // const bracketSetup = await jawiBrackets.setupBracket(selectedAthletes.map(item => item.athletes));
        const trasformed = await jawiBrackets.setupBracket(selectedAthletes);

        setBracketData(generated);

        console.log({ trasformed, selectedAthletes, generated });

        // console.log({ groupID, selectedAthletes, bracketSource, generated, buildRound, build });
        return;

        const payloads = { detail: { eventId, kategoriId, genderId, golonganId, kelasId }, groupID };
        setLoading((prev) => ({ ...prev, [6]: true }));
        await lottingActions.battle.save(payloads)
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                handleCloseModalDraw();
                tableRef.current.reload();
                tableByUndianRef.current.reload();
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [6]: false })));
    }

    /** @type {React.MutableRefObject<import("@/component/ui/DataTable").DataTableRef | null>} */
    const tableByUndianRef = React.useRef(null);

    const handleDeleteData = async (/** @type {string} */ id) => {
        await lottingActions.battle.remove(id)
            .then((response) => {
                setNotifier({ type: "success", description: response.message });
                tableByUndianRef.current.reload();
            })
            .catch((error) => {
                setNotifier({ type: "error", description: error?.message });
            });
    }

    const tableByUndianColumns = [
        {
            title: 'Category',
            dataIndex: 'kategori',
            alias: "kategori.name",
            searchable: true,
            // width: 100,
        },
        {
            title: 'Gender',
            dataIndex: 'gender',
            alias: "gender.alias",
            searchable: true,
            // width: 100,
        },
        {
            title: 'Group',
            dataIndex: 'golongan',
            alias: "golongan.name",
            searchable: true,
            // width: 100,
        },
        {
            title: 'Class',
            dataIndex: 'kelas',
            alias: "kelas_tdg.name",
            searchable: true,
            width: 100,
            render: (/** @type {string | null} */ value) => value === null ? "-" : value,
            sorter: () => { }
        },
        {
            title: 'Pool',
            dataIndex: 'pool',
            alias: "undian.pool",
            searchable: false,
            width: 100,
            render: (/** @type {number} */ value) => <Tag color="volcano">{value}</Tag>,
            sorter: () => { }
        },
        {
            title: 'Athlete',
            dataIndex: 'participant',
            searchable: false,
            width: 100,
            render: (/** @type {number} */ value) => <Tag color="success">{value}</Tag>,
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
                                    onOk: () => handleDeleteData(data.id),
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

    const handleDrawCheckboxChange = (/** @type {React.Key[]} */ k, /** @type {any[]} */ c) => {
        setSelectedAthletes(c);
    }

    const handleUndianCheckboxChange = (/** @type {React.Key[]} */ k, /** @type {any[]} */ c) => setSelectedUndian(c);

    const undianFetchCallback = () => setBtnGenerateDisabled(true);

    React.useEffect(() => {
        if (selectedUndian.length > 0) setBtnGenerateDisabled(false);
        if (selectedUndian.length < 1) setBtnGenerateDisabled(true);
    }, [selectedUndian]);

    const generateBtnCallback = async () => {
        const details = filterForm.getFieldsValue();
        /** @type {string[]} */
        const undianID = selectedUndian.map(item => {
            setSelectedArena((prev) => ({ ...prev, [item.id]: "random" }));
            return item.id;
        });

        /** @type {{["event_id"] : string | undefined, ["kategori_id"] : string | undefined}} */
        const {
            ["event_id"]: eventId,
            ["kategori_id"]: kategoriId,
        } = details;

        if (typeof eventId === "undefined" || typeof kategoriId === "undefined") {
            setNotifier({ "type": "warning", description: "Please select Event and Category first" });
            return;
        }

        const payloads = { eventId, kategoriId, undianID };

        console.log({ payloads });
        setLoading((prev) => ({ ...prev, [7]: true, [8]: true }));
        await eventActions.info(eventId)
            .then((response) => {
                console.log({ response })
                setArenaCount(parseInt(response.data.arena));
                setModalGenerateOpen(true);
            }).catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading((prev) => ({ ...prev, [7]: false, [8]: false })));
    }

    const [selectedArena, setSelectedArena] = React.useState({});

    const handleCancelModalGenerate = () => {
        setModalGenerateOpen(false);
        setSelectedArena({});
    }

    const generateScheduleTableColumns = [
        {
            title: 'No',
            dataIndex: 'no',
            width: 100,
            align: "center"
        },
        {
            title: 'Category',
            dataIndex: 'kategori',
            // width: 100,
        },
        {
            title: 'Gender',
            dataIndex: 'gender',
            // width: 100,
        },
        {
            title: 'Group',
            dataIndex: 'golongan',
            // width: 100,
        },
        {
            title: 'Class',
            dataIndex: 'kelas',
            width: 100,
            render: (/** @type {string | null} */ value) => value === null ? "-" : value,
        },
        {
            title: 'Pool',
            dataIndex: 'pool',
            width: 100,
            render: (/** @type {number} */ value) => <Tag color="volcano">{value}</Tag>,
        },
        {
            title: "Arena",
            key: "arena",
            fixed: "right",
            align: "center",
            width: 200,
            render: (_, data) => {

                const options = [
                    { label: "Random", value: "random" },
                    ...Array.from({ length: arenaCount }, (_, i) => ({
                        label: `Arena ${i + 1}`, value: i + 1,
                    })),
                ];

                return (
                    <Radio.Group
                        value={selectedArena?.[data.id] ?? "random"}
                        size="small"
                        block
                        optionType="button"
                        buttonStyle="solid"
                        defaultValue={"random"}
                        options={options}
                        className="!grid !grid-cols-1 md:!grid-cols-2 !gap-2"
                        onChange={(e) => setSelectedArena((prev) => ({ ...prev, [data.id]: e.target.value }))}
                    />
                )
            }
        }
    ];

    const handleOkModalGenerate = async () => {
        console.log({ selectedArena });
    }

    return (
        /** 
        <div className="!w-full !h-[500px] overflow-y-auto">
            <SingleEliminationBracket
                // @ts-ignore
                matches={matches}
                matchComponent={CustomMatch}
                options={{
                    style: {
                        width: 400,
                        boxHeight: 120,
                        connectorColorHighlight: "red",
                        roundSeparatorWidth: 10,
                    },
                }}
            />
        </div>
         */

        <>
            {/* Modal Generate Schedule */}
            <Modal
                loading={loading?.[7] ?? false}
                className="!w-4xl"
                title="Generate Schedule"
                open={modalGenerateOpen}
                onCancel={handleCancelModalGenerate}
                okText="Generate"
                onOk={handleOkModalGenerate}
                okButtonProps={{ color: "danger", variant: "solid" }}
            >
                <div className="!my-6 flex !w-full">
                    <StaticTable columns={generateScheduleTableColumns} data={selectedUndian} scroll={{ x: 1200 }} />
                </div>
            </Modal>
            {/* Modal Generate Schedule */}
            {/* Modal Draw */}
            <Modal
                loading={loading?.[6] ?? false}
                className="!w-3xl"
                open={modalDrawOpen}
                // title="Draw Athlete"
                onCancel={handleCloseModalDraw}
                footer={[
                    <Button icon={<PlayCircleFilled />} onClick={handleStartTimer} disabled={shuffleBtn?.[0] ?? false} key={"start"} variant="filled" color="gold">
                        Start
                    </Button>,
                    <Button icon={<PauseCircleFilled />} onClick={handleStopTimer} disabled={shuffleBtn?.[1] ?? false} key={"stop"} variant="filled" color="danger">
                        Stop
                    </Button>,
                    <Button icon={<SaveFilled />} onClick={handleSaveDrawBtn} disabled={shuffleBtn?.[2] ?? false} key={"apply"} variant="filled" color="primary">
                        Save
                    </Button>,
                ]}
            >
                <Tabs
                    type="card"
                    items={[{
                        label: "Draw Athletes",
                        key: "draw-athletes",
                        children: (
                            <div className="!my-6 flex !w-full">
                                <StaticTable columns={drawTableColumns} data={selectedAthletes} />
                            </div>
                        )
                    }, {
                        label: "Bracket",
                        key: "bracket",
                        children: (

                            <>
                                {bracketData.length < 1 ? <Empty description="No Athletes drawed" /> : (

                                    <div className="!my-6 flex !w-full overflow-x-auto !overflow-y-auto !h-[400px]">
                                        <SingleEliminationBracket
                                            matches={bracketData}
                                            matchComponent={Match}
                                            options={{
                                                style: {
                                                    width: 400,
                                                    boxHeight: 120,
                                                    connectorColorHighlight: "red",
                                                    roundSeparatorWidth: 10,
                                                },
                                            }}
                                        />
                                        {/* <BracketTry data={bracketData} /> */}
                                        {/* <BracketView data={selectedAthletes} /> */}
                                        {/* <BracketViewer size={selectedAthletes.length} participants={selectedAthletes.map(item => item.athletes)} /> */}
                                    </div>
                                )}
                            </>
                        )
                    }]}
                >

                </Tabs>

            </Modal>
            {/* Modal Draw */}
            {/* Modal Filters */}
            <ModalFilters
                form={filterForm}
                onApply={handleApplyModalFilter}
                modalOpen={modalFilterOpen}
                onClose={() => setModalFilterOpen(false)}
                options={{
                    event: { isMultiple: false },
                    category: { isMultiple: false },
                    gender: { isMultiple: false },
                    group: { isMultiple: false },
                    class: { isMultiple: false },
                }}
            />
            {/* Modal Filters */}

            <div className="flex flex-col !space-y-4">
                <Divider orientation="left" className="" orientationMargin={0}>Athletes</Divider>
                <TableDraw
                    tableRef={tableRef}
                    filterFunction={() => setModalFilterOpen(true)}
                    drawBtnCallback={() => setModalDrawOpen(true)}
                    onCheckboxChange={handleDrawCheckboxChange}
                    isFiltered={isFiltered}
                />
                <Divider orientation="left" className="" orientationMargin={0}>Draw Result</Divider>
                <DataTable
                    apiPath="/lotting/battle/list-by-undian"
                    columns={tableByUndianColumns}
                    useCheckbox
                    ref={tableByUndianRef}
                    extra={[{ type: "custom", color: "volcano", label: "Generate", disabled: btnGenerateDisabled, callback: generateBtnCallback, loading: loading?.[8] ?? false, icon: <FileSyncOutlined /> }]}
                    onCheckboxChange={handleUndianCheckboxChange}
                    fetchCallback={undianFetchCallback}
                    showNumbering
                />
            </div>
        </>

    )
}