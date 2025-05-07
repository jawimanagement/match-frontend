import { useApp } from "@/hooks/appStore";
import { Avatar, Skeleton, Typography } from "antd";
import React, { useEffect, useState } from "react";

export default function NilaiSeni() {

    const [median, setMedian] = useState([3, 6]);
    const isLoading = useApp((state) => state.isLoading);
    const setIsLoading = useApp((state) => state.setIsLoading);

    useEffect(() => {
        setIsLoading(true);

        setTimeout(() => {
            setIsLoading(false);
        }, 5000);

    }, []);

    document.title = "Nilai Seni";

    return (
        <div className="flex flex-col space-y-3 px-2">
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
                    <div className="flex flex-row justify-between items-center">
                        <Avatar.Group size={{ xl: 70 }}>
                            <Avatar className="!bg-red-600 !font-bold !shadow-md">O</Avatar>
                            <Avatar className="!bg-red-600 !font-bold !shadow-md">W</Avatar>
                            <Avatar className="!bg-red-600 !font-bold !shadow-md">I</Avatar>
                        </Avatar.Group>
                        <div className="flex flex-col text-end">
                            <Typography.Text className="!font-bold !text-3xl !mb-0 !capitalize !text-red-600">Onad, Wawan, Idris</Typography.Text>
                            <Typography.Text className="!font-bold !text-4xl !mb-0 !capitalize !text-red-600">Nama Kontingen</Typography.Text>
                        </div>
                    </div>
                    <div className="grid grid-cols-6 gap-3">
                        <div className="flex flex-col col-span-2 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Typography.Text className="!font-bold !text-2xl !mb-0 !uppercase !mb-auto">total score</Typography.Text>
                            <Typography.Text className="!font-bold !text-[800%] !mb-0 !capitalize">0.000</Typography.Text>
                        </div>
                        <div className="flex flex-col col-span-2 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Typography.Text className="!font-bold !text-2xl !mb-0 !uppercase !mb-auto">median</Typography.Text>
                            <Typography.Text className="!font-bold !text-[800%] !mb-0 !capitalize">0.00</Typography.Text>
                        </div>
                        <div className="flex flex-col col-span-2 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Typography.Text className="!font-bold !text-2xl !mb-0 !uppercase !mb-auto">penalty</Typography.Text>
                            <Typography.Text className="!font-bold !text-[800%] !mb-0 !capitalize">0</Typography.Text>
                        </div>
                        <div className="flex col-span-4 flex-col justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Typography.Text className="!font-bold !text-2xl !mb-0 !uppercase !mb-auto">deviation</Typography.Text>
                            <Typography.Text className="!font-bold !text-[800%] !mb-0 !capitalize">0.00000000</Typography.Text>
                        </div>
                        <div className="flex flex-col col-span-2 justify-center items-center border-1 border-gray-300 p-2 !shadow-md">
                            <Typography.Text className="!font-bold !text-[800%] !mb-0 !capitalize">00 : 00</Typography.Text>
                        </div>
                        <div className="flex col-span-6 flex-col justify-center items-center space-y-2 !p-0">
                            <div className="flex flex-row justify-between items-start space-x-2 !p-0 !w-full !h-full">
                                {Array.from({ length: 6 }, (_, i) => (
                                    <React.Fragment key={i}>
                                        <div className={`flex flex-col border-1 border-gray-300 !shadow-md p-2 justify-center items-center !w-full !h-full ${(median[0] === (i + 1) || median[1] === (i + 1)) && '!bg-red-200'}`}>
                                            <Typography.Text className="!font-bold !text-md !mb-0 !uppercase !mb-3">Judge {i + 1}</Typography.Text>
                                            <Typography.Text className="!font-bold !text-2xl !mb-0 !capitalize">0.00</Typography.Text>
                                        </div>
                                    </React.Fragment>
                                ))}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}