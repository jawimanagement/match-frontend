import { randomLetter, truncateText } from "@/utils/globals";
import { Divider, Typography } from "antd";
import React from "react";
import { MatchComponentProps } from "react-tournament-brackets";

export const CustomMatch = ({ match }: MatchComponentProps) => {
    // console.log({ match });
    return (
        <>
            <React.Fragment key={randomLetter()}>
                <div key={match.id} className="flex flex-col space-y-1">
                    <div key={match.id} className={`p-1 bg-white shadow-md rounded border-1 border-gray-600 h-25`}>
                        {match.participants.map((p, idx) => (
                            <>
                                <React.Fragment key={idx}>
                                    <div className="grid grid-cols-9">
                                        <div className="col-span-8 flex flex-col my-auto">
                                            <div className="font-semibold capitalize">
                                                {/* @ts-ignore */}
                                                {typeof p.name === "object" && p.name !== null && "athletes" in p.name
                                                    ? truncateText((p.name as { athletes: string }).athletes)
                                                    : p.name}
                                            </div>
                                            <div className="text-sm text-gray-500 uppercase">
                                                {/* @ts-ignore */}
                                                {p.name !== null && typeof p.name === "object" && "contingent" in p.name
                                                    ? truncateText((p.name as { contingent: string }).contingent)
                                                    : p.name}
                                            </div>
                                            {idx % 2 === 0 && <Divider className="!my-0 !py-0" />}
                                        </div>
                                        <div className={`col-span-1 flex items-center justify-center ${idx % 2 === 0 ? "bg-red-400" : "bg-blue-400"}`}>
                                            <Typography.Text className="!font-semibold !text-white">{p.resultText}</Typography.Text>
                                        </div>
                                    </div>
                                </React.Fragment>
                            </>
                        ))}
                    </div>
                    {match.tournamentRoundText && (
                        <div className="flex justify-center items-center">
                            <span className="font-bold text-xs uppercase text-red-500">Partai {match.tournamentRoundText}</span>
                        </div>
                    )}
                </div>
            </React.Fragment>
        </>
    );
};
