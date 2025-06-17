import React from 'react';

interface Team {
    athlete: string;
    contingent: string;
}

interface Match {
    matchNumber: number;
    team1: Team | null;
    team2: Team | null;
    winner?: Team;
}

interface BracketProps {
    teams: Team[];
}

const Bracket: React.FC<BracketProps> = ({ teams }) => {
    const numberOfTeams = teams.length;
    const numberOfMatches = numberOfTeams > 0 ? numberOfTeams - 1 : 0;

    const initialMatches: Match[] = Array.from({ length: numberOfMatches }, (_, i) => ({
        matchNumber: i + 1,
        team1: null,
        team2: null,
    }));

    let currentTeamIndex = 0;
    const matches: Match[] = initialMatches.map((match, index) => {
        if (index < numberOfTeams / 2) {
            return {
                ...match,
                team1: teams[currentTeamIndex++] || null,
                team2: teams[currentTeamIndex++] || null,
            };
        }
        return match;
    });

    // Group matches into rounds (simplified - assumes power of 2)
    const numberOfRounds = Math.ceil(Math.log2(numberOfTeams));
    const matchesPerRound = Array.from({ length: numberOfRounds }, (_, i) =>
        numberOfTeams / Math.pow(2, i + 1)
    );

    let matchIndex = 0;
    const rounds = matchesPerRound.map((count) => {
        const roundMatches = matches.slice(matchIndex, matchIndex + count);
        matchIndex += count;
        return roundMatches;
    });

    return (
        <div className="flex overflow-x-auto"> {/* Horizontal Layout */}
            {rounds.map((round, roundIndex) => (
                <div key={roundIndex} className="flex flex-col items-center mx-4"> {/* Round Column */}
                    <h2 className="text-lg font-semibold mb-2">Round {roundIndex + 1}</h2>
                    {round.map((match, matchIndex) => (
                        <div
                            key={matchIndex}
                            className="border border-gray-300 p-4 mb-4 rounded-md shadow-sm relative" // Match Box
                        >
                            <div className="text-sm mb-2">
                                <span>Match </span>
                                <span className="text-red-500">{match.matchNumber}</span>
                            </div>
                            <div className="mb-2">
                                {match.team1 ? (
                                    <>
                                        <span className="font-semibold">{match.team1.athlete}</span>
                                        <span className="text-gray-500"> ({match.team1.contingent})</span>
                                    </>
                                ) : (
                                    <span className="text-gray-400">TBD</span>
                                )}
                            </div>
                            <div className="mb-2">
                                {match.team2 ? (
                                    <>
                                        <span className="font-semibold">{match.team2.athlete}</span>
                                        <span className="text-gray-500"> ({match.team2.contingent})</span>
                                    </>
                                ) : (
                                    <span className="text-gray-400">TBD</span>
                                )}
                            </div>
                            {match.winner && (
                                <div className="font-bold mt-2">
                                    Winner: {match.winner.athlete} ({match.winner.contingent})
                                </div>
                            )}

                            {/* Connector (Simplified - needs more work for perfect lines) */}
                            {roundIndex < rounds.length - 1 && (
                                <div className="absolute right-0 top-1/2 transform -translate-y-1/2 w-8 h-0.5 bg-gray-300"></div>
                            )}
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
};

export default Bracket;
