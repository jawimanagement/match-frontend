import { truncateText } from "@/utils/globals";
import { useEffect, useState } from "react";
import { Skeleton, Typography } from "antd"
import { useMatch } from "@/hooks/matchStore";
import { useAuth } from "@/hooks/authStore";
import { getFinalScoreSeni } from "@/api/action/nilai";
import { useApp } from "@/hooks/appStore";
import { CheckCircleOutlined, TrophyFilled } from "@ant-design/icons";

export default function FinalScoreSeni() {
    const [corner, setCorner] = useState({ blue: { name: "Sudut Biru", kontingen: "Kontingen Biru" }, red: { name: "Sudut Merah", kontingen: "Kontingen Merah" } });
    const { kategoriID } = useMatch();
    const { user } = useAuth();
    const setNotifier = useApp(s => s.setNotifier);
    const [loading, setLoading] = useState(false);
    const [winner, setWinner] = useState(0);
    const [score, setScore] = useState({
        "red": "0.000",
        "blue": "0.000",
        "time": {
            "red": "0",
            "blue": "0"
        },
        "dev": {
            "red": "0.00000000",
            "blue": "0.00000000"
        },
        "penalty": {
            "red": "0",
            "blue": "0"
        },
        "median": {
            "red": "0",
            "blue": "0"
        },
        "mean": {
            "red": "0",
            "blue": "0"
        }
    });

    const getFinalScore = async () => {
        setLoading(true);
        await getFinalScoreSeni({ eventID: user?.event_id, arena: user?.arena, kategoriID: kategoriID })
            .then((response) => {
                console.log({ response });
                setCorner({
                    blue: {
                        name: response.data.blue_corner,
                        kontingen: response.data.contingent_blue ?? "Kontingen Biru"
                    },
                    red: {
                        name: response.data.red_corner,
                        kontingen: response.data.contingent_red ?? "Kontingen Merah"
                    }
                });

                setScore(response.data.score);
                setWinner(parseInt(response.data.winner));

            }).catch((error) => setNotifier({ type: "error", description: error?.message }))
            .finally(() => setLoading(false));
    }

    useEffect(() => {
        getFinalScore();
    }, []);

    return (
        <div className="flex flex-col space-y-5 px-2">
            <div className="grid grid-cols-8 items-center justify-between">
                {loading ? (
                    <>
                        <div className="col-span-4 flex !flex-col !space-y-2">
                            <Skeleton.Input active />
                            <Skeleton.Input active />
                        </div>

                        <div className="col-span-4 flex !flex-col !space-y-2 text-end">
                            <Skeleton.Input active />
                            <Skeleton.Input active />
                        </div>
                    </>
                ) : (
                    <>
                        <div className="col-span-4 flex !flex-col !space-y-0">
                            <Typography.Text className="!text-blue-600 !font-bold !text-2xl !capitalize">{truncateText(corner.blue.name)}</Typography.Text>
                            <Typography.Text className="!text-blue-600 !font-bold !text-3xl !capitalize">{truncateText(corner.blue.kontingen)}</Typography.Text>
                        </div>

                        <div className="col-span-4 flex !flex-col !space-y-0 text-end">
                            <Typography.Text className="!text-red-600 !font-bold !text-2xl !capitalize">{truncateText(corner.red.name)}</Typography.Text>
                            <Typography.Text className="!text-red-600 !font-bold !text-3xl !capitalize">{truncateText(corner.red.kontingen)}</Typography.Text>
                        </div>
                    </>
                )}
            </div>
            <div className="grid grid-cols-14 items-center justify-center font-bold">
                <div className="flex flex-col col-span-5 justify-center items-center border-2 border-blue-600 p-3 !shadow-md">
                    {loading ? <Skeleton.Input className="!h-[60px] !w-full" active /> : (
                        <Typography.Text className="!text-6xl">{score.blue}</Typography.Text>
                    )}
                </div>
                <div className="flex flex-col col-span-4 justify-center items-center">
                    <Typography.Text className="!text-2xl !uppercase">Total Score</Typography.Text>
                </div>
                <div className="flex flex-col col-span-5 justify-center items-center border-2 border-red-600 p-3 !shadow-md">
                    {loading ? <Skeleton.Input className="!h-[60px] !w-full" active /> : (
                        <Typography.Text className="!text-6xl">{score.red}</Typography.Text>
                    )}
                </div>
            </div>
            <div className="grid grid-cols-14 items-center justify-center font-bold">
                <div className="flex flex-col col-span-5 justify-center items-center border-2 border-blue-600 p-3 !shadow-md">
                    {loading ? <Skeleton.Input className="!h-[60px] !w-full" active /> : (
                        <Typography.Text className="!text-6xl">{score.time.blue}</Typography.Text>
                    )}
                </div>
                <div className="flex flex-col col-span-4 justify-center items-center">
                    <Typography.Text className="!text-2xl !uppercase">Time performance</Typography.Text>
                </div>
                <div className="flex flex-col col-span-5 justify-center items-center border-2 border-red-600 p-3 !shadow-md">
                    {loading ? <Skeleton.Input className="!h-[60px] !w-full" active /> : (
                        <Typography.Text className="!text-6xl">{score.time.red}</Typography.Text>
                    )}
                </div>
            </div>
            <div className="grid grid-cols-14 items-center justify-center font-bold">
                <div className="flex flex-col col-span-5 justify-center items-center border-2 border-blue-600 p-3 !shadow-md">
                    {loading ? <Skeleton.Input className="!h-[60px] !w-full" active /> : (
                        <Typography.Text className="!text-6xl">{score.penalty.blue}</Typography.Text>
                    )}
                </div>
                <div className="flex flex-col col-span-4 justify-center items-center">
                    <Typography.Text className="!text-2xl !uppercase">Penalty</Typography.Text>
                </div>
                <div className="flex flex-col col-span-5 justify-center items-center border-2 border-red-600 p-3 !shadow-md">
                    {loading ? <Skeleton.Input className="!h-[60px] !w-full" active /> : (
                        <Typography.Text className="!text-6xl">{score.penalty.red}</Typography.Text>
                    )}
                </div>
            </div>
            <div className="grid grid-cols-14 items-center justify-center font-bold">
                <div className="flex flex-col col-span-5 justify-center items-center border-2 border-blue-600 p-3 !shadow-md">
                    {loading ? <Skeleton.Input className="!h-[60px] !w-full" active /> : (
                        <Typography.Text className="!text-6xl">{score.dev.blue}</Typography.Text>
                    )}
                </div>
                <div className="flex flex-col col-span-4 justify-center items-center">
                    <Typography.Text className="!text-2xl !uppercase">Deviation</Typography.Text>
                </div>
                <div className="flex flex-col col-span-5 justify-center items-center border-2 border-red-600 p-3 !shadow-md">
                    {loading ? <Skeleton.Input className="!h-[60px] !w-full" active /> : (
                        <Typography.Text className="!text-6xl">{score.dev.red}</Typography.Text>
                    )}
                </div>
            </div>
            <div className="flex flex-col items-center justify-center my-4">
                <div className={`flex flex-row justify-center items-center ${winner === 0 ? "bg-yellow-600" : (winner === 1 ? "bg-red-600" : "bg-blue-600")} py-6 px-10 !shadow-md !min-w-sm`}>
                    {winner > 0 && <TrophyFilled className="!text-white !text-5xl !mx-3 !my-auto" />} <Typography.Text className="!text-6xl !uppercase !text-white !mx-3 !my-auto !font-bold">{winner === 0 ? "DRAW" : (winner === 1 ? "RED CORNER" : "BLUE CORNER")}</Typography.Text>
                </div>
            </div>
        </div>
    )
}