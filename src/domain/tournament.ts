export interface ScheduleMatch {
  matchNumber: number;
  player1: string | number;
  player2: string | number | null;
  scheduleLevel: number;
  partaiReference: (string | number | null)[];
}

interface ScheduleParticipant {
  id: string | number;
  isReference: boolean;
}

export function generateSchedule(groupIDs: string[]): ScheduleMatch[] {
  const matches: ScheduleMatch[] = [];
  let matchNumber = 1;
  let scheduleLevel = 1;
  let currentRound: ScheduleParticipant[] = groupIDs.map(id => ({ id, isReference: false }));

  while (currentRound.length > 1) {
    const nextRound: ScheduleParticipant[] = [];
    for (let index = 0; index < currentRound.length; index += 2) {
      const player1 = currentRound[index];
      const player2 = currentRound[index + 1];
      matches.push({
        matchNumber,
        player1: player1.id,
        player2: player2?.id ?? null,
        scheduleLevel,
        partaiReference: [
          player1.isReference ? player1.id : null,
          player2?.isReference ? player2.id : null,
        ],
      });
      nextRound.push({ id: matchNumber, isReference: true });
      matchNumber++;
    }
    currentRound = nextRound;
    scheduleLevel++;
  }
  return matches;
}

export interface TournamentTeam {
  peserta_id: string | number;
  athletes: string;
  contingent: string;
}

export interface BracketParticipant {
  id: string | number;
  name: string;
  contingent: string;
  isWinner: boolean;
  resultText: string;
}

export interface TournamentMatch {
  id: string;
  name: string;
  nextMatchId: string | null;
  tournamentRoundText: string;
  startTime: string;
  state: string;
  participants: BracketParticipant[];
}

export function generateBracketData(teams: TournamentTeam[]): TournamentMatch[] {
  if (!teams || teams.length < 2) throw new Error("At least 2 teams are required");

  const seededTeams = teams.map(team => ({
    id: team.peserta_id,
    name: team.athletes,
    contingent: team.contingent,
    isWinner: false,
    resultText: "",
  }));
  const rounds = Math.ceil(Math.log2(seededTeams.length));
  const bracketSize = 2 ** rounds;
  const matches: TournamentMatch[] = [];
  let currentRound: TournamentMatch[] = [];

  for (let index = 0; index < bracketSize / 2; index++) {
    const topSeed = seededTeams[index];
    const bottomSeed = seededTeams[bracketSize - 1 - index];
    currentRound.push({
      id: `match-${index + 1}-1`,
      name: `Match ${index + 1}`,
      nextMatchId: null,
      tournamentRoundText: "1",
      startTime: new Date().toISOString(),
      state: "SCHEDULED",
      participants: [topSeed, bottomSeed].filter((team): team is BracketParticipant => Boolean(team)),
    });
  }
  matches.push(...currentRound);

  for (let round = 2; round <= rounds; round++) {
    const nextRound: TournamentMatch[] = [];
    for (let index = 0; index < currentRound.length / 2; index++) {
      const id = `match-${index + 1}-${round}`;
      currentRound[index * 2].nextMatchId = id;
      const secondMatch = currentRound[index * 2 + 1];
      if (secondMatch) secondMatch.nextMatchId = id;
      nextRound.push({
        id,
        name: `Match ${index + 1}`,
        nextMatchId: null,
        tournamentRoundText: String(round),
        startTime: new Date().toISOString(),
        state: "SCHEDULED",
        participants: [],
      });
    }
    matches.push(...nextRound);
    currentRound = nextRound;
  }
  return matches;
}
