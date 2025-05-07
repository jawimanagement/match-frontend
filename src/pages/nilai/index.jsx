import NilaiSeni from "@/component/nilai/seni";
import NilaiTanding from "@/component/nilai/tanding";
import { tandingIDS, tunggalReguIDS } from "@/utils/kategori";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom"

export default function Nilai() {
    const { kategoriID } = useParams();
    const [component, setComponent] = useState(<NilaiTanding />);
    console.log({ paramssss: kategoriID });

    useEffect(() => {

        if ([...tandingIDS, "123"].includes(kategoriID)) {
            setComponent(<NilaiTanding />);
        }

        if ([...tunggalReguIDS, "321"].includes(kategoriID)) {
            setComponent(<NilaiSeni />);
        }

    }, []);

    return (
        <>
            {component}
        </>
    )
}