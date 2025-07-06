import { Match } from "tournament-pairings/dist/Match";
import { randomLetter } from "./globals";
import * as factory from 'tods-competition-factory';
import { createBracket } from "bracketry";
import { InMemoryDatabase } from "brackets-memory-db";
import { BracketsManager } from "brackets-manager";

interface AthletesDataProps {
    name: string;
    id: string;
    athletes: string;
    contingent: string;
    no: number; // Added to support sorting by 'no'
}

export interface BracketMatch {
    id: number;
    name?: string;
    nextMatchId?: number;
    tournamentRoundText: string;
    startTime: string;
    state: "SCHEDULED" | "RUNNING" | "COMPLETED";
    participants: {
        id: string | number;
        resultText: string;
        isWinner: boolean;
        name: string;
        contingent?: string;
        picture: string;
    }[];
}

export type Data = {
    rounds: Round[],
    matches?: Matchs[],
    contestants?: {
        [contestantId: string]: Contestant
    }
}

export type Round = {
    name?: string,
}

export type Matchs = {
    roundIndex: number, // 0-based
    order: number, // 0-based
    sides?: Side[],
    matchStatus?: string,
    isLive?: boolean
    isBronzeMatch?: string,
}

export type Contestant = {
    entryStatus?: string,
    players: Player[]
}

export type Side = {
    title?: string,
    contestantId?: string,
    scores?: Score[],
    currentScore?: number | string,
    isServing?: boolean,
    isWinner?: boolean
}

type Score = {
    mainScore: number | string,
    subscore?: number | string,
    isWinner?: boolean
}

type ID = string;
type Sides = 'home' | 'visitor';


export type Player = {
    title: string,
    nationality?: string
}


export interface Participant {
    id: ID;
    no: number;
    athletes: string;
}

interface SideInfo {
    score?: { score: number };
    seed?: {
        displayName: string;
        rank: number;
        sourceGame?: Game;
        sourcePool?: object;
    };
    team?: {
        id: ID;
        name: string;
    };
}

interface Game {
    id: ID;
    name: string;
    scheduled: number;
    sides: {
        [side in Sides]: SideInfo;
    };
    children?: Game[];
}

/** 
[
    {
        "round": 1,
        "match": 1,
        "player1": "08d1e940-894b-4144-9910-f69ffd561ea3",
        "player2": "093ec606-60ae-4b1f-a8ef-5870703c05c7",
        "win": {
            "round": 2,
            "match": 1
        }
    },
    {
        "round": 1,
        "match": 2,
        "player1": "098dd5d2-6bf6-4c49-ba45-8c37288f803a",
        "player2": "0810b027-fa7c-4694-9110-a21568e253ca",
        "win": {
            "round": 2,
            "match": 2
        }
    },
    {
        "round": 1,
        "match": 3,
        "player1": "098fdf16-6613-4d65-8616-cae305bdecd2",
        "player2": "085b1a79-046d-43be-9d43-75c11e1ded8b",
        "win": {
            "round": 2,
            "match": 2
        }
    },
    {
        "round": 2,
        "match": 1,
        "player1": "08471ab5-58fd-47dc-bf27-32b0eea7137b",
        "player2": null,
        "win": {
            "round": 3,
            "match": 1
        }
    },
    {
        "round": 2,
        "match": 2,
        "player1": null,
        "player2": null,
        "win": {
            "round": 3,
            "match": 1
        }
    },
    {
        "round": 3,
        "match": 1,
        "player1": null,
        "player2": null // final round
    }
]
 */


const getNextMatchID = (object: Match, data: Match[]): Match | undefined => {
    const win = object.win; //
    if (win) {
        const result = data.filter(item => item.round === win.round && item.match === win.match);
        if (result.length > 0) return result[0];
    } else {
        return undefined;
    }
}

const findAthleteByID = (id: string | number, athletes: AthletesDataProps[]): AthletesDataProps | undefined => athletes.find(item => item.id === id);

const jawiBrackets = {
    generator(data: Match[], athletesData: AthletesDataProps[]): BracketMatch[] {
        // const result: BracketMatch[] = [];
        // for (let i = 0; i < data.length; i++) {
        //     const nextMatchId = getNextMatchID(data[i], data);
        //     const redCorner = findAthleteByID(data[i].player1, athletesData);
        //     const blueCorner = findAthleteByID(data[i].player2, athletesData);
        //     result.push({
        //         id: parseInt(`${data[i].round}${data[i].match}`),
        //         name: `Match ${i + 1}`,
        //         tournamentRoundText: (i + 1).toString(),
        //         startTime: new Date().toDateString(),
        //         state: "SCHEDULED",
        //         participants: [{
        //             id: data[i].player1 ?? randomLetter(),
        //             resultText: "",
        //             contingent: typeof redCorner !== "undefined" ? redCorner.contingent : "TBD",
        //             name: typeof redCorner !== "undefined" ? redCorner.athletes : "TBD",
        //             isWinner: false,
        //             picture: "",
        //         },
        //         {
        //             id: data[i].player2 ?? randomLetter(),
        //             resultText: "",
        //             contingent: typeof blueCorner !== "undefined" ? blueCorner.contingent : "TBD",
        //             name: typeof blueCorner !== "undefined" ? blueCorner.athletes : "TBD",
        //             isWinner: false,
        //             picture: "",
        //         }],
        //         ...(typeof nextMatchId !== "undefined" ? { nextMatchId: parseInt(`${nextMatchId.round}${nextMatchId.match}`) } : { nextMatchId: null }),
        //     });
        // }

        // return result;
        const getMatchKey = (match: Match) => `${match.round}-${match.match}`;
        const getMatchId = (match: Match) => parseInt(`${match.round}${match.match}`);

        // Map for reverse lookup: which match sends winner to which
        const reverseMap = new Map<string, { fromMatch: Match, playerIndex: number }[]>();
        for (const match of data) {
            if (match.win) {
                const key = getMatchKey(match);
                if (!reverseMap.has(key)) reverseMap.set(key, []);
                const arr = reverseMap.get(key)!;
                arr.push({ fromMatch: match, playerIndex: arr.length }); // 0 or 1
            }
        }

        const result: BracketMatch[] = [];

        for (const match of data) {
            const matchId = getMatchId(match);
            const key = getMatchKey(match);
            const incoming = reverseMap.get(key) || [];

            const nextMatch = match.win ? data.find(m => m.round === match.win!.round && m.match === match.win!.match) : null;
            const nextMatchId = nextMatch ? getMatchId(nextMatch) : null;

            const p1Athlete = findAthleteByID(match.player1, athletesData);
            const p2Athlete = findAthleteByID(match.player2, athletesData);

            const participant1 = {
                id: match.player1 ?? `R${match.round}M${match.match}-P1`,
                name: p1Athlete?.athletes ?? "TBD",
                contingent: p1Athlete?.contingent ?? "TBD",
                resultText: "",
                isWinner: false,
                picture: "",
                ...(match.player1 === null && incoming[0] ? { sourceGameId: getMatchId(incoming[0].fromMatch) } : {})
            };

            const participant2 = {
                id: match.player2 ?? `R${match.round}M${match.match}-P2`,
                name: p2Athlete?.athletes ?? "TBD",
                contingent: p2Athlete?.contingent ?? "TBD",
                resultText: "",
                isWinner: false,
                picture: "",
                ...(match.player2 === null && incoming[1] ? { sourceGameId: getMatchId(incoming[1].fromMatch) } : {})
            };

            result.push({
                id: matchId,
                name: `Match ${match.round}.${match.match}`,
                tournamentRoundText: `Round ${match.round}`,
                startTime: new Date().toISOString(),
                state: "SCHEDULED",
                participants: [participant1, participant2],
                ...(nextMatchId !== null ? { nextMatchId } : {})
            });
        }

        return result;
    },
    generate(athletes: AthletesDataProps[]) {
        // console.log(tournamentEngine);
        factory.tournamentEngine.reset();
        const participantProfiles = athletes.map((a) => ({
            participantId: a.id,
            participantName: a.athletes,
            individualParticipants: [
                {
                    participantName: a.athletes,
                    participantId: a.id,
                },
            ],
            extensions: [
                {
                    name: 'contingent',
                    value: a.contingent,
                },
            ],
        }));

        const { tournamentRecord } = factory.tournamentEngine.newTournamentRecord({
            drawProfiles: [
                {
                    drawSize: participantProfiles.length,
                    drawType: 'SINGLE_ELIMINATION',
                    eventType: 'SINGLES'
                }
            ],
            participantsProfile: {
                participantsCount: athletes.length,
                participantProfiles,
            },
        });

        // const { tournamentRecord } = mocksEngine.generateTournamentRecord();

        factory.tournamentEngine.setState(tournamentRecord);

        const id = factory.tournamentEngine.getTournamentId() as string;

        const definitions = factory.tournamentEngine.getState();
        const drawDefinition = definitions?.tournamentRecords?.[id]?.participantsProfile?.participantProfiles as factory.TournamentRecords[];

        return { id, drawDefinition };
    },
    create(athletes: AthletesDataProps[], round: number): Data {
        const rounds = Array.from({ length: round }, (_, i) => ({
            name: `Rounds ${i + 1}`,
        }));

        const contestants = Object.fromEntries(
            athletes.map((athlete) => [
                athlete.id,
                {
                    // entryStatus: (index + 1).toString(),
                    players: [
                        { title: athlete.athletes },
                        { title: athlete.contingent }
                    ]
                }
            ])
        );

        const matches: Matchs[] = [];

        let matchQueue = athletes.map(a => a.id); // contestant IDs in order

        for (let roundIndex = 0; roundIndex < round; roundIndex++) {
            const nextQueue: string[] = [];

            for (let i = 0; i < matchQueue.length; i += 2) {
                const contestant1 = matchQueue[i];
                const contestant2 = matchQueue[i + 1];

                const match = {
                    roundIndex,
                    order: i / 2,
                    sides: [
                        contestant1
                            ? { contestantId: contestant1 }
                            : {},
                        contestant2
                            ? { contestantId: contestant2 }
                            : {}
                    ]
                };

                matches.push(match);

                // prepare winner placeholder for next round
                const winnerId = `winner_r${roundIndex}_m${i / 2}`;
                nextQueue.push(winnerId); // you can later resolve winners from logic or user input
            }

            matchQueue = nextQueue; // move to next round
        }

        return {
            rounds,
            contestants,
            matches
        } as Data;

    },
    createBracket(data: Data, wrapper: any, options: any) {
        createBracket(data, wrapper, options);
    },
    convert(participants: Participant[]) {
        // Step 1: Sort by 'no' as seeding
        //   const participants = [...participantsRaw].sort((a, b) => a.no - b.no);

        // Helper to wrap participant into match side
        const createSide = (p: Participant) => ({
            team: { id: p.id, name: p.athletes },
            seed: { rank: p.no },
        });

        // Step 2: Create initial matches (round 1)
        let roundMatches = [];
        for (let i = 0; i < participants.length; i += 2) {
            const home = participants?.[i];
            const visitor = participants?.[i + 1];

            roundMatches.push({
                id: `match-${i / 2 + 1}`,
                round: 1,
                sides: {
                    home: createSide(home),
                    visitor: visitor ? createSide(visitor) : null,
                },
            });
        }

        // Step 3: Build higher rounds recursively
        let matchIdCounter = roundMatches.length + 1;
        let currentRound = 2;
        let previousRound = roundMatches;

        while (previousRound.length > 1) {
            const nextRound = [];
            for (let i = 0; i < previousRound.length; i += 2) {
                const homeMatch = previousRound?.[i];
                const visitorMatch = previousRound?.[i + 1];

                const match = {
                    id: `match-${matchIdCounter++}`,
                    round: currentRound,
                    sides: {
                        home: {
                            team: { id: `winner-${homeMatch?.id}`, name: `Winner ${homeMatch?.id}` },
                            seed: { rank: i + 1 },
                        },
                        visitor: {
                            team: { id: `winner-${visitorMatch?.id}`, name: `Winner ${visitorMatch?.id}` },
                            seed: { rank: i + 2 },
                        },
                    },
                    // link previous matches (this is optional for bracket to render)
                    sidesSourceMatches: {
                        home: homeMatch,
                        visitor: visitorMatch,
                    },
                };

                nextRound.push(match);
            }

            previousRound = nextRound;
            currentRound++;
        }

        // Final match
        return previousRound[0];
    },
    generateMatch(participants: AthletesDataProps[]) {
        const sorted = [...participants].sort((a, b) => a.no - b.no);

        const rounds = [];
        const matchMap = {};
        let matchCounter = 1;

        function createMatch(homeSeed, visitorSeed, round) {
            const matchId = `match-${matchCounter++}`;
            const match = {
                id: matchId,
                nextMatchId: null,
                tournamentRoundText: `Round ${round}`,
                startTime: new Date().toISOString(),
                sides: {
                    home: {
                        team: homeSeed?.team || null,
                        score: { score: 0 },
                        seed: {
                            sourceGame: homeSeed?.matchId || null,
                            rank: 1,
                            displayName: homeSeed?.name || homeSeed?.team?.name || 'TBD'
                        }
                    },
                    visitor: {
                        team: visitorSeed?.team || null,
                        score: { score: 0 },
                        seed: {
                            sourceGame: visitorSeed?.matchId || null,
                            rank: 2,
                            displayName: visitorSeed?.name || visitorSeed?.team?.name || 'TBD'
                        }
                    }
                }
            };

            matchMap[matchId] = match;
            return { matchId, team: null }; // Used as seed for next round
        }

        function buildRound(seeds, round) {
            const nextRoundSeeds = [];
            for (let i = 0; i < seeds.length; i += 2) {
                const home = seeds[i];
                const visitor = seeds[i + 1] || null; // Handle byes
                const seed = createMatch(home, visitor, round);
                nextRoundSeeds.push(seed);
            }
            if (nextRoundSeeds.length > 1) {
                return buildRound(nextRoundSeeds, round + 1);
            }
            return nextRoundSeeds[0].matchId; // Final match ID
        }

        const initialSeeds = sorted.map((p) => ({
            team: {
                id: p.id,
                name: p.athletes
            },
            name: p.athletes
        }));

        const finalMatchId = buildRound(initialSeeds, 1);

        // Set nextMatchId references
        Object.values(matchMap).forEach((matchObj) => {
            const match = matchObj as {
                id: string;
                nextMatchId: string | null;
                sides: {
                    [key: string]: {
                        team: any;
                        score: { score: number };
                        seed: {
                            sourceGame: string | null;
                            rank: number;
                            displayName: string;
                        };
                    };
                };
            };
            ['home', 'visitor'].forEach((sideKey) => {
                const source = match.sides[sideKey]?.seed?.sourceGame;
                if (source && matchMap[source]) {
                    matchMap[source].nextMatchId = match.id;
                }
            });
        });

        const matches = Object.values(matchMap);
        const finalMatch = matchMap[finalMatchId];

        return { matches, finalMatch };
    },
    async setupBracket(athletets: AthletesDataProps[]) {
        const storage = new InMemoryDatabase();
        const manager = new BracketsManager(storage);

        const cleanup = async () => {
            try {
                const tournament = await manager.get.tournamentData(0);
                if (tournament) {
                    await manager.delete.tournament(0);
                }

                // Optional: confirm no stages left
                const stages = tournament.stage;
                for (const stage of stages) {
                    await manager.delete.stage(stage.id);
                }
            } catch (err) {
                console.error("Error during cleanup:", err);
            }
        };

        const participants = athletets.map(item => ({
            id: item.id,
            tournament_id: 0,
            name: item.athletes,
            contingent: item.contingent,
        }));

        await cleanup();

        await manager.create.stage({
            name: "Tournament Brackets",
            tournamentId: 0,
            // type,
            // type: 'round_robin',
            type: "single_elimination",
            seeding: participants,
            settings: {
                seedOrdering: ["natural"],
                balanceByes: true,
                size: participants.length,
            }
        });

        const tournamentData = await manager.get.stageData(0);

        // Calculate match counts per round
        const totalSlots = Math.pow(2, Math.ceil(Math.log2(participants.length))); // 16
        const rounds = Math.log2(totalSlots); // 4
        const matchCounts = [];
        for (let i = 0; i < rounds; i++) {
            matchCounts.push(totalSlots / Math.pow(2, i + 1));
        }
        // matchCounts: [8, 4, 2, 1]

        // Transform to @g-loot/react-tournament-brackets format
        const matches = tournamentData.match.map((match, index) => {
            // Determine round number (0-based)
            let roundNumber = 0;
            let matchSum = 0;
            for (let i = 0; i < matchCounts.length; i++) {
                matchSum += matchCounts[i];
                if (index < matchSum) {
                    roundNumber = i;
                    break;
                }
            }

            // Calculate nextMatchId
            const matchIndexInRound = index - (matchSum - matchCounts[roundNumber]); // 0-based index in round
            let nextMatchId = null;
            if (roundNumber < rounds - 1) {
                const nextRoundStartId = matchSum;
                const nextRoundMatchIndex = Math.floor(matchIndexInRound / 2);
                nextMatchId = nextRoundStartId + nextRoundMatchIndex;
            }

            return {
                id: match.id,
                name: `Round ${match.round_id} - Match ${match.number}`,
                nextMatchId,
                startTime: new Date().toISOString().split('T')[0],
                state: String(match.status) === 'completed' || match.opponent1?.result === 'win' || match.opponent2?.result === 'win' ? 'DONE' : 'SCHEDULED',
                participants: [
                    {
                        id: match.opponent1?.id || null,
                        name: athletets.find(a => a.id === match.opponent1?.id)?.name || 'BYE',
                        contingent: athletets.find(a => a.id === match.opponent1?.id)?.contingent || null,
                        resultText: match.opponent1?.result === 'win' ? 'WON' : match.opponent1?.result === 'loss' ? 'LOST' : null,
                        isWinner: match.opponent1?.result === 'win',
                    },
                    {
                        id: match.opponent2?.id || null,
                        name: athletets.find(a => a.id === match.opponent2?.id)?.name || 'BYE',
                        contingent: athletets.find(a => a.id === match.opponent2?.id)?.contingent || null,
                        resultText: match.opponent2?.result === 'win' ? 'WON' : match.opponent2?.result === 'loss' ? 'LOST' : null,
                        isWinner: match.opponent2?.result === 'win',
                    },
                ],
            };
        });

        return matches;

    },
    transformBracketData(managerData: { match: any[]; }) {
        return {
            upper: managerData.match.map(match => ({
                id: match.id,
                name: `Round ${match.roundNumber} - Match ${match.id}`,
                nextMatchId: match.nextMatchId || null,
                startTime: new Date().toISOString().split('T')[0], // Customize as needed
                state: match.status === 'completed' ? 'DONE' : 'SCHEDULED',
                participants: [
                    {
                        id: match.opponent1?.id || null,
                        name: match.opponent1?.name || 'BYE',
                        resultText: match.opponent1?.result === 'win' ? 'WON' : null,
                        isWinner: match.opponent1?.result === 'win',
                        contingent: match.opponent1?.contingent, // Add custom field
                    },
                    {
                        id: match.opponent2?.id || null,
                        name: match.opponent2?.name || 'BYE',
                        resultText: match.opponent2?.result === 'win' ? 'WON' : null,
                        isWinner: match.opponent2?.result === 'win',
                        contingent: match.opponent2?.contingent, // Add custom field
                    },
                ],
            })),
        };
    },
    generateSingleEliminationBracket(participants: AthletesDataProps[]) {
        const participantCount = participants.length; // 10
        const totalSlots = Math.pow(2, Math.ceil(Math.log2(participantCount))); // 16
        const byeCount = totalSlots - participantCount; // 6
        const rounds = Math.log2(totalSlots); // 4
        const matches = [];

        // Step 2: Seed participants (natural order)
        const seededParticipants = [...participants];

        // Step 3: Distribute byes using standard seeding positions
        // For 16 slots, place byes at seeds 11–16 (0-based indices 10–15)
        const paddedParticipants = [...seededParticipants].map(item => ({
            ...item,
            name: item.athletes,
        }));
        const byePositions = [10, 11, 12, 13, 14, 15]; // Standard seeding for byes
        for (let i = 0; i < byeCount; i++) {
            const insertIndex = byePositions[i] || paddedParticipants.length;
            paddedParticipants.splice(insertIndex, 0, {
                id: null,
                name: 'BYE',
                contingent: null,
                no: 0,
                athletes: ""
            });
        }

        // Step 4: Generate matches for each round
        let matchId = 1;
        const matchesPerRound = [];
        let currentSlots = totalSlots; // 16 slots in Round 1

        // Generate all rounds
        for (let round = 0; round < rounds; round++) {
            const roundMatches = [];
            const matchesInRound = currentSlots / 2; // Number of matches in current round

            if (round === 0) {
                // Round 1: Pair participants and byes
                for (let i = 0; i < paddedParticipants.length; i += 2) {
                    const matchIndex = i / 2;
                    const nextMatchId = matchId + matchesInRound + Math.floor(matchIndex / 2);
                    roundMatches.push({
                        id: matchId,
                        name: `Round ${round + 1} - Match ${matchIndex + 1}`,
                        nextMatchId: nextMatchId <= matchId + matchesInRound * 2 - 1 ? nextMatchId : null,
                        startTime: new Date().toISOString().split('T')[0],
                        state: paddedParticipants[i].name === 'BYE' || paddedParticipants[i + 1].name === 'BYE' ? 'DONE' : 'SCHEDULED',
                        participants: [
                            {
                                id: paddedParticipants[i].id,
                                name: paddedParticipants[i].name,
                                contingent: paddedParticipants[i].contingent,
                                resultText: paddedParticipants[i + 1].name === 'BYE' ? 'WON' : null,
                                isWinner: paddedParticipants[i + 1].name === 'BYE',
                            },
                            {
                                id: paddedParticipants[i + 1]?.id || null,
                                name: paddedParticipants[i + 1]?.name || 'BYE',
                                contingent: paddedParticipants[i + 1]?.contingent || null,
                                resultText: paddedParticipants[i].name === 'BYE' ? 'WON' : null,
                                isWinner: paddedParticipants[i].name === 'BYE',
                            },
                        ],
                    });
                    matchId++;
                }
            } else {
                // Subsequent rounds: Create placeholder matches
                for (let i = 0; i < matchesInRound; i++) {
                    const nextMatchId = round === rounds - 1 ? null : matchId + matchesInRound + Math.floor(i / 2);
                    roundMatches.push({
                        id: matchId,
                        name: `Round ${round + 1} - Match ${i + 1}`,
                        nextMatchId: nextMatchId <= matchId + matchesInRound * 2 - 1 ? nextMatchId : null,
                        startTime: new Date().toISOString().split('T')[0],
                        state: 'SCHEDULED',
                        participants: [
                            { id: null, name: 'TBD', contingent: null, resultText: null, isWinner: false },
                            { id: null, name: 'TBD', contingent: null, resultText: null, isWinner: false },
                        ],
                    });
                    matchId++;
                }
            }

            matchesPerRound.push(roundMatches);
            currentSlots /= 2; // Halve slots for next round
        }

        // Flatten matches
        matchesPerRound.forEach(round => matches.push(...round));

        return matches;
    },
}

export default jawiBrackets;