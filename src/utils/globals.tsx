import { BarChartOutlined, ControlOutlined, DatabaseOutlined, HomeOutlined, PieChartOutlined, ScheduleOutlined, TrophyOutlined } from "@ant-design/icons";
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
    { path: "dashboard", title: "Dashboard", icon: <PieChartOutlined /> },
    { path: "data", title: "Data", icon: <DatabaseOutlined /> },
    { path: "lotting", title: "Lotting", icon: <ControlOutlined />, disabled: false },
    { path: "schedule", title: "Schedules", icon: <ScheduleOutlined />, disabled: false },
    { path: "mvp", title: "MVP", icon: <BarChartOutlined />, disabled: false },
    { path: "winner", title: "Winner", icon: <TrophyOutlined />, disabled: false },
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
        // timeZone: 'UTC'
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

export const generateSchedule = (groupIDs: string[]): any[] => {
    const matches = [];
    let matchId = 1;
    let round = 0;

    // A helper to convert round number to scheduleLevel (A-Z)
    const getScheduleLevel = (n: number) => n + 1;

    // Initialize first round
    let currentRound = groupIDs.map(id => ({ id, isReference: false }));

    while (currentRound.length > 1) {
        const nextRound = [];
        const level = getScheduleLevel(round);

        for (let i = 0; i < currentRound.length; i += 2) {
            const player1 = currentRound[i];
            const player2 = currentRound[i + 1];

            matches.push({
                matchNumber: matchId,
                player1: player1.id,
                player2: player2?.id ?? null,
                scheduleLevel: level,
                partaiReference: [
                    player1.isReference ? player1.id : null,
                    player2?.isReference ? player2.id : null
                ]
            });

            // Prepare for next round: reference by matchNumber
            nextRound.push({ id: matchId, isReference: true });
            matchId++;
        }

        currentRound = nextRound;
        round++;
    }

    return matches;
}

export const generateBracketData = (teams: any[]) => {
    if (!teams || teams.length < 2) {
        throw new Error("At least 2 teams are required");
    }

    // Seed teams properly (higher seeds vs lower seeds)
    const seededTeams = [...teams]
        // .sort((a, b) => a.no - b.no)
        .map((team, i) => ({
            id: team.peserta_id,
            name: team.athletes,
            contingent: team.contingent,
            seed: i + 1
        }));

    const totalTeams = seededTeams.length;
    const rounds = Math.ceil(Math.log2(totalTeams));
    const bracketSize = Math.pow(2, rounds);
    const matches = [];
    const matchMap = {};

    // Create first round matches with proper seeding
    const firstRoundMatches = [];
    for (let i = 0; i < bracketSize / 2; i++) {
        const topSeed = seededTeams[i];
        const bottomSeed = seededTeams[bracketSize - 1 - i];

        const matchId = `match-${i + 1}-1`; // round 1 match i+1
        const match = {
            id: matchId,
            name: `Match ${i + 1}`,
            nextMatchId: null,
            tournamentRoundText: "1",
            startTime: new Date().toISOString(),
            state: "SCHEDULED",
            participants: [
                topSeed ? {
                    id: topSeed.id,
                    name: topSeed.name,
                    contingent: topSeed.contingent,
                    isWinner: false,
                    resultText: ""
                } : null,
                bottomSeed ? {
                    id: bottomSeed.id,
                    name: bottomSeed.name,
                    contingent: bottomSeed.contingent,
                    isWinner: false,
                    resultText: ""
                } : null
            ].filter(Boolean)
        };

        firstRoundMatches.push(match);
        matchMap[matchId] = match;
    }
    matches.push(...firstRoundMatches);

    // Create subsequent rounds
    let currentRoundMatches = firstRoundMatches;
    for (let round = 2; round <= rounds; round++) {
        const nextRoundMatches = [];
        const matchesInRound = currentRoundMatches.length / 2;

        for (let i = 0; i < matchesInRound; i++) {
            const matchId = `match-${i + 1}-${round}`;
            const nextMatch = {
                id: matchId,
                name: `Match ${i + 1}`,
                nextMatchId: null,
                tournamentRoundText: round.toString(),
                startTime: new Date().toISOString(),
                state: "SCHEDULED",
                participants: [] // Will be populated by winners
            };

            // Link previous matches
            const matchA = currentRoundMatches[i * 2];
            const matchB = currentRoundMatches[i * 2 + 1];
            matchA.nextMatchId = matchId;
            if (matchB) matchB.nextMatchId = matchId;

            nextRoundMatches.push(nextMatch);
            matchMap[matchId] = nextMatch;
        }

        matches.push(...nextRoundMatches);
        currentRoundMatches = nextRoundMatches;
    }

    return matches;
};


