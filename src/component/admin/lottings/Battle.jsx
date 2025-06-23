import { CustomMatch } from "@/component/ui/CustomMatch";
import { randomLetter } from "@/utils/globals";
import { Match, SingleEliminationBracket } from "react-tournament-brackets";

export default function LottingBattle() {
    const createParticipant = (isWinner = false, athlete = "", contingent = "") => ({
        id: randomLetter(),
        name: athlete && athlete !== "" ? athlete : randomLetter(),
        resultText: isWinner ? "0" : "8", // can be score
        isWinner,
        status: null,
        contingent: contingent && contingent !== "" ? contingent : randomLetter(),
    });

    const matches = [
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
            tournamentRoundText: "1",
            state: "DONE",
            participants: [createParticipant(true), createParticipant(false)],
        },
        {
            id: 11,
            name: "Round 1",
            nextMatchId: 6,
            tournamentRoundText: "2",
            state: "DONE",
            participants: [createParticipant(true, "Asu", "Kirek"), createParticipant(false)],
        },
        {
            id: 22,
            name: "Round 1",
            nextMatchId: 6,
            tournamentRoundText: "3",
            state: "DONE",
            participants: [createParticipant(false), createParticipant(true)],
        },
        {
            id: 5,
            name: "Round 1",
            nextMatchId: 9,
            tournamentRoundText: "4",
            state: "DONE",
            participants: [createParticipant(true), createParticipant(false, "Pemenang", "Partai 1")],
        },
        {
            id: 6,
            name: "Round 1",
            nextMatchId: 9,
            tournamentRoundText: "5",
            state: "DONE",
            participants: [createParticipant(true, "Pemenang", "Partai 2"), createParticipant(false, "Pemenang", "Partai 3")],
        },
        {
            id: 9,
            name: "Final",
            nextMatchId: null,
            tournamentRoundText: "6",
            state: "DONE",
            participants: [createParticipant(true, "Pemenang", "Partai 4"), createParticipant(false, "Pemenang", "Partai 5")],
        }
    ];


    return (
        <div className="!w-full !h-[500px] overflow-y-auto">
            <SingleEliminationBracket
                // @ts-ignore
                matches={matches}
                matchComponent={CustomMatch}
                options={{
                    style: {
                        width: 400,
                        boxHeight: 120,
                        connectorColorHighlight: "red",
                        roundSeparatorWidth: 10,
                    },
                }}
            />
        </div>
    )
}