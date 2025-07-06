import jawiBrackets from "@/utils/brackets";
import React from "react";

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


export type Player = {
    title: string,
    nationality?: string
}

export default function BracketTry({ data }: { data: Data }) {

    React.useEffect(() => {
        const mobileOptions = {
            navButtonsPosition: 'beforeTitles',
            visibleRoundsCount: 1,
            matchMaxWidth: 500,
            leftNavButtonHTML: `<div style="padding: 7px;">< PREV ROUND</div>`,
            rightNavButtonHTML: `<div style="padding: 7px;">NEXT ROUND ></div>`,
            roundTitlesFontSize: 20,
            roundTitlesVerticalPadding: 4,
            matchFontSize: 14,
            matchHorMargin: 2,
            distanceBetweenScorePairs: 10,
            disableHighlight: true,
            verticalScrollMode: 'mixed',
            scrollButtonPadding: '0px'
        }

        let options = {
            getEntryStatusHTML: (es) => {
                return `<div style="width: 30px; text-align: center; color: #818181; font-size: 12px;">${es || ''}</div>`
            },
            getNationalityHTML: p => {
                return `<img style="width: 16px; visibility: ${p.nationality ? 'visible' : 'hidden'}"
                src="https://flagcdn.com/16x12/${p.nationality?.toLowerCase()}.png">`
            }
        }

        if (window.innerWidth < 700) {
            options = { ...options, ...mobileOptions, ...{ useClassicalLayout: true } }
        }

        console.log(data);
        const el = document.querySelector("#brackets");

        requestAnimationFrame(() => {
            if (el) jawiBrackets.createBracket(data, document.querySelector("#brackets"), options);
        });

    }, [data]);

    return <div id="brackets" />;
}