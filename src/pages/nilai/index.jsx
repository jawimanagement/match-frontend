import NilaiSeni from "@/component/nilai/seni";
import NilaiTanding from "@/component/nilai/tanding";
import { socketHosts, useWebSocket } from "@/context/SocketContext";
import { useMatch } from "@/hooks/matchStore";
import { gandaSoloIDS, tandingIDS, tunggalReguIDS } from "@/utils/kategori";
import { useEffect, useRef, useState } from "react";

export default function Nilai() {
    const { kategoriID, setKategoriID } = useMatch();;
    const webSocket = useWebSocket();
    const timeoutRef = useRef(null);

    const [currentKategoriID, setCurrentKategoriID] = useState(kategoriID);

    useEffect(() => {
        const messages = webSocket.messages?.[socketHosts.annoucer];
        const announcerTrigger = messages?.trigger ? messages?.trigger : null;

        if (announcerTrigger !== null && (announcerTrigger === "jadwal" || announcerTrigger === "match" || announcerTrigger === "corner")) {
            if (kategoriID !== messages?.kategoriID) {
                setCurrentKategoriID(messages?.kategoriID);
            }

            setKategoriID(messages?.kategoriID);
        }
    }, [webSocket.messages?.[socketHosts.annoucer]]);

    return (
        <>
            {/* @ts-ignore */}
            {[...tunggalReguIDS, ...gandaSoloIDS].includes(currentKategoriID) ? <NilaiSeni key="seni" ref={timeoutRef} /> : <NilaiTanding ref={timeoutRef} />}
        </>
    );
}