import React from 'react';
import { InMemoryDatabase } from "brackets-memory-db";
import { BracketsManager, DataTypes, ValueToArray } from "brackets-manager";
import "brackets-viewer/dist/brackets-viewer.min.css";
import "brackets-viewer/dist/brackets-viewer.min.js";

declare global {
  interface Window {
    bracketsViewer: any;
  }
}

export default function BracketViewer({ participants, size }: { participants: string[], size: number }) {
  const [data, setData] = React.useState<ValueToArray<DataTypes> | null>(null);
  const storage = new InMemoryDatabase();
  const manager = new BracketsManager(storage);

  console.log({ manager, participants, size });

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

  const preRender = async () => {
    const bracketsViewerNode = document.querySelector(".brackets-viewer");
    bracketsViewerNode?.replaceChildren();
    // manager.reset.seeding(0);

    window.bracketsViewer.onMatchClicked = async (match: any) => {
      console.log("A match was clicked", match);

      try {
        // await manager.update.match({
        //   id: match.id,
        //   opponent1: { score: 5 },
        //   opponent2: { score: 7, result: "win" }
        // });
        // const tourneyData2 = await manager.get.currentMatches(0);
        const tourneyData = await manager.get.stageData(0);
        setData(tourneyData);
        // console.log("A tourney", tourneyData2);
      } catch (error) { }
    };

    if (data && data.participant !== null) {
      // This is optional. You must do it before render().
      // window.bracketsViewer.setParticipantImages(
      //   data.participant.map((participant) => ({
      //     participantId: participant.id || 1,
      //     imageUrl: "https://github.githubassets.com/pinned-octocat.svg"
      //   }))
      // );

      window.bracketsViewer.render(
        {
          stages: data.stage,
          matches: data.match,
          matchGames: data.match_game,
          participants: data.participant,
          // root: bracketsViewerNode,
        },
        {
          customRoundName: (info: { fractionOfFinal: number; groupType: string; finalType: string; roundCount: number; roundNumber: any; }, t: (arg0: string) => any) => {
            // You have a reference to `t` in order to translate things.
            // Returning `undefined` will fallback to the default round name in the current language.
            if (info.fractionOfFinal === 1 / 2) {
              if (info.groupType === "single-bracket") {
                // Single elimination
                return "Semi Finals";
              } else {
                // Double elimination
                return `${t(`abbreviations.${info.groupType}`)} ESemi Finals`;
              }
            }
            if (info.fractionOfFinal === 1 / 4) {
              return "Quarter Finals";
            }

            if (info.finalType === "grand-final") {
              if (info.roundCount > 1) {
                return `${t(`abbreviations.${info.finalType}`)} Final Round ${info.roundNumber
                  }`;
              }
              return `Grand Final`;
            }
          },
          participantOriginPlacement: "before",
          separatedChildCountLabel: true,
          showSlotsOrigin: true,
          showLowerBracketSlotsOrigin: true,
          highlightParticipantOnHover: true
        }
      );
    }
    console.log(data);
  };

  function padParticipantsToPowerOfTwo(participants: string[]) {
    const current = participants.length;
    const nextPower = Math.pow(2, Math.ceil(Math.log2(current)));
    const padded = [...participants];

    for (let i = current; i < nextPower; i++) {
      padded.push(`BYE ${i - current + 1}`);
    }

    return padded;
  }

  const rendering = async () => {

    await cleanup();

    // await manager.reset.seeding(0);

    const paddedParticipants = padParticipantsToPowerOfTwo(participants);

    await manager.create.stage({
      name: "Tournament Brackets",
      tournamentId: 0,
      // type,
      // type: 'round_robin',
      type: "round_robin",
      seeding: paddedParticipants,
      settings: {
        seedOrdering: ["groups.seed_optimized"],
        balanceByes: false,
        size: size,
        matchesChildCount: 0,
        consolationFinal: false,
        groupCount: 1,
      }
    });
    const tournamentData = await manager.get.stageData(0);
    setData(tournamentData);
  };

  React.useEffect(() => {
    console.log({ rendering: true });
    rendering();
  }, [participants]);

  React.useEffect(() => {
    preRender();
  }, [data, participants]);

  return (
    <div className="TournamentBracketsEditor">
      <div className="brackets-viewer"></div>
    </div>
  );
}