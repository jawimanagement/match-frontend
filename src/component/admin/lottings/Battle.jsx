import { CustomMatch } from "@/component/ui/CustomMatch";
import { randomLetter } from "@/utils/globals";
import { Match, SingleEliminationBracket } from "react-tournament-brackets";

export default function LottingBattle() {
    const createParticipant = (isWinner = false) => ({
        id: randomLetter(),
        name: randomLetter(),
        resultText: isWinner ? "0" : "8", // can be score
        isWinner,
        status: null,
        contingent: randomLetter(),
    });

    const matches = [
        // Round 1
        {
            id: 1,
            name: "Round 1",
            nextMatchId: 5,
            // tournamentRoundText: "1",
            state: "DONE",
            participants: [createParticipant(true)],
        },
        {
            id: 2,
            name: "Round 1",
            nextMatchId: 5,
            tournamentRoundText: "2",
            state: "DONE",
            participants: [createParticipant(true), createParticipant(false)],
        },
        {
            id: 11,
            name: "Round 1",
            nextMatchId: 55,
            tournamentRoundText: "3",
            state: "DONE",
            participants: [createParticipant(true), createParticipant(false)],
        },
        {
            id: 22,
            name: "Round 1",
            nextMatchId: 55,
            tournamentRoundText: "4",
            state: "DONE",
            participants: [createParticipant(false), createParticipant(true)],
        },
        // Round 2 (Semi-final)
        {
            id: 5,
            name: "Round 1",
            nextMatchId: 9,
            tournamentRoundText: "5",
            state: "DONE",
            participants: [createParticipant(true), createParticipant(false)],
        },
        {
            id: 6,
            name: "Round 1",
            nextMatchId: 9,
            tournamentRoundText: "6",
            state: "DONE",
            participants: [createParticipant(true), createParticipant(false)],
        },
        // Round 2(Semi - final)
        // Final
        {
            id: 55,
            name: "Semi Final",
            nextMatchId: 9,
            tournamentRoundText: "7",
            state: "DONE",
            participants: [createParticipant(true), createParticipant(false)],
        },
        {
            id: 9,
            name: "Final",
            nextMatchId: null,
            tournamentRoundText: "7",
            state: "DONE",
            participants: [createParticipant(true), createParticipant(false)],
        }
    ];


    return (
        <div className="!w-full !h-[500px] overflow-y-auto">
            <SingleEliminationBracket
                matches={matches}
                matchComponent={CustomMatch}
                options={{
                    style: {
                        width: 400,
                        boxHeight: 120,
                        connectorColorHighlight: "red"
                    },
                }}
            />
        </div>
    )
}