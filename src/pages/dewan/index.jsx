import DewanSeni from "@/component/dewan/seni";
import DewanTanding from "@/component/dewan/tanding";
import { tandingIDS, tunggalReguIDS } from "@/utils/kategori";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom"

export default function Dewan() {
    const { kategoriID } = useParams();
    const [component, setComponent] = useState(<DewanTanding />);
    console.log({ paramssss: kategoriID });

    useEffect(() => {

        if ([...tandingIDS, "123"].includes(kategoriID)) {
            setComponent(<DewanTanding />);
        }

        if ([...tunggalReguIDS, "321"].includes(kategoriID)) {
            setComponent(<DewanSeni />);
        }

    }, []);

    return (
        <>
            {component}
        </>
    )
}