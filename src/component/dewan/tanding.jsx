import { useApp } from "@/hooks/appStore";
import React, { useEffect, useRef, useState } from "react";
import ModalVerificaton from "../ui/ModalVerification";
import { findMostDominatedValue, numberToRoman, truncateText } from "@/utils/globals";
import { Tag, Typography } from "antd";
import { useAuth } from "@/hooks/authStore";
import { getJadwalTanding, getNotificationTanding } from "@/api/action/dewan";
import { socketHosts, useWebSocket } from "@/context/SocketContext";
import { useMatch } from "@/hooks/matchStore";
import { tandingIDS } from "@/utils/kategori";

export default function DewanTanding() {
    const [timer, setTimer] = useState({ minute: "00", second: "00" });
    const [winner, setWinner] = useState(0);
    const timeoutRef = useRef(null);
    const [openModal, setOpenModal] = useState(false);
    /** @type {[Array<{value : number | null}> | null, (value : {value : number | null}[] | null) => void]} */
    const [verificationResult, setVerificationResult] = useState(null);
    const [validationResult, setValidationResult] = useState(null);
    const [round, setRound] = useState(1);
    const [validationType, setValidationType] = useState("");
    const [athletes, setAthletes] = useState({ blue: { name: null, kontingen: null }, red: { name: null, kontingen: null } });
    const [scores, setScores] = useState(Array.from({ length: 3 }, (_, i) => (
        {
            blue_pen: 0,
            blue_warn: 0,
            blue_drop: 0,
            blue_bina: 0,
            red_warn: 0,
            red_bina: 0,
            red_pen: 0,
            red_drop: 0,
            blue_j1: [],
            blue_j2: [],
            blue_j3: [],
            red_j1: [],
            red_j2: [],
            red_j3: []
        }
    )));
    const webSocket = useWebSocket();
    const handleModalClose = () => setVerificationResult(null);
    const { isLoading, setIsLoading, setNotifier } = useApp();
    const { user } = useAuth();
    const { setKategori, setGolongan, setPartai, kategoriID, setKategoriID, jadwalID, setJadwalID } = useMatch();
    const [finalScore, setFinalScore] = useState({ dewan: { blue: 0, red: 0 }, judge: { blue: 0, red: 0 } });

    useEffect(() => {
        if (verificationResult !== null) {
            setOpenModal(true);
            const result = findMostDominatedValue(verificationResult);
            setIsLoading(true);
            setValidationResult(result);
            if (verificationResult.some(item => item.value === null) === false) {
                if (result === null) setValidationResult(0);
                setTimeout(() => {
                    setOpenModal(false);
                    setIsLoading(false);
                }, 3000);
            }
        }
    }, [verificationResult]);

    const getScoreData = async () => {
        setTimer({ minute: "00", second: "00" });
        setWinner(0);
        setIsLoading(true);
        await getJadwalTanding({ eventID: user?.event_id, arena: user?.arena })
            .then((response) => {
                setAthletes(() => ({
                    blue: {
                        name: response.data.jadwal.blue_corner,
                        kontingen: response.data.jadwal.contingent_blue,
                    },
                    red: {
                        name: response.data.jadwal.red_corner,
                        kontingen: response.data.jadwal.contingent_red,
                    },
                }));
                setScores(response.data.score);
                setFinalScore(response.data.finalScore);
                setRound(parseInt(response.data.jadwal.round));
                setKategori(`${response.data.jadwal.kategori} ${response.data.jadwal.kelas}`);
                setGolongan(`${response.data.jadwal.gender} ${response.data.jadwal.golongan}`);
                setPartai(response.data.jadwal.partai);

                setJadwalID(response.data.jadwal.id);
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setIsLoading(false));
    }

    useEffect(() => {
        // @ts-ignore
        if ([...tandingIDS].includes(kategoriID)) {
            getScoreData();
        }
    }, [kategoriID]);


    const getLastNotification = async (/** @type {string} */ jadwalID) => {
        await getNotificationTanding(jadwalID)
            .then((response) => {
                if (response.data.notification !== null && response.data.notification.corner === null) {
                    const result = Array.from(response.data.notification.judge).map(item => {
                        return { value: item !== null ? parseInt(item.corner) : null };
                    });
                    setVerificationResult(result);
                }
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }));
    }

    useEffect(() => {
        if (jadwalID !== null) {
            getLastNotification(jadwalID);
        }
    }, [jadwalID]);

    const mainColumns = [
        {
            title: 'Warn',
            dataIndex: 'warn'
        },
        {
            title: 'Pen',
            dataIndex: 'pen'
        },
        {
            title: 'Bina',
            dataIndex: 'bina'
        },
        {
            title: 'Drop',
            dataIndex: 'drop'
        },
        {
            title: 'Juri 1',
            dataIndex: 'j1'
        },
        {
            title: 'Juri 2',
            dataIndex: 'j2'
        },
        {
            title: 'Juri 3',
            dataIndex: 'j3'
        },
    ];

    const columnRed = mainColumns.map((_, i, a) => a[a.length - 1 - i]).map(item => ({
        ...item,
        dataIndex: `red_${item.dataIndex}`,
        align: "center",
        // minWidth: 80, //
        className: "dewanRedHeader",
    }));
    const columnBlue = mainColumns.map(item => ({
        ...item,
        dataIndex: `blue_${item.dataIndex}`,
        align: "center",
        // minWidth: 80,
        className: "dewanBlueHeader",
    })); //

    const finalColumns = [...columnBlue, ...columnRed];

    const data = Array.from({ length: 3 }, (_, i) => {
        const row = [...columnBlue, ...columnRed].reduce((acc, col) => {
            acc[col.dataIndex] = ["blue_warn", "red_warn", "blue_bina", "red_bina", "blue_pen", "red_pen", "blue_drop", "red_drop"].includes(col.dataIndex) ? 0 : Array.from({ length: 14 }, (_, ii) => ({
                value: 1,
                valid: ii === 3 ? "wait" : ii % 2 === 0, //
            }));
            return acc;
        }, {});
        return row;
    });

    useEffect(() => { console.log({ winner }) }, [winner]);

    useEffect(() => {
        const jadwalMessage = webSocket.messages?.[socketHosts.jadwal];
        if (jadwalMessage) {
            if (jadwalMessage?.status === "ok") {
                setScores(jadwalMessage?.data?.score?.score);
                setFinalScore(jadwalMessage?.data?.score?.finalScore);
                if (isNaN(jadwalMessage?.data?.winner) || jadwalMessage?.data?.winner !== null) {
                    console.log({ w: jadwalMessage.data.winner });
                    if (winner !== jadwalMessage?.data?.winner) setWinner(parseInt(jadwalMessage?.data?.winner));
                }
            }

            if (jadwalMessage?.status === "error") {
                setNotifier({ type: "error", description: "Socket error : " + jadwalMessage?.message });
            }
        }
    }, [webSocket.messages?.[socketHosts.jadwal]]);

    useEffect(() => {
        const messages = webSocket.messages?.[socketHosts.annoucer];
        const announcerTrigger = messages?.trigger ? messages?.trigger : null;
        if (announcerTrigger !== null && (announcerTrigger === "jadwal" || announcerTrigger === "match" || announcerTrigger === "corner")) {
            if ([...tandingIDS].includes(messages?.kategoriID)) {
                console.log({ messages });
                setKategoriID(messages?.kategoriID);
                getScoreData();
            }
        }
    }, [webSocket.messages?.[socketHosts.annoucer]?.data]);

    useEffect(() => {
        const dewanMessage = webSocket.messages?.[socketHosts.dewan];
        const timerMessage = webSocket.messages?.[socketHosts.timer];
        const juriMessage = webSocket.messages?.[socketHosts.juri];

        // dewan message
        if (dewanMessage?.trigger && dewanMessage?.trigger === "verification") {
            setValidationType(dewanMessage.verificationTypes);
            setVerificationResult([{ value: null }, { value: null }, { value: null }]);
        }
        // timer message
        if (timerMessage?.trigger && timerMessage.trigger === "timer") {
            setTimer({ minute: String(timerMessage.timer.minute), second: String(timerMessage.timer.second) });
        }

        // timer message
        if (timerMessage?.trigger && timerMessage.trigger === "round") {
            setRound(parseInt(timerMessage.data));
        }
        // judge message
        if (juriMessage?.trigger && juriMessage?.trigger === "verification") {
            const newValue = [...verificationResult];
            newValue.filter((_, i) => (i + 1) === parseInt(String(juriMessage.name).split("Judge ")[1]))
                .map(item => {
                    item.value = parseInt(juriMessage.corner);
                });

            setVerificationResult(newValue);
        }

        console.log({ msg: webSocket.messages });

    }, [
        webSocket.messages?.[socketHosts.dewan],
        webSocket.messages?.[socketHosts.timer],
        webSocket.messages?.[socketHosts.juri],
    ]);

    return (
        <>
            <ModalVerificaton
                openModal={openModal}
                handleModalClose={handleModalClose}
                verificationResult={verificationResult ?? []}
                validationResult={validationResult}
                type={validationType}
            />

            <div key={9999} className="flex flex-col space-y-2 px-2">
                <div className="grid grid-cols-7 gap-1 !items-center">
                    <div className="flex col-span-2 !flex-col !space-y-0">
                        <Typography.Text className="!text-blue-600 !font-bold !text-2xl !capitalize">
                            {athletes.blue.name ? truncateText(athletes.blue.name) : "Sudut Biru"}
                        </Typography.Text>
                        <Typography.Text className="!text-blue-600 !font-bold !text-3xl !capitalize">
                            {athletes.blue.kontingen ? truncateText(athletes.blue.kontingen) : "Kontingen Biru"}
                        </Typography.Text>
                    </div>
                    <div className="col-span-3 flex !flex-row !justify-center !items-center !space-x-6 !w-full">
                        <div className={`!justify-center !items-center !text-center !shadow-xl ${winner === 2 ? "!inset-shadow-sm inset-shadow-black bg-blue-800" : "border-2 border-blue-500"} !p-3 !rounded-sm !min-w-[25%]`}>
                            <Typography.Text className={`!font-bold !text-6xl ${winner === 2 && "!text-white"}`}>{finalScore.dewan.blue + finalScore.judge.blue}</Typography.Text>
                        </div>
                        <Typography.Text className="!font-bold !text-5xl">{timer.minute.padStart(2, "0")} : {timer.second.padStart(2, "0")}</Typography.Text>
                        <div className={`!justify-center !items-center !text-center !shadow-xl ${winner === 1 ? "!inset-shadow-sm inset-shadow-black bg-red-800" : "border-2 border-red-500"} !p-3 !rounded-sm !min-w-[25%]`}>
                            <Typography.Text className={`!font-bold !text-6xl ${winner === 1 && "!text-white"}`}>{finalScore.dewan.red + finalScore.judge.red}</Typography.Text>
                        </div>
                    </div>
                    <div className="flex col-span-2 !flex-col !space-y-0 text-end">
                        <Typography.Text className="!text-red-600 !font-bold !text-2xl !capitalize">
                            {athletes.red.name ? truncateText(athletes.red.name) : "Sudut Merah"}
                        </Typography.Text>
                        <Typography.Text className="!text-red-600 !font-bold !text-3xl !capitalize">
                            {athletes.red.kontingen ? truncateText(athletes.red.kontingen) : "Kontingen Merah"}
                        </Typography.Text>
                    </div>
                </div>
                <div className="!w-full flex flex-col space-y-5" key={111}>
                    <div className="grid grid-cols-14 gap-x-[1px] !items-center">
                        {finalColumns.map(item => (
                            <React.Fragment key={item.dataIndex}>
                                <div className={`bg-${item.className} flex !shadow-md !items-center !justify-center !p-2`}>
                                    <Typography.Text className="!font-bold !uppercase !text-white">{item.title}</Typography.Text>
                                </div>
                            </React.Fragment>
                        ))}
                    </div>
                    {Array.from({ length: 3 }).map((_, i) => (
                        <React.Fragment key={i}>
                            <div className="flex flex-col space-x-2 space-y-2 !justify-center">
                                <div className={`flex !justify-center !items-center transition-all duration-300 !shadow-md ${round === (i + 1) ? "!bg-green-500/90" : "!bg-black"} !p-2 !w-full`}>
                                    <Typography.Text className="!font-bold !text-white !uppercase">Round {numberToRoman(i + 1)}</Typography.Text>
                                </div>
                                <div className="grid grid-cols-14 gap-x-[1px] !items-start">
                                    {finalColumns.map(item => (
                                        <React.Fragment key={item.dataIndex}>
                                            <div className={`${Array.isArray(scores[i][item.dataIndex]) ? "grid grid-cols-3 gap-1 content-start" : "flex !justify-center"} !w-full !shadow-md !bg-white !items-center !p-2 !min-h-[110px] !max-h-[110px]`} style={{ overflowY: 'auto', scrollbarWidth: "thin" }}>
                                                {Array.isArray(scores[i][item.dataIndex]) ? (
                                                    <>
                                                        {scores[i][item.dataIndex].map((/** @type {{ valid: string | boolean; value: any; }} */ itm, /** @type {string} */ ii) => (
                                                            <React.Fragment key={item.dataIndex + ii}>
                                                                <Tag style={{ minWidth: 22, fontSize: 12, maxHeight: 22 }} className="!font-bold" color={`${itm.valid === "wait" ? "#1a1a1a" : (itm.valid === true ? "#52c41a" : "error")}`}>{itm.value}</Tag>
                                                            </React.Fragment>
                                                        ))}
                                                    </>
                                                ) : (
                                                    <Typography.Text className="!font-bold !uppercase !text-2xl">{scores[i][item.dataIndex]}</Typography.Text>
                                                )}
                                            </div>
                                        </React.Fragment>
                                    ))}
                                </div>
                            </div>
                        </React.Fragment>
                    ))}
                </div>
                <div className="grid grid-cols-14 gap-x-[3px]">
                    <div className="col-span-4 flex justify-center items-center !shadow-md !bg-white !w-full !py-2 border-1 border-blue-500">
                        <Typography.Text className="!font-bold !text-6xl">{finalScore.dewan.blue}</Typography.Text>
                    </div>
                    <div className="col-span-3 flex justify-center items-center !shadow-md !bg-white !w-full !py-2 border-1 border-blue-500">
                        <Typography.Text className="!font-bold !text-6xl">{finalScore.judge.blue}</Typography.Text>
                    </div>
                    <div className="col-span-3 flex justify-center items-center !shadow-md !bg-white !w-full !py-2 border-1 border-red-500">
                        <Typography.Text className="!font-bold !text-6xl">{finalScore.judge.red}</Typography.Text>
                    </div>
                    <div className="col-span-4 flex justify-center items-center !shadow-md !bg-white !w-full !py-2 border-1 border-red-500">
                        <Typography.Text className="!font-bold !text-6xl">{finalScore.dewan.red}</Typography.Text>
                    </div>
                </div>
            </div>
        </>
    )
}