import { Badge, Button, Flex, Skeleton, Space, Spin, Typography } from "antd";
import { useParams } from "react-router-dom"
import { DropIcon, FingerIcon, KickIcon, PunchIcon, WarningIcon } from "../media/icons";
import React, { useEffect, useState } from "react";
import Item from "antd/es/list/Item";
import { useApp } from "@/hooks/appStore";
import ModalVerificaton from "../ui/ModalVerification";
import { findMostDominatedValue } from "@/utils/globals";

export default function NilaiTanding() {

    document.title = "Nilai Tanding";

    const { kategoriID, jadwalID } = useParams();
    const [openModal, setOpenModal] = useState(true);
    const [verificationResult, setVerificationResult] = useState([
        { value: 0 },
        { value: null },
        { value: null },
    ]);

    const [validationResult, setValidationResult] = useState(null);

    const [round, setRound] = useState(1);
    const [newJudgeScore, setNewJudgeScore] = useState({ red: null, blue: 2 });
    const [validationType, setValidationType] = useState("");

    const [score, setScore] = useState({
        red: -1,
        blue: -1,
        drop: {
            red: { count: 0, value: 0 },
            blue: { count: 0, value: 0 },
        },
        bina: {
            red: [
                { count: 0, value: 0 },
                { count: 1, value: 0 },
                { count: 0, value: 0 },
            ],
            blue: [
                { count: 0, value: 0 },
                { count: 1, value: 0 },
                { count: 0, value: 0 },
            ],
        },
        hukum: {
            red: [
                { count: 1, value: -1 },
                { count: 0, value: 0 },
                { count: 0, value: 0 },
            ],
            blue: [
                { count: 1, value: -1 },
                { count: 0, value: 0 },
                { count: 0, value: 0 },
            ],
        },
        warning: {
            red: { count: 0, value: 0 },
            blue: { count: 0, value: 0 },
        }
    });

    const updateScore = (newScore) => {
        const colors = ['red', 'blue'];
        const total = { red: 0, blue: 0 };

        ['drop', 'bina', 'hukum', 'warning'].forEach(category => {
            colors.forEach(color => {
                if (Array.isArray(newScore[category][color])) {
                    newScore[category][color].forEach(item => {
                        total[color] += item.value;
                    });
                } else {
                    total[color] += newScore[category][color].value;
                }
            });
        });

        // Set the new score including updated red and blue
        setScore(prev => ({
            ...newScore,
            red: total.red,
            blue: total.blue,
        }));
    };

    /**
     * 
     * @param {"warning" | "drop" | "bina" | "hukum"} type 
     * @param {"red" | "blue"} corner 
     * @param {number} round 
     * @param {{count : number, value : number}} scores
     */
    const handleScoreChange = (type, corner, round, scores) => {
        const newScore = structuredClone(score);

        if (type === "drop" || type === "warning") {
            newScore[type][corner].count += scores.count;
            newScore[type][corner].value += scores.value;
        }

        if (type === "bina" || type === "hukum") {
            newScore[type][corner][round].count += scores.count;
            newScore[type][corner][round].value += scores.value;
        }

        updateScore(newScore);
    }

    // console.log({ params: kategoriID, jadwalID: jadwalID });

    const handleModalClose = () => setVerificationResult([
        { value: null },
        { value: null },
        { value: null },
    ]);

    const isLoading = useApp((state) => state.isLoading);
    const setIsLoading = useApp((state) => state.setIsLoading);

    useEffect(() => {
        const result = findMostDominatedValue(verificationResult);

        setIsLoading(true);

        setValidationResult(result);

        console.log({ result: result, verificationResult: verificationResult });

        if (verificationResult.some(item => item.value === null) === false) {
            setTimeout(() => {
                setOpenModal(false);
                setIsLoading(false);

                setTimeout(() => {
                    setNewJudgeScore((prev) => ({ ...prev, red: (prev.red !== null ? null : 1) }));
                    setTimeout(() => {
                        setNewJudgeScore((prev) => ({ ...prev, red: (prev.red !== null ? null : 1) }));
                        setTimeout(() => {
                            setNewJudgeScore((prev) => ({ ...prev, red: (prev.red !== null ? null : 1) }));
                            setTimeout(() => {
                                setNewJudgeScore((prev) => ({ ...prev, red: (prev.red !== null ? null : 1) }));
                                setTimeout(() => {
                                    setNewJudgeScore((prev) => ({ ...prev, red: (prev.red !== null ? null : 1) }));
                                }, 3000);
                            }, 3000);
                        }, 3000);
                    }, 3000);
                }, 3000);
            }, 3000);
        }
    }, [verificationResult]);

    useEffect(() => {
        setTimeout(() => {
            setVerificationResult((prev) => {
                const updated = [...prev];
                updated[1] = { value: 1 };
                return updated;
            });
        }, 1500);

        setTimeout(() => {
            setVerificationResult((prev) => {
                const updated = [...prev];
                updated[2] = { value: 1 };
                return updated;
            });
        }, 2500);

    }, []);

    useEffect(() => {
        setScore((prev) => ({
            ...prev,

        }));

    }, [score.bina, score.drop, score.hukum, score.warning]);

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
                <div className="flex flex-col space-y-3 px-2">
                    <div className="flex items-center justify-between">
                        <div className="flex !flex-col !space-y-1">
                            <Skeleton.Input active />
                            <Skeleton.Input active />
                        </div>
                        <div className="flex !flex-col !mx-auto items-center">
                            <Skeleton.Input active size={50} />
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
                        <div key={0} className="absolute top-60 left-10 z-50 animate-[fly_2s_linear_infinite] text-2xl font-bold text-yellow-600 whitespace-nowrap uppercase text-7xl">
                            +1
                        </div>
                        <div key={1} className="absolute top-60 right-10 z-50 animate-[fly_2s_linear_infinite] text-2xl font-bold text-yellow-600 whitespace-nowrap uppercase text-7xl">
                            +3
                        </div>
                        <div key={9999} className="flex flex-col space-y-3 px-2">
                            <div className="flex items-center justify-between">
                                <div className="flex !flex-col !space-y-0">
                                    <Typography.Text className="!text-blue-600 !font-bold !text-2xl !capitalize">Sudut Biru</Typography.Text>
                                    <Typography.Text className="!text-blue-600 !font-bold !text-3xl !capitalize">Kontingen Biru</Typography.Text>
                                </div>
                                <div className="flex !flex-col !mx-auto items-center">
                                    <Typography.Text className="!font-bold !text-7xl">00 : 00</Typography.Text>
                                </div>
                                <div className="flex !flex-col !space-y-0 text-end">
                                    <Typography.Text className="!text-red-600 !font-bold !text-2xl !capitalize">Sudut Merah</Typography.Text>
                                    <Typography.Text className="!text-red-600 !font-bold !text-3xl !capitalize">Kontingen Merah</Typography.Text>
                                </div>
                            </div>
                            <div className="grid grid-cols-9 gap-1">
                                <div className="flex col-span-4 bg-blueCorner justify-center items-center !shadow-xl !inset-shadow-sm inset-shadow-black">
                                    <Typography.Title className="!text-[1900%] !text-shadow-lg/20 !text-white !font-bold !mb-0">{score.blue}</Typography.Title>
                                </div>
                                <div className="flex flex-col space-y-4">
                                    {Array.from({ length: 3 }, (_, i) => (
                                        <React.Fragment key={i}>
                                            <div className={`flex flex-row justify-center space-x-3 items-center border-1 border-gray-300 p-2 ${(round - 1) === i && '!bg-green-600'} !shadow-md`}>
                                                <Typography.Text className={`!font-bold !text-5xl ${(round - 1) === i && '!text-white'}`}>
                                                    {i === 0 ? "I" : (i === 1 ? "II" : "III")}
                                                </Typography.Text>
                                            </div>
                                        </React.Fragment>
                                    ))}
                                </div>
                                <div className="flex col-span-4 bg-redCorner justify-center items-center !shadow-xl !inset-shadow-sm inset-shadow-black">
                                    <Typography.Title className="!text-[1900%] !font-bold !text-shadow-lg/20 !text-white !mb-0">{score.red}</Typography.Title>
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
                                    <Typography.Text className="!text-blue-600 !font-bold !text-5xl">{score.bina.blue[round].count}</Typography.Text>
                                </div>
                                <div className="flex flex-row justify-center space-x-5 items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <FingerIcon className="" style={{ fontSize: "50px" }} />
                                    <Typography.Text className="!text-blue-600 !font-bold !text-5xl">{score.hukum.blue[round].count}</Typography.Text>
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
                                    <Typography.Text className="!text-red-600 !font-bold !text-5xl">{score.hukum.red[round].count}</Typography.Text>
                                    <FingerIcon className="" style={{ fontSize: "50px" }} />
                                </div>
                                <div className="flex flex-row justify-center space-x-5 items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <Typography.Text className="!text-red-600 !font-bold !text-5xl">{score.bina.red[round].count}</Typography.Text>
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
                                        <div className="flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md animate-[blink_1s_linear_infinite]">
                                            <Typography.Text className="!font-bold !text-5xl uppercase">j{i + 1}</Typography.Text>
                                        </div>
                                    </React.Fragment>
                                ))}
                                <div className="flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <PunchIcon style={{ fontSize: "50px" }} />
                                </div>
                                {Array.from({ length: 3 }, (_, i) => (
                                    <React.Fragment key={i}>
                                        <div className="flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                                            <Typography.Text className="!font-bold !text-5xl uppercase">j{i + 1}</Typography.Text>
                                        </div>
                                    </React.Fragment>
                                ))}

                                {Array.from({ length: 3 }, (_, i) => (
                                    <React.Fragment key={i}>
                                        <div className="flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                                            <Typography.Text className="!font-bold !text-5xl uppercase">j{i + 1}</Typography.Text>
                                        </div>
                                    </React.Fragment>
                                ))}
                                <div className="flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                                    <KickIcon style={{ fontSize: "50px" }} />
                                </div>
                                {Array.from({ length: 3 }, (_, i) => (
                                    <React.Fragment key={i}>
                                        <div className={`flex flex-row space-x-5 justify-center items-center border-1 border-gray-300 p-2 !shadow-md ${newJudgeScore.red !== null && "animate-[blink_1s_linear_forwards]"}`}>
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
}