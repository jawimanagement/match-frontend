import { CheckCircleOutlined, SyncOutlined } from "@ant-design/icons";
import { Button, Modal, Typography } from "antd";
import React from "react";

type ModalVerificationProps = {
    openModal: boolean;
    handleModalClose: () => void;
    verificationResult: { value: number | null }[];
    validationResult: number | null;
    type: string;
}

export default function ModalVerificaton(params: ModalVerificationProps) {
    return (
        <Modal
            open={params.openModal}
            closeIcon={null}
            footer={null}
            centered
            className="!w-4xl"
            onCancel={params.handleModalClose}
            getContainer={() => document.getElementById("fullScreenRoot")}
        >
            <div className="flex flex-col space-y-[50px] justify-center items-center !py-5">
                <Typography.Text className="!font-bold !text-4xl !uppercase">{params.type} Verification</Typography.Text>
                <div className="flex flex-row justify-center items-center gap-9">
                    {params.verificationResult.map((item, index) => (
                        <React.Fragment key={index}>
                            <Button variant="solid" loading={(item.value === null)} type="default" className={`transition-all duration-300 ${item.value === null ? '!bg-black' : '!bg-green-800'} !rounded-md !uppercase !text-white !font-bold !text-3xl !min-h-[60px]`} block size={"large"}>Judge {index + 1}</Button>
                        </React.Fragment>
                    ))}
                </div>
                <div className={`flex flex-row !space-x-5 justify-center !h-[100px] items-center !shadow-md !rounded-lg !px-7 !transition-all !duration-200 ${params.verificationResult.some(item => item.value === null) === false && params.validationResult !== null ? (params.validationResult === 0 ? "!bg-yellow-500" : (params.validationResult === 1 ? "!bg-red-500" : "!bg-blue-500")) : "!bg-black"}`}>
                    {!params.verificationResult.some(item => item.value === null) ? (
                        <CheckCircleOutlined style={{ fontSize: 50, color: "white" }} />
                    ) : (
                        <SyncOutlined spin={true} style={{ fontSize: 50, color: "white" }} />
                    )}
                    <Typography.Title className={`!text-7xl !font-bold !text-white !mb-0 !uppercase`}>{params.verificationResult.some(item => item.value === null) === false && params.validationResult !== null ? (params.validationResult === 0 ? "Invalid" : (params.validationResult === 1 ? "Red Corner" : "Blue Corner")) : "Waiting"}</Typography.Title>
                </div>
            </div>
        </Modal>
    )
}