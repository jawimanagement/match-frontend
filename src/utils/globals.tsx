import { BarChartOutlined, ControlOutlined, DatabaseOutlined, HomeOutlined, PieChartOutlined, ScheduleOutlined } from "@ant-design/icons";
import { ReactNode } from "react";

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
    { path: "schedule", title: "Schedules", icon: <ScheduleOutlined />, disabled: false },
    { path: "mvp", title: "MVP", icon: <BarChartOutlined />, disabled: false },
    { path: "winner", title: "Winner", icon: <PieChartOutlined />, disabled: false },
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

export const getPathByTitle = (title: string) => {
    const s = adminMenu.filter(item => item.title === title);

    if (s.length > 0) {
        return s[0].path;
    }
}

export const ucFirst = (param: string) => {
    return String(param).replace(/\b\w/g, char => char.toUpperCase());
}

export const convertISODate = (isoDate: string, showTime = true) => {
    const date = new Date(isoDate);

    const time: Intl.DateTimeFormatOptions = {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    }

    const options: Intl.DateTimeFormatOptions = {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        ...(showTime ? time : {}),
        hour12: false,
        timeZone: 'UTC'
    };

    const formatted = new Intl.DateTimeFormat('en-GB', options).format(date);

    return formatted;
}

export const convertDateToISOString = (isoDate: string) => {
    const date = new Date(isoDate);
    const formatted = date.toISOString().slice(0, 10);

    return formatted;
}


export const readFileAsBase64 = (file: Blob): Promise<{ result: string, extension: string, size: number }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            // reader.result is a data URL: "data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,..."
            let result = "";
            if (typeof reader.result === "string") {
                result = reader.result.split(',')[1] as string;
            } else {
                reject("FileReader result is not a string.");
                return;
            }
            const originalExtension = String(file.type).split("/")?.[1];
            const size = file.size;
            let extension: string = originalExtension;
            switch (originalExtension) {
                case "vnd.openxmlformats-officedocument.spreadsheetml.sheet":
                    extension = "xlsx";
                    break;

                default:
                    extension = originalExtension;
                    break;
            }
            resolve({ result, extension, size });
        };
        reader.onerror = () => reject(reader.error.message);
        reader.readAsDataURL(file);
    });
};