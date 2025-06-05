import DewanSeni from "@/component/dewan/seni";
import DewanTanding from "@/component/dewan/tanding";
import { socketHosts, useWebSocket } from "@/context/SocketContext";
import { useMatch } from "@/hooks/matchStore";
import { gandaSoloIDS, tunggalReguIDS } from "@/utils/kategori";
import { useEffect, useState } from "react";

export default function Dewan() {
    const { kategoriID, setKategoriID } = useMatch();
    const webSocket = useWebSocket();
    const [currentKategoriID, setCurrentKategoriID] = useState(kategoriID);

    useEffect(() => {
        const messages = webSocket.messages?.[socketHosts.annoucer];
        const announcerTrigger = messages?.trigger ? messages?.trigger : null;
        if (announcerTrigger !== null && (announcerTrigger === "jadwal" || announcerTrigger === "match" || announcerTrigger === "corner")) {
            if (kategoriID !== messages?.kategoriID) {
                setCurrentKategoriID(messages?.kategoriID);
                setKategoriID(messages?.kategoriID);
            }

        }
    }, [webSocket.messages?.[socketHosts.annoucer]]);

    return (
        <>
            <>
                {/* @ts-ignore */}
                {[...tunggalReguIDS, ...gandaSoloIDS].includes(currentKategoriID) ? <DewanSeni key="seni" /> : <DewanTanding key={"tanding"} />}
            </>
        </>
    )
}