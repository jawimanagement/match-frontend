import { useApp } from "@/hooks/appStore";
import React, { useEffect, useState } from "react";
import ModalVerificaton from "../ui/ModalVerification";
import { findMostDominatedValue, numberToRoman } from "@/utils/globals";
import { Table, Tag, Typography } from "antd";
import { CheckCircleOutlined, CloseCircleOutlined } from "@ant-design/icons";

export default function DewanTanding() {
    document.title = "Dewan Tanding"

    const [openModal, setOpenModal] = useState(true);
    const [verificationResult, setVerificationResult] = useState([
        { value: 0 },
        { value: null },
        { value: null },
    ]);
    const [validationResult, setValidationResult] = useState(null);
    const [round, setRound] = useState(1);
    const [validationType, setValidationType] = useState("");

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

    const mainColumns = [
        {
            title: 'Warn',
            dataIndex: 'warn'
        },
        {
            title: 'Drop',
            dataIndex: 'drop'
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
        // minWidth: 80,
        className: "dewanRedHeader",
    }));
    const columnBlue = mainColumns.map(item => ({
        ...item,
        dataIndex: `blue_${item.dataIndex}`,
        align: "center",
        // minWidth: 80,
        className: "dewanBlueHeader",
    }));

    const finalColumns = [...columnBlue, ...columnRed];

    const data = Array.from({ length: 3 }, (_, i) => {
        const row = [...columnBlue, ...columnRed].reduce((acc, col) => {
            acc[col.dataIndex] = ["blue_warn", "red_warn", "blue_bina", "red_bina", "blue_pen", "red_pen", "blue_drop", "red_drop"].includes(col.dataIndex) ? 0 : Array.from({ length: 14 }, (_, ii) => ({
                value: 1,
                valid: ii === 3 ? "wait" : ii % 2 === 0,
            }));
            return acc;
        }, {});
        return row;
    });

    console.log({ data })

    return (
        <>
            <ModalVerificaton
                openModal={openModal}
                handleModalClose={handleModalClose}
                verificationResult={verificationResult}
                validationResult={validationResult}
                type={validationType}
            />

            <div key={9999} className="flex flex-col space-y-3 px-2">
                <div className="grid grid-cols-7 gap-1 !items-center">
                    <div className="flex col-span-2 !flex-col !space-y-0">
                        <Typography.Text className="!text-blue-600 !font-bold !text-2xl !capitalize">Sudut Biru</Typography.Text>
                        <Typography.Text className="!text-blue-600 !font-bold !text-3xl !capitalize">Kontingen Biru</Typography.Text>
                    </div>
                    <div className="col-span-3 flex !flex-row !justify-center !items-center !space-x-6 !w-full">
                        <div className="bg-blue-800 !justify-center !items-center !text-center !shadow-xl !inset-shadow-sm inset-shadow-black !p-3 !rounded-sm !min-w-[25%]">
                            <Typography.Text className="!font-bold !text-6xl !text-white">0</Typography.Text>
                        </div>
                        <Typography.Text className="!font-bold !text-5xl">00 : 00</Typography.Text>
                        <div className="bg-red-800 !justify-center !items-center !text-center !shadow-xl !inset-shadow-sm inset-shadow-black !p-3 !rounded-sm !min-w-[25%]">
                            <Typography.Text className="!font-bold !text-6xl !text-white">0</Typography.Text>
                        </div>
                    </div>
                    <div className="flex col-span-2 !flex-col !space-y-0 text-end">
                        <Typography.Text className="!text-red-600 !font-bold !text-2xl !capitalize">Sudut Merah</Typography.Text>
                        <Typography.Text className="!text-red-600 !font-bold !text-3xl !capitalize">Kontingen Merah</Typography.Text>
                    </div>
                </div>
                <div className="!w-full flex flex-col space-y-2" key={111}>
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
                                <div className={`flex !justify-center !items-center transition-all duration-300 !shadow-md ${round === (i + 1) ? "!bg-yellow-500/80" : "!bg-black"} !p-2 !w-full`}>
                                    <Typography.Text className="!font-bold !text-white !uppercase">Round {numberToRoman(i + 1)}</Typography.Text>
                                </div>
                                <div className="grid grid-cols-14 gap-x-[1px] !items-start">
                                    {finalColumns.map(item => (
                                        <React.Fragment key={item.dataIndex}>
                                            <div className={`${Array.isArray(data[i][item.dataIndex]) ? "grid grid-cols-3 gap-1 content-start" : "flex !justify-center"} !w-full !shadow-md !bg-white !items-center !p-2 !min-h-[110px] !max-h-[110px]`} style={{ overflowY: 'auto' }}>
                                                {Array.isArray(data[i][item.dataIndex]) ? (
                                                    <>
                                                        {data[i][item.dataIndex].map((itm, ii) => (
                                                            <React.Fragment key={item.dataIndex + ii}>
                                                                <Tag style={{ minWidth: 22, fontSize: 12, maxHeight: 22 }} className="!font-bold" color={`${itm.valid === "wait" ? "#1a1a1a" : (itm.valid === true ? "success" : "error")}`}>{itm.value}</Tag>
                                                            </React.Fragment>
                                                        ))}
                                                    </>
                                                ) : (
                                                    <Typography.Text className="!font-bold !uppercase !text-2xl">{data[i][item.dataIndex]}</Typography.Text>
                                                )}
                                            </div>
                                        </React.Fragment>
                                    ))}
                                </div>
                            </div>
                        </React.Fragment>
                    ))}
                </div>
                <div className="grid grid-cols-14 gap-x-[1px]">
                    <div className="col-span-4 flex justify-center items-center !shadow-md !bg-white !w-full !py-2">
                        <Typography.Text className="!font-bold !text-2xl">0</Typography.Text>
                    </div>
                    <div className="col-span-3 flex justify-center items-center !shadow-md !bg-white !w-full !py-2">
                        <Typography.Text className="!font-bold !text-2xl">0</Typography.Text>
                    </div>
                    <div className="col-span-3 flex justify-center items-center !shadow-md !bg-white !w-full !py-2">
                        <Typography.Text className="!font-bold !text-2xl">0</Typography.Text>
                    </div>
                    <div className="col-span-4 flex justify-center items-center !shadow-md !bg-white !w-full !py-2">
                        <Typography.Text className="!font-bold !text-2xl">0</Typography.Text>
                    </div>
                </div>
            </div>
        </>
    )
}