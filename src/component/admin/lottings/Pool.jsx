// import { Bracket } from "react-tournament-bracket";

export default function LottingPool() {
    const sampleGame = {
        id: 'match1',
        name: 'Quarter Final',
        scheduled: 1,
        sides: {
            home: {
                team: {
                    id: 'teamA',
                    name: 'Red Dragons',
                },
                score: {
                    score: 3,
                },
                seed: {
                    sourceGame: null,
                    sourcePool: {}, // ✅ REQUIRED
                    rank: 1,
                    displayName: 'Seed 1',
                },
            },
            visitor: {
                team: {
                    id: 'teamB',
                    name: 'Blue Sharks',
                },
                score: {
                    score: 2,
                },
                seed: {
                    sourceGame: null,
                    sourcePool: {}, // ✅ REQUIRED
                    rank: 2,
                    displayName: 'Seed 2',
                },
            },
        },
    };

    // return <Bracket game={sampleGame} />;
    return <></>
}
