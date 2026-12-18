import { Skeleton, Typography } from "antd";
import { DropIcon, FingerIcon, KickIcon, PunchIcon, WarningIcon } from "@/presentation/components/media/icons";
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useApp } from "@/presentation/stores/appStore";
import ModalVerificaton from "@/presentation/components/ui/ModalVerification";
import { findMostDominatedValue } from "@/domain/scoring";
import { randomLetter, truncateText } from "@/shared/utils/globals";
import { getScoreTanding } from "@/application/actions/nilai";
import { useAuth } from "@/presentation/stores/authStore";
import { useMatch } from "@/presentation/stores/matchStore";
import { socketHosts, useWebSocket } from "@/presentation/context/SocketContext";
import { scoringComponent } from "@/domain/categorySelection";
const NilaiTanding = forwardRef((_props, /** @type {React.ForwardedRef<unknown>} */ ref) => {
    useEffect(() => { document.title = "Nilai Tanding"; }, []);

    const { isLoading, setIsLoading, setNotifier } = useApp();
    const [openModal, setOpenModal] = useState(false);
    const [verificationResult, setVerificationResult] = useState([
        { value: null },
        { value: null },
        { value: null },
    ]);
    const timeoutRef = useRef(null);
    const [corner, setCorner] = useState({ blue: { name: "Sudut Biru", kontingen: "Sudut Merah" }, red: { name: "Sudut Merah", kontingen: "Kontingen Merah" } });
    const [validationResult, setValidationResult] = useState(null);
    const webSocket = useWebSocket();
    const [timer, setTimer] = useState({ minute: "00", second: "00" });
    const [round, setRound] = useState(1);
    const [newJudgeScore, setNewJudgeScore] = useState({ red: { punch: { 1: false, 2: false, 3: false }, kick: { 1: false, 2: false, 3: false } }, blue: { punch: { 1: false, 2: false, 3: false }, kick: { 1: false, 2: false, 3: false } } });

    const [newScoreID, setNewScoreID] = useState({ blue: { 1: null, 2: null, 3: null }, red: { 1: null, 2: null, 3: null } });
    const [validationType, setValidationType] = useState("");
    const { user } = useAuth();
    const { categoryCode, setKategori, setGolongan, setPartai, jadwalID, setJadwalID, categoryID } = useMatch();
    /** @type {[{score : number, corner : "red" | "blue"} | null, (value : {score : number, corner : "red" | "blue"} | null) => void]} */
    const [newScore, setNewScore] = useState(null); // need to fix this
    const [winner, setWinner] = useState(0);

    const [score, setScore] = useState({
        red: 0,
        blue: 0,
        drop: {
            red: { count: 0, value: 0 },
            blue: { count: 0, value: 0 },
        },
        bina: {
            red: [
                { count: 0, value: 0 },
                { count: 0, value: 0 },
                { count: 0, value: 0 },
            ],
            blue: [
                { count: 0, value: 0 },
                { count: 0, value: 0 },
                { count: 0, value: 0 },
            ],
        },
        hukum: {
            red: [
                { count: 0, value: 0 },
                { count: 0, value: 0 },
                { count: 0, value: 0 },
            ],
            blue: [
                { count: 0, value: 0 },
                { count: 0, value: 0 },
                { count: 0, value: 0 },
            ],
        },
        warning: {
            red: { count: 0, value: 0 },
            blue: { count: 0, value: 0 },
        }
    });

    const handleModalClose = () => {
        setValidationResult(null);
        setVerificationResult([
            { value: null },
            { value: null },
            { value: null },
        ]);
    };

    const getScore = async () => {
        // setIsLoading(true);
        await getScoreTanding({ eventID: user?.event_id, arena: user?.arena })
            .then((response) => {
                if (response.data !== null) {
                    handleModalClose();
                    setKategori(`${response.data.jadwal.kategori} ${response.data.jadwal.kelas}`);
                    setGolongan(`${response.data.jadwal.gender} ${response.data.jadwal.golongan}`);
                    setPartai(response.data.jadwal.partai);
                    setCorner({
                        red: {
                            name: response.data.jadwal.red_corner,
                            kontingen: response.data.jadwal.contingent_red,
                        },
                        blue: {
                            name: response.data.jadwal.blue_corner,
                            kontingen: response.data.jadwal.contingent_blue,
                        }
                    });

                    setRound(parseInt(response.data.jadwal.round));

                    setScore(response.data.score);

                    if (jadwalID !== response.data.jadwal.id) setJadwalID(response.data.jadwal.id);

                    if (response.data.notification !== null) {
                        setValidationType(parseInt(response.data.notification.type) === 0 ? "drop" : "penalty");
                        setVerificationResult(Array.from(response.data.notification.judge).map(item => ({
                            value: item,
                        })));
                        setOpenModal(true);
                    }
                }
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
        // .finally(() => setIsLoading(false));
    }

    useEffect(() => {
        if (openModal === true) {
            const result = findMostDominatedValue(verificationResult);

            setValidationResult(result);

            if (verificationResult.some(item => item.value === null) === false) {
                if (result === null) setValidationResult(0);
                setTimeout(() => {
                    handleModalClose();
                    setOpenModal(false);
                }, 3000);
            }
        }
    }, [verificationResult, validationResult, openModal]);

    const initPage = async () => {
        setIsLoading(true);
        await getScore().finally(() => {
            setIsLoading(false);
            setTimer({ minute: "00", second: "00" });
        });
    }

    useEffect(() => {
        if (scoringComponent({ categoryID, categoryCode }) === "tanding") {
            console.log({ categoryID });
            initPage();
        }
    }, []);

    useImperativeHandle(ref, () => ({
        reload: () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        }
    }));

    useEffect(() => {
        const jadwalMessage = webSocket.messages?.[socketHosts.jadwal];
        if (jadwalMessage) {
            if (jadwalMessage?.status === "ok") {
                // console.log({ jadwalMessage });
                // setNewJudgeScore();
                const lastScoreID = {
                    blue: { ...newScoreID.blue },
                    red: { ...newScoreID.red },
                };

                if (jadwalMessage?.data?.score?.blue) {
                    Array.from<{ id: string; score: string } | null>(jadwalMessage?.data?.score?.blue).map((item, /** @type {0 | 1 | 2} */ index) => {
                        if (item !== null) {
                            if (item?.id !== lastScoreID.blue[index + 1]) {
                                lastScoreID.blue[index + 1] = item?.id;
                                setNewScoreID(lastScoreID);
                                const scoreType = parseInt(item?.score) === 1 ? "punch" : "kick";
                                setNewJudgeScore((prev) => ({
                                    ...prev,
                                    blue: {
                                        ...prev.blue,
                                        [scoreType]: {
                                            ...prev.blue?.[scoreType],
                                            [index + 1]: true,
                                        }
                                    }
                                }));

                                setTimeout(() => {
                                    setNewJudgeScore((prev) => ({
                                        ...prev,
                                        blue: {
                                            ...prev.blue,
                                            [scoreType]: {
                                                ...prev.blue?.[scoreType],
                                                [index + 1]: false,
                                            }
                                        }
                                    }));
                                }, 500);
                            }
                        }
                    })
                }

                if (jadwalMessage?.data?.score?.red) {
                    Array.from<{ id: string; score: string } | null>(jadwalMessage?.data?.score?.red).map((item, index) => {
                        if (item !== null) {
                            if (item?.id !== lastScoreID.red[index + 1]) {
                                lastScoreID.red[index + 1] = item?.id;
                                setNewScoreID(lastScoreID);
                                const scoreType = parseInt(item?.score) === 1 ? "punch" : "kick";
                                setNewJudgeScore((prev) => ({
                                    ...prev,
                                    red: {
                                        ...prev.red,
                                        [scoreType]: {
                                            ...prev.red?.[scoreType],
                                            [index + 1]: true,
                                        }
                                    }
                                }));

                                setTimeout(() => {
                                    setNewJudgeScore((prev) => ({
                                        ...prev,
                                        red: {
                                            ...prev.red,
                                            [scoreType]: {
                                                ...prev.red?.[scoreType],
                                                [index + 1]: false,
                                            }
                                        }
                                    }));
                                }, 500);
                            }
                        }
                    })
                }

                if (isNaN(jadwalMessage?.data?.winner) || jadwalMessage?.data?.winner !== null) {
                    if (winner !== jadwalMessage?.data?.winner) setWinner(parseInt(jadwalMessage?.data?.winner));
                }
            }

            if (jadwalMessage?.status === "error") {
                setNotifier({ type: "error", description: "Socket error : " + jadwalMessage?.message });
            }
        }
    }, [
        webSocket.messages?.[socketHosts.jadwal],
    ]);

    useEffect(() => {
        const timerMessage = webSocket.messages[socketHosts.timer]?.trigger;
        if (timerMessage) {
            if (timerMessage == "timer") {
                const m = webSocket.messages[socketHosts.timer]?.timer?.minute;
                const s = webSocket.messages[socketHosts.timer]?.timer?.second;
                if (typeof m !== "undefined" && typeof s !== "undefined") {
                    setTimer({ minute: String(parseInt(m)).padStart(2, "0"), second: String(parseInt(s)).padStart(2, "0") });
                }
            }
            if (timerMessage == "round") {
                const r = webSocket.messages[socketHosts.timer]?.data;
                if (typeof r !== "undefined") {
                    setRound(parseInt(r));
                }
            }
        }

        const judgeMessage = webSocket.messages?.[socketHosts.juri]?.trigger;
        if (judgeMessage && judgeMessage === "verification") {
            /** @type {number} */
            const value = webSocket.messages?.[socketHosts.juri]?.corner === null ? 0 : webSocket.messages?.[socketHosts.juri]?.corner;
            /** @type {number | undefined} */
            const indexJuri = parseInt(String(webSocket.messages?.[socketHosts.juri]?.name).split("Judge ")[1]);
            if (typeof indexJuri === "number" && indexJuri > 0) {
                setVerificationResult((prev) => {
                    const updated = [...prev];
                    updated[indexJuri - 1] = { value: value };
                    return updated;
                });
            }
        }

        const messages = webSocket.messages?.[socketHosts.annoucer];
        const announcerTrigger = messages?.trigger ? messages?.trigger : null;
        if (announcerTrigger !== null && (announcerTrigger === "jadwal" || announcerTrigger === "match" || announcerTrigger === "corner")) {
            useMatch.getState().setMatchCategory(messages);
            if (scoringComponent(messages, useMatch.getState()) === "tanding") {
                initPage();
            }
        }
    }, [
        // webSocket.messages?.[socketHosts.dewan]?.id,
        webSocket.messages?.[socketHosts.annoucer],
        webSocket.messages?.[socketHosts.timer]?.data,
        webSocket.messages?.[socketHosts.juri]?.data,
    ]);

    useEffect(() => {
        /** @type {string | undefined} */
        const dewanMessage = webSocket.messages?.[socketHosts.dewan]?.trigger;
        if (typeof dewanMessage === "string" && dewanMessage === "verification") {
            /** @type {"drop" | "penalty"} */
            const typeValidation = webSocket.messages?.[socketHosts.dewan]?.verificationTypes;
            if (typeof typeValidation !== "undefined") {
                console.log({ typeValidation, dewanMessage, a: webSocket.messages?.[socketHosts.dewan] });
                setValidationType(typeValidation);
                setOpenModal(true);
            }
        }
    }, [webSocket.messages?.[socketHosts.dewan]?.data]);

    useEffect(() => {
        /** @type {"drop" | "bina" | "warning" | "hukum" | "punch" | "kick" | undefined} */
        const serverMessages = webSocket.messages?.[socketHosts.dewan]?.scoreType;
        if (typeof serverMessages !== "undefined") {
            if (webSocket.messages?.[socketHosts.dewan]?.corner) {
                /** @type {"blue" | "red"} */
                const corner = webSocket.messages?.[socketHosts.dewan]?.corner === 1 ? "red" : "blue";
                /** @type {number} */
                const scoreValue = webSocket.messages?.[socketHosts.dewan]?.score;
                /** @type {number} */
                const countScore = webSocket.messages?.[socketHosts.dewan]?.count;
                console.log({ serverMessages, corner, scoreValue, countScore });
                setScore(() => {
                    const newScore = { ...score };
                    newScore[corner] += scoreValue;

                    // console.log({ scoreValue, countScore, corner, serverMessages });

                    if (["hukum", "bina"].includes(serverMessages)) {
                        // console.log({ hukumBina: true });
                        const oldCount = parseInt(newScore[serverMessages][corner][round - 1].count);
                        const oldScore = parseInt(newScore[serverMessages][corner][round - 1].value);
                        // console.log({ oldCount, oldScore });
                        newScore[serverMessages][corner][round - 1].count = oldCount + countScore;
                        newScore[serverMessages][corner][round - 1].value = oldScore + scoreValue;
                    }

                    if (["warning", "drop"].includes(serverMessages)) {
                        // console.log({ warningDrop: true });
                        const oldCount = parseInt(newScore[serverMessages][corner].count);
                        const oldScore = parseInt(newScore[serverMessages][corner].value);
                        // console.log({ oldCount, oldScore });
                        newScore[serverMessages][corner].count = oldCount + countScore;
                        newScore[serverMessages][corner].value = oldScore + scoreValue;
                    }

                    return newScore;
                });

                if (serverMessages !== "bina") {
                    setNewScore({ score: scoreValue, corner: corner });
                    console.log({ scoreValue, corner });
                    setTimeout(() => {
                        setNewScore(null);
                    }, 500);
                }
            }
        }
    }, [webSocket.messages?.[socketHosts.dewan]?.current]);

    return (
        <>
            {/* Modal */}
            <ModalVerificaton
                openModal={openModal}
                handleModalClose={handleModalClose}
                verificationResult={verificationResult}
                validationResult={validationResult}
                type={validationType}
            />
            {/* Modal */}

            {isLoading ? (
                <div key={randomLetter()} className="flex flex-col space-y-3 px-2">
                    <div className="flex items-center justify-between">
                        <div className="flex !flex-col !space-y-1">
                            <Skeleton.Input active />
                            <Skeleton.Input active />
                        </div>
                        <div className="flex !flex-col !mx-auto items-center">
                            <Skeleton.Input active />
                        </div>
                        <div className="flex !flex-col !space-y-1 text-end">
                            <Skeleton.Input active />
                            <Skeleton.Input active />
                        </div>
                    </div>
                    <div className="grid grid-cols-9 gap-1 !h-[350px]">
                        <div className="flex col-span-4 justify-center items-center">
                            <Skeleton.Input active className="!w-full !h-full" />
                        </div>
                        <div className="flex flex-col space-y-4">
                            {Array.from({ length: 3 }, (_, i) => (
                                <React.Fragment key={i}>
                                    <div className={`flex flex-row justify-center space-x-3 items-center border-1 border-gray-300 !shadow-md !h-[50px]`}>
                                        <Skeleton.Button active className="!w-full !h-full" />
                                    </div>
                                </React.Fragment>
                            ))}
                        </div>
                        <div className="flex col-span-4 justify-center items-center">
                            <Skeleton.Input active className="!w-full !h-full" />
                        </div>
                    </div>
                    {Array.from({ length: 3 }, (_, i) => (
                        <>
                            <React.Fragment key={i}>
                                <div className="flex flex-row !w-full !h-[60px] space-x-2">
                                    <Skeleton.Input active className="!w-full !h-full" />
                                    <Skeleton.Input active className="!w-full !h-full" />
                                </div>
                            </React.Fragment>
                        </>
                    ))}
                </div>
            )
                :
                (
                    <>
                        {newScore !== null && (
                            <>
                                <div key={randomLetter()} className={`absolute top-70 ${newScore.corner === "blue" ? "left-10" : "right-10"} transition-all animate-ping [animation-iteration-count:1] duration-[1s] font-bold text-yellow-600 whitespace-nowrap uppercase text-8xl`}>
                                    {newScore.score < 0 ? newScore.score : `+${newScore.score}`}
                                </div>
                            </>
                        )}
                        <div ref={timeoutRef} key={randomLetter()} className="flex flex-col space-y-2 px-2">
                            <div className="grid grid-cols-8 items-center justify-between">
                                <div className="col-span-3 flex !flex-col !space-y-0">
                                    <Typography.Text className="!text-blue-600 !font-bold !text-2xl !capitalize">{truncateText(corner.blue.name)}</Typography.Text>
                                    <Typography.Text className="!text-blue-600 !font-bold !text-3xl !capitalize">{truncateText(corner.blue.kontingen)}</Typography.Text>
                                </div>
                                <div className="col-span-2 flex !flex-col items-center">
                                    <Typography.Text className="!font-bold !text-7xl">{timer.minute} : {timer.second}</Typography.Text>
                                </div>
                                <div className="col-span-3 flex !flex-col !space-y-0 text-end">
                                    <Typography.Text className="!text-red-600 !font-bold !text-2xl !capitalize">{truncateText(corner.red.name)}</Typography.Text>
                                    <Typography.Text className="!text-red-600 !font-bold !text-3xl !capitalize">{truncateText(corner.red.kontingen)}</Typography.Text>
                                </div>
                            </div>
                            <div className="grid grid-cols-9 gap-1">
                                <div className={`flex col-span-4 justify-center items-center !shadow-xl ${winner === 2 ? "!inset-shadow-sm inset-shadow-black bg-blueCorner" : "border-2 border-blue-500"} py-8`}>
                                    <Typography.Title className={`!text-[1900%] !text-shadow-lg/20 ${winner === 2 && "!text-white"} !font-bold !my-0 !mb-9`}>{score.blue}</Typography.Title>
                                </div>
                                <div className="flex flex-col space-y-9">
                                    {Array.from({ length: 3 }, (_, i) => (
                                        <React.Fragment key={i}>
                                            <div className={`flex flex-row justify-center items-center border-1 border-gray-300 py-4 ${(round - 1) === i && '!bg-green-600'} !shadow-md`}>
                                                <Typography.Text className={`!font-bold !text-6xl ${(round - 1) === i && '!text-white'}`}>
                                                    {i === 0 ? "I" : (i === 1 ? "II" : "III")}
                                                </Typography.Text>
                                            </div>
                                        </React.Fragment>
                                    ))}
                                </div>
                                <div className={`flex col-span-4 justify-center items-center !shadow-xl ${winner === 1 ? "!inset-shadow-sm inset-shadow-black bg-redCorner" : "border-2 border-red-500"} py-8`}>
                                    <Typography.Title className={`!text-[1900%] !font-bold !text-shadow-lg/20 ${winner === 1 && "!text-white"} !my-0 !mb-9`}>{score.red}</Typography.Title>
                                </div>
                            </div>
                            <div className="grid grid-cols-8 gap-1">
                                {/* Blue Corner */}
                                <div className="flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <DropIcon style={{ fontSize: "55px" }} />
                                    <Typography.Text className="!text-blue-600 !font-bold !text-5xl">{score.drop.blue.count}</Typography.Text>
                                </div>
                                <div className="flex flex-row justify-center space-x-5 items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <FingerIcon className="!rotate-270" style={{ fontSize: "50px" }} />
                                    <Typography.Text className="!text-blue-600 !font-bold !text-5xl">{score.bina.blue[round - 1].count}</Typography.Text>
                                </div>
                                <div className="flex flex-row justify-center space-x-5 items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <FingerIcon className="" style={{ fontSize: "50px" }} />
                                    <Typography.Text className="!text-blue-600 !font-bold !text-5xl">{score.hukum.blue[round - 1].count}</Typography.Text>
                                </div>
                                <div className="flex flex-row justify-center space-x-5 items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <WarningIcon className="" style={{ fontSize: "50px" }} />
                                    <Typography.Text className="!text-blue-600 !font-bold !text-5xl">{score.warning.blue.count}</Typography.Text>
                                </div>
                                {/* Blue Corner */}
                                {/* Red Corner */}
                                <div className="flex flex-row justify-center space-x-5 items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <Typography.Text className="!text-red-600 !font-bold !text-5xl">{score.warning.red.count}</Typography.Text>
                                    <WarningIcon className="" style={{ fontSize: "50px" }} />
                                </div>
                                <div className="flex flex-row justify-center space-x-5 items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <Typography.Text className="!text-red-600 !font-bold !text-5xl">{score.hukum.red[round - 1].count}</Typography.Text>
                                    <FingerIcon className="" style={{ fontSize: "50px" }} />
                                </div>
                                <div className="flex flex-row justify-center space-x-5 items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <Typography.Text className="!text-red-600 !font-bold !text-5xl">{score.bina.red[round - 1].count}</Typography.Text>
                                    <FingerIcon className="!rotate-270" style={{ fontSize: "50px" }} />
                                </div>
                                <div className="flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <Typography.Text className="!text-red-600 !font-bold !text-5xl">{score.drop.red.count}</Typography.Text>
                                    <DropIcon style={{ fontSize: "55px" }} />
                                </div>
                                {/* Red Corner */}
                            </div>
                            <div className="grid grid-cols-7 gap-3">

                                {Array.from({ length: 3 }, (_, i) => (
                                    <React.Fragment key={i}>
                                        <div className={`flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md ${newJudgeScore.blue.punch?.[i + 1] === true && "animate-[blink_1s_linear_forwards]"}`}>
                                            <Typography.Text className="!font-bold !text-5xl uppercase">j{i + 1}</Typography.Text>
                                        </div>
                                    </React.Fragment>
                                ))}
                                <div className="flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <PunchIcon style={{ fontSize: "50px" }} />
                                </div>
                                {Array.from({ length: 3 }, (_, i) => (
                                    <React.Fragment key={i}>
                                        <div className={`flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md ${newJudgeScore.red.punch?.[i + 1] === true && "animate-[blink_1s_linear_forwards]"}`}>
                                            <Typography.Text className="!font-bold !text-5xl uppercase">j{i + 1}</Typography.Text>
                                        </div>
                                    </React.Fragment>
                                ))}

                                {Array.from({ length: 3 }, (_, i) => (
                                    <React.Fragment key={i}>
                                        <div className={`flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md ${newJudgeScore.blue.kick?.[i + 1] === true && "animate-[blink_1s_linear_forwards]"}`}>
                                            <Typography.Text className="!font-bold !text-5xl uppercase">j{i + 1}</Typography.Text>
                                        </div>
                                    </React.Fragment>
                                ))}
                                <div className="flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <KickIcon style={{ fontSize: "50px" }} />
                                </div>
                                {Array.from({ length: 3 }, (_, i) => (
                                    <React.Fragment key={i}>
                                        <div className={`flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md ${newJudgeScore.red.kick?.[i + 1] === true && "animate-[blink_1s_linear_forwards]"}`}>
                                            <Typography.Text className="!font-bold !text-5xl uppercase">j{i + 1}</Typography.Text>
                                        </div>
                                    </React.Fragment>
                                ))}

                            </div>
                        </div>
                    </>
                )}

        </>
    )
})

export default React.memo(NilaiTanding);