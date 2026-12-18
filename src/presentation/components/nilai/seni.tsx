import { getScoreSeni } from "@/application/actions/nilai";
import { socketHosts, useWebSocket } from "@/presentation/context/SocketContext";
import { useApp } from "@/presentation/stores/appStore";
import { useAuth } from "@/presentation/stores/authStore";
import { useMatch } from "@/presentation/stores/matchStore";
import { truncateText } from "@/shared/utils/globals";
import { scoringComponent } from "@/domain/categorySelection";
import { Avatar, Skeleton, Typography } from "antd";
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
const NilaiSeni = forwardRef((_props, /** @type {React.ForwardedRef<unknown>} */ ref) => {
    const redirect = useNavigate();

    const [median, setMedian] = useState([]);
    const { isLoading, setIsLoading, setNotifier } = useApp();
    const user = useAuth(s => s.user);
    const [avatar, setAvatar] = useState(["A", "B"]);
    const [timer, setTimer] = useState({ minute: "00", second: "00" });
    const { categoryID, setKategori, setGolongan, setPartai, setJadwalID } = useMatch();
    /** @type {[{subtotal : any}[] | any[], (value : {subtotal : any}[] | any[]) => void]} */
    const [judgeScore, setJudgeScore] = useState([]);
    const [score, setScore] = useState({
        total: "0.000",
        dev: "0.00000000",
        penalty: "0.00",
        median: "0.000",
    });
    const [athlete, setAthlete] = useState({ name: "Nama Atlet", kontingen: "Nama Kontingen" });
    const [corner, setCorner] = useState(1);
    const timeoutRef = useRef(null);
    const webSocket = useWebSocket();
    const [idKategori, setIdKategori] = useState(categoryID);

    const getScore = async (/** @type {string} */ categoryIDs) => {
        if (!categoryIDs) return;
        setTimer({ minute: "00", second: "00" });
        setIsLoading(true);
        await getScoreSeni({ eventID: user?.event_id, arena: user?.arena, categoryID: categoryIDs })
            .then((response) => {
                setKategori(response.data.kategori);
                setGolongan(`${response.data.gender} ${response.data.golongan}`);
                setAthlete({ name: response.data.athletes, kontingen: response.data.kontingen });
                setMedian(response.data.score.medianJudges);
                setCorner(parseInt(response.data.status));
                setScore({
                    total: response.data.score.total,
                    dev: response.data.score.dev,
                    penalty: response.data.score.penalty,
                    median: response.data.score.median,
                });
                setJudgeScore(response.data.score.judge);
                setJadwalID(response.data.id);
                setPartai(response.data.partai);
            })
            .catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setIsLoading(false));
    }

    useEffect(() => {
        if (idKategori) {
            getScore(idKategori);
        }
    }, []);

    useEffect(() => {
        const initialName = athlete.name.split(", ");
        const newAvatar = initialName.map(item => {
            return item.charAt(0);
        });
        setAvatar(newAvatar);
        console.log({ athlete });
    }, [athlete]);

    useImperativeHandle(ref, () => ({
        reload: () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        }
    }));

    useEffect(() => {
        const messages = webSocket.messages?.[socketHosts.annoucer];
        const announcerTrigger = messages?.trigger ? messages?.trigger : null;
        if (announcerTrigger !== null && (announcerTrigger === "jadwal" || announcerTrigger === "match" || announcerTrigger === "corner")) {
            if (scoringComponent(messages, useMatch.getState()) === "seni") {
                useMatch.getState().setMatchCategory(messages);
                setIdKategori(useMatch.getState().categoryID);
                getScore(useMatch.getState().categoryID);
                console.log({ messages });
            }
        }
    }, [webSocket.messages?.[socketHosts.annoucer]]);

    useEffect(() => {

        const timerMessage = webSocket.messages[socketHosts.timer];
        if (timerMessage?.trigger && timerMessage.trigger === "timer") {
            setTimer({ minute: timerMessage.timer.minute, second: timerMessage.timer.second });
        }


        const jadwalMessage = webSocket.messages?.[socketHosts.jadwal];
        if (jadwalMessage) {
            if (jadwalMessage?.status === "ok") {
                setScore({
                    total: jadwalMessage.data.score.total,
                    dev: jadwalMessage.data.score.dev,
                    penalty: jadwalMessage.data.score.penalty,
                    median: jadwalMessage.data.score.median,
                });
                setJudgeScore(jadwalMessage.data.score.judge);
            }
            if (jadwalMessage?.status === "error") {
                setNotifier({ type: "error", description: "Socket error : " + jadwalMessage?.message });
            }
        }
    }, [
        webSocket.messages?.[socketHosts.jadwal],
        webSocket.messages?.[socketHosts.timer]?.id,
    ]);

    document.title = "Nilai Seni";

    return (
        <div className="flex flex-col !space-y-5 px-2">
            {isLoading ? (
                <>
                    <div className="flex flex-row justify-between items-center">
                        <Skeleton.Avatar active size={70} />
                        <div className="flex flex-col text-end">
                            <Skeleton.Input active className="mb-1" />
                            <Skeleton.Input active />
                        </div>
                    </div>
                    <div className="grid grid-cols-6 gap-3">
                        <div className="flex flex-col col-span-2 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Skeleton.Input active className="mb-3" />
                            <Skeleton.Input active className="!h-[150px] !w-[100%]" />
                        </div>
                        <div className="flex flex-col col-span-2 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Skeleton.Input active className="mb-3" />
                            <Skeleton.Input active className="!h-[150px] !w-[100%]" />
                        </div>
                        <div className="flex flex-col col-span-2 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Skeleton.Input active className="mb-3" />
                            <Skeleton.Input active className="!h-[150px] !w-[100%]" />
                        </div>
                        <div className="flex col-span-4 flex-col justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Skeleton.Input active className="mb-3" />
                            <Skeleton.Input active className="!h-[150px] !w-[100%]" />
                        </div>
                        <div className="flex flex-col col-span-2 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Skeleton.Input active className="mb-3" />
                            <Skeleton.Input active className="!h-[150px] !w-[100%]" />
                        </div>
                        <div className="flex col-span-6 flex-col justify-center items-center space-y-2 !p-0">
                            <div className="flex flex-row justify-between items-start space-x-2 !p-0 !w-full !h-full">
                                <Skeleton.Input active className="!h-[200%] !w-[100%]" />
                                <Skeleton.Input active className="!h-[200%] !w-[100%]" />
                            </div>
                        </div>
                    </div>
                </>
            ) : (
                <>
                    <div ref={timeoutRef} className="flex flex-row justify-between items-center">
                        <Avatar.Group size={{ xl: 70 }}>
                            {avatar.map(value => (
                                <Avatar className={`${corner === 2 ? "!bg-blue-600" : "!bg-red-600"} !font-bold !shadow-md`}>{value}</Avatar>
                            ))}
                        </Avatar.Group>
                        <div className="flex flex-col text-end">
                            <Typography.Text className={`!font-bold !text-3xl !mb-0 !capitalize ${corner === 2 ? "!text-blue-600" : "!text-red-600"}`}>
                                {truncateText(athlete.name, 30)}
                            </Typography.Text>
                            <Typography.Text className={`!font-bold !text-4xl !mb-0 !capitalize ${corner === 2 ? "!text-blue-600" : "!text-red-600"}`}>
                                {truncateText(athlete.kontingen)}
                            </Typography.Text>
                        </div>
                    </div>
                    <div className="grid grid-cols-6 gap-x-3 gap-y-7">
                        <div className="flex flex-col col-span-2 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Typography.Text className="!font-bold !text-2xl !mb-0 !uppercase !mb-auto">total score</Typography.Text>
                            <Typography.Text className="!font-bold !text-[800%] !mb-0 !capitalize">
                                {score.total}
                            </Typography.Text>
                        </div>
                        <div className="flex flex-col col-span-2 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Typography.Text className="!font-bold !text-2xl !mb-0 !uppercase !mb-auto">median</Typography.Text>
                            <Typography.Text className="!font-bold !text-[800%] !mb-0 !capitalize">
                                {score.median}
                            </Typography.Text>
                        </div>
                        <div className="flex flex-col col-span-2 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Typography.Text className="!font-bold !text-2xl !mb-0 !uppercase !mb-auto">penalty</Typography.Text>
                            <Typography.Text className="!font-bold !text-[800%] !mb-0 !capitalize">
                                {score.penalty}
                            </Typography.Text>
                        </div>
                        <div className="flex col-span-4 flex-col justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Typography.Text className="!font-bold !text-2xl !mb-0 !uppercase !mb-auto">deviation</Typography.Text>
                            <Typography.Text className="!font-bold !text-[800%] !mb-0 !capitalize">
                                {score.dev}
                            </Typography.Text>
                        </div>
                        <div className="flex flex-col col-span-2 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Typography.Text className="!font-bold !text-[800%] !mb-0 !capitalize">
                                {timer.minute} : {timer.second}
                            </Typography.Text>
                        </div>
                        <div className="flex col-span-6 flex-col justify-center items-center space-y-2 !p-0">
                            <div className="flex flex-row justify-between items-start space-x-2 !p-0 !w-full !h-full">
                                {judgeScore.map((item, i) => {
                                    if (item !== null) {
                                        return (
                                            <React.Fragment key={i}>
                                                <div className={`flex flex-col border-1 border-gray-300 !shadow-md p-2 justify-center items-center !w-full !h-full ${(median?.[0] === (i + 1) || median?.[1] === (i + 1)) && '!bg-red-200'}`}>
                                                    <Typography.Text className="!font-bold !text-md !mb-0 !uppercase !mb-3">Judge {i + 1}</Typography.Text>
                                                    <Typography.Text className="!font-bold !text-2xl !mb-0 !capitalize">
                                                        {item.subtotal}
                                                    </Typography.Text>
                                                </div>
                                            </React.Fragment>
                                        )
                                    }
                                })}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
});

export default React.memo(NilaiSeni);