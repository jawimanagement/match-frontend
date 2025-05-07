import { useApp } from "@/hooks/appStore";
import { tunggalReguJurusType } from "@/utils/jurus";
import { Avatar, Skeleton, Typography } from "antd";
import React, { useEffect, useState } from "react";

export default function DewanSeni() {
    const [median, setMedian] = useState([3, 4]);
    const [judgeCount, setJudgeCount] = useState(6);
    const isLoading = useApp((state) => state.isLoading);
    const setIsLoading = useApp((state) => state.setIsLoading);
    /** @type {[import("@/utils/jurus").JurusArrayProps[], (value : import("@/utils/jurus").JurusArrayProps[]) => void]} */
    const [jurusType, setJurusType] = useState(tunggalReguJurusType);

    useEffect(() => {
        if (isLoading === true) {
            setTimeout(() => {
                setIsLoading(false);
            }, 3000);
        }
    }, [isLoading]);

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
                    <div className="flex flex-col space-y-3 px-2">
                        <div className="flex flex-row justify-between items-center">
                            <Avatar.Group size={{ xl: 55 }} className="!mr-auto">
                                <Avatar className={`!bg-red-600 !font-bold !shadow-md`}>O</Avatar>
                                <Avatar className="!bg-red-600 !font-bold !shadow-md">W</Avatar>
                                <Avatar className="!bg-red-600 !font-bold !shadow-md">I</Avatar>
                            </Avatar.Group>
                            <div className="flex flex-col text-end ml-auto">
                                <Typography.Text className={`!font-bold !text-2xl !mb-0 !capitalize !text-red-600`}>Onad, Wawan, Idris</Typography.Text>
                                <Typography.Text className={`!font-bold !text-3xl !mb-0 !capitalize !text-red-600`}>Nama Kontingen</Typography.Text>
                            </div>
                        </div>
                        <div className="flex flex-col space-y-2">
                            <div className="flex flex-row justify-between items-start space-x-2 !p-0 !w-full !h-full">
                                {Array.from({ length: judgeCount }, (_, i) => (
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
                                    <div className={`flex flex-col !bg-black space-y-2 border-1 border-gray-300 !shadow-md p-1 justify-center items-center !w-full !h-full`}>
                                        <Typography.Text className="!font-bold !text-md !mb-0 !uppercase !text-white">{item.title.id}</Typography.Text>
                                        {item.title.en && <Typography.Text className="!text-xs !mb-0 !uppercase !italic !text-white">{item.title.en}</Typography.Text>}
                                    </div>
                                    <div className="flex flex-row justify-between items-start space-x-2 !p-0 !w-full !h-full">
                                        {Array.from({ length: judgeCount }, (_, i) => (
                                            <>
                                                <React.Fragment key={i}>
                                                    <div className={`flex flex-col border-1 border-gray-300 !shadow-md p-2 justify-center items-center !w-full !h-full ${(median[0] === (i + 1) || median[1] === (i + 1)) ? '!bg-red-200' : "!bg-white"}`}>
                                                        <Typography.Text className="!font-bold !text-xl !mb-0 !uppercase">0.00</Typography.Text>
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
                                    <Typography.Text className="!font-bold !uppercase !text-5xl">0.00</Typography.Text>
                                </div>
                            </div>
                            <div className="col-span-2 flex flex-col items-center justify-between !shadow-md !bg-white p-3">
                                <Typography.Text className="!font-bold !uppercase !mb-2">penalty</Typography.Text>
                                <div className="flex items-center">
                                    <Typography.Text className="!font-bold !uppercase !text-5xl">0.00</Typography.Text>
                                </div>
                            </div>
                            <div className="col-span-2 row-span-2 flex flex-col items-center justify-center !shadow-md !bg-white p-3">
                                <Typography.Text className="!font-bold !uppercase !text-8xl">0.000</Typography.Text>
                            </div>
                            <div className="col-span-2 flex flex-col items-center justify-center !shadow-md !bg-white p-3">
                                <Typography.Text className="!font-bold !uppercase !text-6xl">00 : 00</Typography.Text>
                            </div>
                            <div className="col-span-2 flex flex-col items-center justify-between !shadow-md !bg-white p-3">
                                <Typography.Text className="!font-bold !uppercase !mb-2">deviation</Typography.Text>
                                <div className="flex items-center">
                                    <Typography.Text className="!font-bold !uppercase !text-5xl">0.00000000</Typography.Text>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </>
        </React.Fragment>
    )
}