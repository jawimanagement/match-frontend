import React, { useEffect, useRef } from "react";

const BracketCanvas = ({ matches }) => {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");

        // Canvas setup
        const width = 1000;
        const height = 600;
        canvas.width = width;
        canvas.height = height;
        ctx.clearRect(0, 0, width, height);
        ctx.font = "14px Arial";

        const lineHeight = 50;
        const columnWidth = 200;
        const boxHeight = 40;
        const padding = 10;

        const drawText = (text, x, y, align = "left") => {
            ctx.textAlign = align;
            ctx.fillStyle = "#000";
            ctx.fillText(text, x, y);
        };

        const drawMatchLine = (x, y1, y2, matchNo) => {
            ctx.strokeStyle = "#000";
            ctx.beginPath();
            ctx.moveTo(x, y1);
            ctx.lineTo(x + columnWidth / 2, y1);
            ctx.lineTo(x + columnWidth / 2, y2);
            ctx.lineTo(x + columnWidth, y2);
            ctx.stroke();

            // Draw match number
            ctx.fillStyle = "red";
            ctx.font = "16px Arial";
            ctx.fillText(matchNo, x + columnWidth / 2 - 5, (y1 + y2) / 2);
            ctx.fillStyle = "#000";
        };

        const drawInitialMatches = () => {
            const positions = [];
            let y = padding;
            matches.forEach((match, idx) => {
                console.log({ match })
                const x = padding;
                const y1 = y;
                const y2 = y + boxHeight;

                // Draw red corner
                drawText(match.teams.red.athlete, x, y1 + 15);
                drawText(match.teams.red.contingent, x, y1 + 30);
                ctx.beginPath();
                ctx.moveTo(x + 150, y1 + 10);
                ctx.lineTo(x + 250, y1 + 10);
                ctx.stroke();

                // Draw blue corner
                drawText(match.teams.blue.athlete, x, y2 + 15);
                drawText(match.teams.blue.contingent, x, y2 + 30);
                ctx.beginPath();
                ctx.moveTo(x + 150, y2 + 10);
                ctx.lineTo(x + 250, y2 + 10);
                ctx.stroke();

                // Connector and match number
                drawMatchLine(x + 250, y1 + 10, y2 + 10, match.partai);

                positions.push((y1 + y2) / 2); // mid point of the match
                y += lineHeight * 2;
            });
            return positions;
        };

        const drawNextRound = (positions, startX, matchNos) => {
            const nextPositions = [];
            for (let i = 0; i < positions.length; i += 2) {
                const y1 = positions[i];
                const y2 = positions[i + 1];
                const x = startX;

                drawMatchLine(x, y1, y2, matchNos.shift());
                nextPositions.push((y1 + y2) / 2);
            }
            return nextPositions;
        };

        // Draw first round
        const initialPositions = drawInitialMatches();

        // Second round (quarterfinals)
        const secondPositions = drawNextRound(initialPositions, 450, [3, 4]);

        // Final round
        drawNextRound(secondPositions, 700, [5]);
    }, [matches]);

    return <canvas ref={canvasRef} style={{ border: "1px solid #ccc" }} />;
};

export default BracketCanvas;
