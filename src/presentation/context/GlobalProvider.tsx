import React from "react";
import { ConfigProvider } from "antd";
import { Notification } from "@/presentation/components/ui/Notification";

export default function GlobalProvider({ children }: { children: React.ReactNode }) {
    return (
        <ConfigProvider
            form={{
                requiredMark: (labelNode, { required }) =>
                    required ? (
                        <>
                            {labelNode}
                            <span style={{ color: "red" }}>*</span>
                        </>
                    ) : (
                        labelNode
                    ),
                colon: false,
            }}
            modal={{
                style: { zIndex: 999999999999999 },
            }}
        >
            <Notification />
            {children}
        </ConfigProvider>
    )
}