import DewanSeni from "@/component/dewan/seni";
import DewanTanding from "@/component/dewan/tanding";
import { socketHosts, useWebSocket } from "@/context/SocketContext";
import { useMatch } from "@/hooks/matchStore";
import { gandaSoloIDS, tandingIDS, tunggalReguIDS } from "@/utils/kategori";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom"

export default function Dewan() {
    const { kategoriID, setKategoriID } = useMatch();
    const [component, setComponent] = useState(<></>);
    const navigate = useNavigate();
    const webSocket = useWebSocket();

    useEffect(() => {
        // @ts-ignore
        if ([...tandingIDS].includes(kategoriID)) {
            setComponent(<DewanTanding />);
        }
        // @ts-ignore
        if ([...tunggalReguIDS, ...gandaSoloIDS].includes(kategoriID)) {
            setComponent(<DewanSeni />);
        }

        console.log({ kategoriChanged: true, kategoriID: kategoriID });
    }, [kategoriID]);

    useEffect(() => {
        const messages = webSocket.messages[socketHosts.annoucer];
        const announcerTrigger = messages?.trigger ? messages?.trigger : null;
        if (announcerTrigger !== null) {
            setKategoriID(messages?.kategoriID); //
            navigate(`/dewan/${messages?.kategoriID}/${messages.data}`);
        }
    }, [webSocket.messages]);

    return (
        <>
            {component}
        </>
    )
}