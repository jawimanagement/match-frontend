import { ControlOutlined, DatabaseOutlined, HomeOutlined } from "@ant-design/icons";
import { ReactNode } from "react";

export const dummyUserData = {
    "id": "cf76a5bb-ee73-11ed-b78a-fa163e1554d0",
    "name": "Teguh Wicaksono, S.Pd., M.Pd.,",
    "nia": null,
    "username": "099921213132",
    "role_id": "4",
    "phone_country_code": "d6857d6f-77a3-43ac-9b68-92b6fa088b46",
    "phone": null,
    "email": "teguh.w@komdigi.go.id",
    "pass_change": "0",
    "updated_at": null,
    "created_at": "2023-05-09 21:14:28",
    "created_by": null,
    "updated_by": null,
    "status": "1",
    "inc": "2",
    "event_id": "243618ea-7165-46e7-baba-ad6c2043d096",
    "eventName": "Palestina Merdeka CUP III",
    "arena": "1",
    "user_login_id": "af0de836-81f7-4bb3-8cae-b2975f7359cf",
    "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpZCI6ImNmNzZhNWJiLWVlNzMtMTFlZC1iNzhhLWZhMTYzZTE1NTRkMCIsImlhdCI6MTc0Mzg4NTE5MCwiZXhwIjoxNzQzOTcxNTkwfQ.F6Ra3W_WtohrLiC5Kc-IqnT19DzZb1mifUVREHneObw",
};

export const findMostDominatedValue = (verificationResult: { value: number | null }[]): number | null => {
    const counts = { 0: 0, 1: 0, 2: 0 };

    verificationResult.forEach(item => {
        if (item.value !== null) {
            counts[item.value as keyof typeof counts]++;
        }
    });

    let mostDominated = null;
    let highestCount = 0;
    let isDraw = false;

    for (const value in counts) {
        if (counts[value as unknown as keyof typeof counts] > highestCount) {
            highestCount = counts[value as unknown as keyof typeof counts];
            mostDominated = Number(value);
            isDraw = false;
        } else if (counts[value as unknown as keyof typeof counts] === highestCount && highestCount > 0) {
            isDraw = true;
        }
    }

    if (isDraw) {
        return null; // or return "draw"
    }

    return mostDominated;
};

export const numberToRoman = (num: number) => {
    const map: { [key: number]: string } = {
        1: 'I',
        2: 'II',
        3: 'III'
    };

    return map[num] || '';
}

export type AdminMenuProps = {
    path: string;
    title: string;
    children?: AdminMenuProps[] | [],
    icon: ReactNode;
    disabled: boolean;
}

export const adminMenu: AdminMenuProps[] = [
    { path: "dashboard", title: "Dashboard", icon: <HomeOutlined /> },
    { path: "data", title: "Data", icon: <DatabaseOutlined /> },
    { path: "lotting", title: "Lotting", icon: <ControlOutlined />, disabled: false },
].map(item => ({
    ...item,
    disabled: item.disabled ?? false,
}));


export const truncateText = (text: string, maxLength: number = 20) => {
    return text.length > maxLength ? text.substring(0, maxLength) + "..." : text;
};


/**
 * Generates a random string of lowercase letters with the specified length.
 *
 * @param {number} [length=6] - The length of the random string to generate.
 * @returns {string} A string consisting of random lowercase letters.
 */
export const randomLetter = (length = 8) => Array.from({ length: length }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('');