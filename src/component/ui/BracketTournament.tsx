import React from 'react';

// const formatParticipantName = (participant) => {
//   const baseName = participant?.participantName ?? 'TBD';
//   const contingent = getParticipantExtension({ participant, name: 'contingent' })?.extension?.value;
//   return contingent ? `${baseName} (${contingent})` : baseName;
// };


interface Participant {
    id: string;
    name: string;
    contingent: string;
    resultText: string;
    isWinner: boolean;
}

interface Match {
    id: number;
    name: string;
    tournamentRoundText: string;
    startTime: string;
    state: string;
    participants: Participant[];
    nextMatchId: number | null;
}

interface Props {
    matches: Match[];
}

const boxWidth = 180;
const boxHeight = 60;
const vSpacing = 30;
const hSpacing = 120;

// helper: get unique round numbers in order
// const getRounds = (matches: Match[]) => {
//     const rounds = [...new Set(matches.map((m) => +m.tournamentRoundText))];
//     return rounds.sort((a, b) => a - b);
// };

const BracketTournament = ({ matches }: Props) => {
    const grouped: Record<number, Match[]> = {};
    matches.forEach((m) => {
        const r = +m.tournamentRoundText;
        if (!grouped[r]) grouped[r] = [];
        grouped[r].push(m);
    });

    const rounds = Object.keys(grouped)
        .map(Number)
        .sort((a, b) => a - b);

    const positions: Record<number, { x: number; y: number }> = {};

    // Compute vertical positions using binary tree layout
    let globalY = 0;
    rounds.forEach((roundIdx, roundCol) => {
        const matchesInRound = grouped[roundIdx];
        matchesInRound.forEach((match) => {
            const x = roundCol * (boxWidth + hSpacing);
            let y;

            // If this match has no incoming matches (first round), assign directly
            const incoming = matches.filter((m) => m.nextMatchId === match.id);
            if (incoming.length === 2) {
                // Position based on children average
                const y1 = positions[incoming[0].id].y;
                const y2 = positions[incoming[1].id].y;
                y = (y1 + y2) / 2;
            } else {
                y = globalY;
                globalY += boxHeight + vSpacing;
            }

            positions[match.id] = { x, y };
        });
    });

    const svgWidth = rounds.length * (boxWidth + hSpacing);
    const svgHeight = globalY + 100;

    return (
        <div>
            <svg width={svgWidth} height={svgHeight} style={{ position: "absolute", top: 0, left: 0 }}>
                {/* Elbow Connectors */}
                {matches.map((match) => {
                    const next = match.nextMatchId;
                    if (!next) return null;

                    const from = positions[match.id];
                    const to = positions[next];
                    if (!from || !to) return null;

                    const startX = from.x + boxWidth;
                    const startY = from.y + boxHeight / 2;
                    const endX = to.x;
                    const endY = to.y + boxHeight / 2;

                    const midX = (startX + endX) / 2;

                    return (
                        <g key={`${match.id}->${next}`} stroke="black" strokeWidth={2}>
                            <line x1={startX} y1={startY} x2={midX} y2={startY} />
                            <line x1={midX} y1={startY} x2={midX} y2={endY} />
                            <line x1={midX} y1={endY} x2={endX} y2={endY} />
                        </g>
                    );
                })}
            </svg>

            {/* Match Boxes */}
            {matches.map((match) => {
                const pos = positions[match.id];
                return (
                    <div
                        key={match.id}
                        style={{
                            position: "absolute",
                            top: pos.y,
                            left: pos.x,
                            width: boxWidth,
                            height: boxHeight,
                            background: "#fff",
                            border: "1px solid #ccc",
                            padding: 8,
                            borderRadius: 4,
                            boxShadow: "2px 2px 6px rgba(0,0,0,0.1)",
                            fontSize: 12,
                        }}
                    >
                        <strong>{match.name}</strong>
                        <div>{match.participants[0]?.name || "TBD"}</div>
                        <div>{match.participants[1]?.name || "TBD"}</div>
                    </div>
                );
            })}
        </div>
    );
}

export default React.memo(BracketTournament);
