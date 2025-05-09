import { getJadwalTGR } from "@/api/action/dewan";
import { socketHosts, useWebSocket } from "@/context/SocketContext";
import { useApp } from "@/hooks/appStore";
import { useAuth } from "@/hooks/authStore";
import { useMatch } from "@/hooks/matchStore";
import { truncateText } from "@/utils/globals";
import { gandaSoloJurusType, tunggalReguJurusType } from "@/utils/jurus";
import { gandaSoloIDS, tunggalReguIDS } from "@/utils/kategori";
import { Avatar, Skeleton, Typography } from "antd";
import React, { useEffect, useRef, useState } from "react";

export default function DewanSeni() {
    const [median, setMedian] = useState([]);
    const [judgeCount, setJudgeCount] = useState(10);
    const [athletes, setAthletes] = useState({ name: "Pesilat", kontingen: "Kontingen" });
    const [corner, setCorner] = useState(1);
    const [avatar, setAvatar] = useState(["O", "W", "I"]);
    const { isLoading, setIsLoading, setNotifier } = useApp();
    const [timer, setTimer] = useState({ minute: "00", second: "00" });
    const { user } = useAuth();
    /** @type {[import("@/utils/jurus").JurusArrayProps[], (value : import("@/utils/jurus").JurusArrayProps[]) => void]} */
    const [jurusType, setJurusType] = useState(tunggalReguJurusType); //
    const [judgeScore, setJudgeScore] = useState([]);
    /** @type {[{median : any, dev : any, total : any, penalty : any}, (value : {median : any, dev : any, total : any, penalty : any}) => void]} */
    const [finalScore, setFinalScore] = useState({
        median: 0.00,
        dev: 0.00000000,
        total: 0.000,
        penalty: 0.00,
    });
    const timeoutRef = useRef(null);
    const { kategoriID, setKategoriID, setKategori, setGolongan } = useMatch();
    const webSocket = useWebSocket();
    const [iDKategori, setIDKategori] = useState(kategoriID);
    const [jadwalID, setJadwalID] = useState(null);

    const getScheduleTGR = async (/** @type {string} */ kategoriIDS) => {
        await getJadwalTGR({ eventID: user?.event_id, arena: user?.arena, kategoriID: kategoriIDS, userID: user?.id })
            .then((response) => {
                setAthletes(() => ({ name: response.data.athletes, kontingen: response.data.kontingen }));
                setCorner(parseInt(response.data.status));
                // @ts-ignore
                if (tunggalReguIDS.includes(kategoriID)) {
                    setJurusType(tunggalReguJurusType);
                }
                // @ts-ignore
                if (gandaSoloIDS.includes(kategoriID)) {
                    setJurusType(gandaSoloJurusType);
                }

                if (response.data.id !== jadwalID) {
                    console.log({ newJadwalID: response.data.id, previousID: jadwalID });
                    setJadwalID(response.data.id);
                };

                if (response.data.id !== jadwalID) {
                    console.log({ newKategoriID: response.data.kategori_id, previousID: iDKategori });
                    setKategoriID(response.data.kategori_id);
                };

                setKategori(`${response.data.kategori}`);
                setGolongan(`${response.data.gender} ${response.data.golongan}`);

                setJudgeScore(Array.from(response.data.score.judge).filter(item => item !== null));
                setFinalScore({
                    median: response.data.score.median,
                    dev: response.data.score.dev,
                    total: response.data.score.total,
                    penalty: response.data.score.penalty?.total ?? 0.00,
                });

                setMedian(Array.from(response.data.score.medianJudges));

            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }));
    }


    useEffect(() => { setIDKategori(kategoriID) }, [kategoriID]);

    useEffect(() => {

        console.log({ firstMount: true });

        setTimer({ minute: "00", second: "00" });

        setIsLoading(true);

        const firstFetch = async () => {
            await getScheduleTGR(iDKategori);
            timeoutRef.current = setTimeout(firstFetch, 1500);
        }

        firstFetch();

        setTimeout(() => {
            setIsLoading(false);
        }, 1000);

        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, [iDKategori]);

    useEffect(() => {
        const initialName = athletes.name.split(", ");
        const newAvatar = initialName.map(item => {
            return item.charAt(0);
        });
        setAvatar(newAvatar);
    }, [athletes]);

    useEffect(() => {
        if (judgeScore.length < 1) {
            setIsLoading(true);
        } else {
            if (judgeScore.length % 2 !== 0) setIsLoading(true);
            if (judgeScore.length % 2 === 0) setIsLoading(false);
        }
    }, [judgeScore]);

    useEffect(() => {
        const timerMessage = webSocket.messages[socketHosts.timer];
        if (timerMessage?.trigger && timerMessage.trigger === "timer") {
            setTimer({ minute: timerMessage.timer.minute, second: timerMessage.timer.second });
        }
    }, [webSocket.messages]);

    return (
        <React.Fragment key={1}>
            <>
                {isLoading === true ? (
                    <div className="flex flex-col space-y-3 px-2">
                        <div className="flex flex-row justify-between items-center">
                            <Skeleton.Avatar active size={55} />
                            <div className="flex flex-col text-end ml-auto">
                                <Skeleton.Input active className="mb-1" />
                                <Skeleton.Input active />
                            </div>
                        </div>
                        <div className="flex flex-col space-y-2">
                            <div className="flex flex-row justify-between items-start space-x-2 !p-0 !w-full !h-full">
                                {Array.from({ length: judgeCount }, (_, i) => (
                                    <>
                                        <React.Fragment key={i}>
                                            <div className={`flex flex-col border-1 border-gray-300 !shadow-md !bg-white p-2 justify-center items-center !w-full !h-full bg-gray-200`}>
                                                <Typography.Text className="!font-bold !text-md !mb-0 !uppercase">Judge {i + 1}</Typography.Text>
                                            </div>
                                        </React.Fragment>
                                    </>
                                ))}
                            </div>
                            {/* Loop jususType over here */}
                            <div className={`flex flex-col space-y-2 border-1 border-gray-300 !shadow-md !bg-white p-1 justify-center items-center !w-full !h-full`}>
                                <Skeleton.Input active className="!w-full" />
                            </div>
                            <div className="flex flex-row justify-between items-start space-x-2 !p-0 !w-full !h-full">
                                {Array.from({ length: judgeCount }, (_, i) => (
                                    <>
                                        <React.Fragment key={i}>
                                            <div className={`flex flex-col border-1 border-gray-300 !shadow-md !bg-white p-2 justify-center items-center !w-full !h-full`}>
                                                <Skeleton.Input active className="!w-full" />
                                            </div>
                                        </React.Fragment>
                                    </>
                                ))}
                            </div>
                            <div className={`flex flex-col space-y-2 border-1 border-gray-300 !shadow-md !bg-white p-1 justify-center items-center !w-full !h-full`}>
                                <Skeleton.Input active className="!w-full" />
                            </div>
                            <div className="flex flex-row justify-between items-start space-x-2 !p-0 !w-full !h-full">
                                {Array.from({ length: judgeCount }, (_, i) => (
                                    <>
                                        <React.Fragment key={i}>
                                            <div className={`flex flex-col border-1 border-gray-300 !shadow-md !bg-white p-2 justify-center items-center !w-full !h-full`}>
                                                <Skeleton.Input active className="!w-full" />
                                            </div>
                                        </React.Fragment>
                                    </>
                                ))}
                            </div>
                            {/* Loop jususType over here */}
                            <div className={`flex flex-col border-1 border-gray-300 !shadow-md !bg-white p-1 justify-center items-center !w-full !h-full`}>
                                <Skeleton.Input active className="!w-full" />
                            </div>
                            <div className="flex flex-row justify-between items-start space-x-2 !p-0 !w-full !h-full">
                                {Array.from({ length: judgeCount }, (_, i) => (
                                    <>
                                        <React.Fragment key={i}>
                                            <div className={`flex flex-col border-1 border-gray-300 !shadow-md !bg-white p-2 justify-center items-center !w-full !h-full`}>
                                                <Skeleton.Input active className="!w-full" />
                                            </div>
                                        </React.Fragment>
                                    </>
                                ))}
                            </div>
                        </div>
                        <div className="grid grid-cols-6 grid-rows-2 gap-2">
                            <div className="col-span-2 flex flex-col items-center justify-between !shadow-md !bg-white p-3">
                                <Typography.Text className="!font-bold !uppercase !mb-2">median</Typography.Text>
                                <div className="flex items-center">
                                    <Skeleton.Input active className="!w-full" />
                                </div>
                            </div>
                            <div className="col-span-2 flex flex-col items-center justify-between !shadow-md !bg-white p-3">
                                <Typography.Text className="!font-bold !uppercase !mb-2">penalty</Typography.Text>
                                <div className="flex items-center">
                                    <Skeleton.Input active className="!w-full" />
                                </div>
                            </div>
                            <div className="col-span-2 row-span-2 flex flex-col items-center justify-center !shadow-md !bg-white p-3">
                                <Skeleton.Input active className="!h-full !w-full" />
                            </div>
                            <div className="col-span-2 flex flex-col items-center justify-center !shadow-md !bg-white p-3">
                                <Skeleton.Input active className="!w-full !h-full" />
                            </div>
                            <div className="col-span-2 flex flex-col items-center justify-between !shadow-md !bg-white p-3">
                                <Typography.Text className="!font-bold !uppercase !mb-2">deviation</Typography.Text>
                                <div className="flex items-center">
                                    <Skeleton.Input active className="!w-full" />
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col space-y-1 px-2">
                        <div className="flex flex-row justify-between items-center">
                            <Avatar.Group size={{ xl: 55 }} className="!mr-auto">
                                {avatar.map((item) => (
                                    <Avatar className={`${corner === 1 ? "!bg-red-600" : "!bg-blue-600"} !font-bold !shadow-md`}>{item}</Avatar>
                                ))}
                            </Avatar.Group>
                            <div className="flex flex-col text-end ml-auto">
                                <Typography.Text className={`!font-bold !text-2xl !mb-0 !capitalize ${corner === 1 ? "!text-red-600" : "!text-blue-600"}`}>{truncateText(athletes.name, 35)}</Typography.Text>
                                <Typography.Text className={`!font-bold !text-3xl !mb-0 !capitalize ${corner === 1 ? "!text-red-600" : "!text-blue-600"}`}>{truncateText(athletes.kontingen)}</Typography.Text>
                            </div>
                        </div>
                        <div className={`flex flex-col space-y-${jurusType.length === 3 ? "3" : "1"}`}>
                            <div className="flex flex-row justify-between items-start space-x-2 !p-0 !w-full !h-full">
                                {judgeScore.map((_, i) => (
                                    <>
                                        <React.Fragment key={i}>
                                            <div className={`flex flex-col border-1 border-gray-300 !shadow-md p-2 justify-center items-center !w-full !h-full ${(median[0] === (i + 1) || median[1] === (i + 1)) ? '!bg-red-200' : "bg-white"}`}>
                                                <Typography.Text className="!font-bold !text-md !mb-0 !uppercase">Judge {i + 1}</Typography.Text>
                                            </div>
                                        </React.Fragment>
                                    </>
                                ))}
                            </div>
                            {/* Loop jususType over here */}
                            {jurusType.map(item => (
                                <React.Fragment key={item.key}>
                                    <div className={`flex flex-row !bg-black space-x-2 border-1 border-gray-300 !shadow-md p-1 justify-center items-center !w-full !h-full`}>
                                        <Typography.Text className="!font-bold !text-md !mb-0 !uppercase !text-white">{item.title.id}</Typography.Text>
                                        {item.title.en && <Typography.Text className="!text-xs !mb-0 !uppercase !italic !text-white">{item.title.en}</Typography.Text>}
                                    </div>
                                    <div className="flex flex-row justify-between items-start space-x-2 !p-0 !w-full !h-full">
                                        {judgeScore.map((score, i) => (
                                            <>
                                                <React.Fragment key={i}>
                                                    <div className={`flex flex-col border-1 border-gray-300 !shadow-md p-2 justify-center items-center !w-full !h-full ${(median[0] === (i + 1) || median[1] === (i + 1)) ? '!bg-red-200' : "!bg-white"}`}>
                                                        <Typography.Text className="!font-bold !text-xl !mb-0 !uppercase">{score?.[item.key] ? score[item.key] : "0.00"}</Typography.Text>
                                                    </div>
                                                </React.Fragment>
                                            </>
                                        ))}
                                    </div>
                                </React.Fragment>
                            ))}
                        </div>
                        <div className="grid grid-cols-6 grid-rows-2 gap-2">
                            <div className="col-span-2 flex flex-col items-center justify-between !shadow-md !bg-white p-3">
                                <Typography.Text className="!font-bold !uppercase !mb-2">median</Typography.Text>
                                <div className="flex items-center">
                                    <Typography.Text className="!font-bold !uppercase !text-5xl">{finalScore.median}</Typography.Text>
                                </div>
                            </div>
                            <div className="col-span-2 flex flex-col items-center justify-between !shadow-md !bg-white p-3">
                                <Typography.Text className="!font-bold !uppercase !mb-2">penalty</Typography.Text>
                                <div className="flex items-center">
                                    <Typography.Text className="!font-bold !uppercase !text-5xl">{finalScore.penalty}</Typography.Text>
                                </div>
                            </div>
                            <div className="col-span-2 row-span-2 flex flex-col items-center justify-center !shadow-md !bg-white p-3">
                                <Typography.Text className="!font-bold !uppercase !text-8xl">{finalScore.total}</Typography.Text>
                            </div>
                            <div className="col-span-2 flex flex-col items-center justify-center !shadow-md !bg-white p-3">
                                <Typography.Text className="!font-bold !uppercase !text-6xl">{timer.minute} : {timer.second}</Typography.Text>
                            </div>
                            <div className="col-span-2 flex flex-col items-center justify-between !shadow-md !bg-white p-3">
                                <Typography.Text className="!font-bold !uppercase !mb-2">deviation</Typography.Text>
                                <div className="flex items-center">
                                    <Typography.Text className="!font-bold !uppercase !text-5xl">{finalScore.dev}</Typography.Text>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </>
        </React.Fragment>
    )
}