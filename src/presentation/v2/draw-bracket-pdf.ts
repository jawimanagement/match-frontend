import { jsPDF } from "jspdf";
import type { DrawBracket } from "@/application/v2/contracts";
import { layoutDrawBracket, type BracketLayoutMode } from "./draw-bracket-layout";

const margin = 28;
const paperSizes = [[595.28, 841.89], [841.89, 1190.55], [1190.55, 1683.78], [1683.78, 2383.94], [2383.94, 3370.39]];
// Keep corner labels at 9 pt or larger on the printed sheet.
const minimumScale = 0.75;
const preferredScale = 0.9;
const printRowGap = 64;
const minimumSlotWidth = 190;

/** Choose the smallest standard sheet that keeps the diagram readable. */
function selectPaper(width: number, height: number, header: number) {
  for (const [short, long] of paperSizes) {
    const orientations = [[short, long], [long, short]].map(([w, h]) => ({
      width: w, height: h,
      scale: Math.min((w - 2 * margin) / width, (h - header - margin) / height),
    }));
    const best = orientations[0].scale >= orientations[1].scale ? orientations[0] : orientations[1];
    if (best.scale >= minimumScale) return { ...best, scale: Math.min(best.scale, preferredScale) };
  }
  return {
    width: Math.max(paperSizes[0][0], width * minimumScale + 2 * margin),
    height: Math.max(paperSizes[0][1], height * minimumScale + header + margin),
    scale: minimumScale,
  };
}

/** Create a single vector PDF page from the same graph used by the bracket view. */
export function createBracketPdf(bracket: DrawBracket, mode: BracketLayoutMode) {
  const measure = new jsPDF({ unit: "pt" });
  const teams = new Map(bracket.teams.map((team) => [team.id, team]));
  const teamLabel = (id: string | null) => {
    const team = id ? teams.get(id) : undefined;
    return team?.participants.length === 1
      ? { name: team.participants[0].name, contingent: team.contingent }
      : { name: team?.contingent ?? id ?? "Bye", contingent: "" };
  };
  const labels = [...teams.keys()].map(teamLabel);
  measure.setFontSize(14);
  const nameWidth = Math.max(0, ...labels.map(({ name }) => measure.getTextWidth(name)));
  measure.setFont("helvetica", "bold").setFontSize(13);
  const contingentWidth = Math.max(0, ...labels.map(({ contingent }) => measure.getTextWidth(contingent)));
  const slotWidth = Math.max(minimumSlotWidth, 70 + Math.max(nameWidth, contingentWidth));
  const layout = layoutDrawBracket(bracket.matches, mode, slotWidth, printRowGap);
  if (!layout) throw new Error("The bracket links could not be exported.");

  measure.setFontSize(16);
  const title: string[] = measure.splitTextToSize(`${bracket.category} | Pool ${bracket.pool}`, paperSizes[0][0] - 2 * margin);
  const header = margin + title.length * 20 + 23;
  const paper = selectPaper(layout.width, layout.height, header);
  // jsPDF caps page dimensions at 14,400 units. UserUnit preserves the physical size.
  const userUnit = Math.ceil(Math.max(paper.width, paper.height) / 14_400);
  const pdf = new jsPDF({
    unit: "pt", compress: true, userUnit,
    format: [paper.width / userUnit, paper.height / userUnit],
    orientation: paper.width > paper.height ? "landscape" : "portrait",
  });
  const scale = paper.scale / userUnit;
  const left = (paper.width - layout.width * paper.scale) / (2 * userUnit);
  const x = (value: number) => left + value * scale;
  const y = (value: number) => header / userUnit + value * scale;
  const date = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
  }).format(bracket.drawed);
  pdf.setProperties({ title: title.join(" "), subject: "Knockout bracket" });
  pdf.setTextColor(23, 34, 55).setFont("helvetica", "bold").setFontSize(16 / userUnit);
  title.forEach((line, index) => pdf.text(line, margin / userUnit, (margin + 14 + index * 20) / userUnit));
  pdf.setFont("helvetica", "normal").setFontSize(10 / userUnit).setTextColor(65, 79, 100);
  pdf.text(`${bracket.team_count} teams | Drawn ${date} WIB | ${mode === "two-sided" ? "Two-sided" : "One-sided"}`,
    margin / userUnit, (header - 9) / userUnit);

  for (const { from, to, advanced } of layout.wires) {
    if (advanced) pdf.setDrawColor(49, 95, 203);
    else pdf.setDrawColor(102, 118, 145);
    pdf.setLineWidth((advanced ? 2 : 1.5) * scale);
    pdf.line(x(from.x), y(from.y), x(to.x), y(from.y));
    if (from.y !== to.y) pdf.line(x(to.x), y(from.y), x(to.x), y(to.y));
  }

  for (const slot of layout.entrants) {
    const { name, contingent } = teamLabel(slot.teamId);
    pdf.setFillColor(248, 250, 253).setDrawColor(179, 191, 209).setLineWidth(1 * scale);
    pdf.roundedRect(x(slot.x), y(slot.y - 28), slotWidth * scale, 56 * scale, 5 * scale, 5 * scale, "FD");
    pdf.setFont("helvetica", "bold").setFontSize(12 * scale);
    if (slot.corner === "blue") pdf.setTextColor(35, 78, 135);
    else pdf.setTextColor(148, 57, 67);
    pdf.text(slot.corner === "blue" ? "Blue" : "Red", x(slot.x + 12), y(slot.y + 4));
    pdf.setTextColor(23, 34, 55).setFont("helvetica", "normal").setFontSize(14 * scale);
    pdf.text(name, x(slot.x + 54), y(slot.y + (contingent ? -3 : 5)));
    if (contingent) {
      pdf.setFont("helvetica", "bold").setFontSize(13 * scale).setTextColor(65, 79, 100);
      pdf.text(contingent, x(slot.x + 54), y(slot.y + 16));
    }
  }

  pdf.setFont("helvetica", "bold").setFontSize(13 * scale);
  for (const label of layout.labels) {
    const final = !label.match.next_match_schedule_id;
    if (final) pdf.setTextColor(49, 95, 203);
    else pdf.setTextColor(65, 79, 100);
    pdf.text(`${final ? "Final" : "Match"} #${label.match.schedule_number ?? label.number}`, x(label.x),
      y(label.y + (label.below ? 18 : -7)), { align: "center" });
  }
  return pdf;
}
