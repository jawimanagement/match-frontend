import { useMemo, useState } from "react";
import { Alert, App, Button, Divider, Segmented, Spin, Tag, theme } from "antd";
import { DownloadOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import type { DrawBracketTeam } from "@musthida/scoring-entities";
import type { DrawBracket } from "@/application/v2/contracts";
import {
  bracketSlotWidth,
  layoutDrawBracket,
  type BracketLayoutMode,
} from "./draw-bracket-layout";
import { useV2Api } from "./queries";

type Match = DrawBracket["matches"][number];

/** Render the winner's name for solos and the contingent for team events. */
function winnerName(team: DrawBracketTeam | undefined) {
  return team?.participants.length === 1
    ? team.participants[0].name
    : team?.contingent;
}

/** Render the same feeder graph in the draw preview and saved bracket. */
export function DrawBracketView({
  matches,
  teams,
  pdfBracket,
}: {
  matches: Match[];
  teams: readonly DrawBracketTeam[];
  pdfBracket?: DrawBracket;
}) {
  const [mode, setMode] = useState<BracketLayoutMode>("one-sided");
  const [exporting, setExporting] = useState(false);
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const layout = useMemo(
    () => layoutDrawBracket(matches, mode),
    [matches, mode],
  );
  const teamsById = useMemo(
    () => new Map(teams.map((team) => [team.id, team])),
    [teams],
  );
  if (!layout)
    return (
      <Alert type="warning" title="The bracket links could not be displayed." />
    );

  const numbersById = new Map(layout.labels.map(({ match, number }) => [match.id, match.schedule_number ?? number]));

  /** Export the current layout without changing the saved bracket. */
  async function downloadPdf() {
    if (!pdfBracket) return;
    setExporting(true);
    try {
      const { createBracketPdf } = await import("./draw-bracket-pdf");
      const category = pdfBracket.category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
      const file = `${category || "bracket"}-pool-${pdfBracket.pool}-${pdfBracket.id.slice(-6)}-${mode}.pdf`;
      createBracketPdf(pdfBracket, mode).save(file);
    } catch (error) {
      void message.error(error instanceof Error ? error.message : "Could not download the bracket PDF.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="min-w-0 space-y-3" aria-label="Knockout bracket">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented<BracketLayoutMode>
          aria-label="Bracket layout"
          value={mode}
          onChange={setMode}
          options={[
            { label: "One-sided", value: "one-sided" },
            { label: "Two-sided", value: "two-sided" },
          ]}
        />
        {pdfBracket && <Button icon={<DownloadOutlined />} loading={exporting} onClick={downloadPdf}>
          Download PDF
        </Button>}
      </div>
      <div
        className="overflow-x-auto rounded-lg border"
        tabIndex={0}
        role="region"
        aria-label="Bracket diagram"
        style={{
          background: token.colorBgLayout,
          borderColor: token.colorBorderSecondary,
        }}
      >
        <div
          className="relative mx-auto"
          style={{ width: layout.width, height: layout.height }}
        >
          <svg
            className="pointer-events-none absolute inset-0"
            width={layout.width}
            height={layout.height}
            aria-hidden="true"
          >
            {layout.wires.map(({ path, advanced }, index) => (
              <path
                key={index}
                d={path}
                fill="none"
                stroke={advanced ? token.colorPrimary : token.colorTextTertiary}
                strokeWidth={advanced ? 2 : 1.5}
              />
            ))}
          </svg>
          {layout.entrants.map(({ x, y, match, corner, teamId }) => {
            const team = teamId ? teamsById.get(teamId) : undefined;
            const athlete =
              team?.participants.length === 1
                ? team.participants[0].name
                : undefined;
            const name = athlete ?? team?.contingent ?? teamId ?? "Bye";
            // const advances = !!teamId && match.winner === teamId;
            return (
              <div
                key={match.id + corner}
                className="absolute flex h-14 -translate-y-1/2 items-center gap-2 rounded-md border px-2 text-start"
                style={{
                  left: x,
                  top: y,
                  width: bracketSlotWidth,
                  background: token.colorBgContainer,
                  borderColor: token.colorBorder,
                }}
              >
                <Tag color={corner} className="m-0 shrink-0">
                  {corner === "blue" ? "Blue" : "Red"}
                </Tag>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm" title={name}>
                    {name}
                  </div>
                  {athlete && team && (
                    <>
                      <Divider className="!my-0.5" />
                      <div
                        className="truncate text-xs font-semibold"
                        title={team.contingent}
                      >
                        {team.contingent}
                      </div>
                    </>
                  )}
                </div>
                {/* TODO : this could be score of the team */}
                {name !== "Bye" && (
                  <span
                    className="shrink-0 border-[0.5px] !border-[#6e7175] flex items-center justify-center rounded-md w-15 h-10"
                    aria-label="Winner"
                  >
                    0
                  </span>
                )}
              </div>
            );
          })}
          {layout.labels.map(({ match, x, y, below, number: bracketNumber }) => {
            const matchNumber = match.schedule_number ?? bracketNumber;
            const nextNumber = match.next_match_schedule_id
              ? numbersById.get(match.next_match_schedule_id)
              : undefined;
            const name = match.winner
              ? winnerName(teamsById.get(match.winner))
              : undefined;
            const number = nextNumber
              ? `Match #${matchNumber}`
              : `Final · #${matchNumber}`;
            const progression =
              nextNumber &&
              `Feeds match #${nextNumber}, ${match.next_corner} corner`;
            const details = [match.schedule_number != null && `Bracket match #${match.bracket_number}`, name && `Winner: ${name}`, progression]
              .filter(Boolean)
              .join(" · ");
            return (
              <span
                key={match.id}
                title={details ? `${number} · ${details}` : number}
                className={`absolute -translate-x-1/2 whitespace-nowrap text-xs font-semibold ${below ? "mt-2" : "-mt-1 -translate-y-full"}`}
                style={{
                  left: x,
                  top: y,
                  color:
                    !nextNumber || match.winner
                      ? token.colorPrimary
                      : token.colorTextSecondary,
                }}
              >
                {number}
                {match.winner && <span aria-hidden="true"> ✓</span>}
                {details && <span className="sr-only"> · {details}</span>}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Load a saved bracket directly from its shareable admin URL. */
export default function SavedDrawBracket({
  id,
  backHref,
}: {
  id: string;
  backHref: string;
}) {
  const api = useV2Api();
  const query = useQuery({
    queryKey: ["draw", "group", id],
    queryFn: ({ signal }) => api.draw.bracket(id, signal),
  });
  const bracket = query.data;
  return (
    <div className="space-y-4">
      <Button href={backHref}>Back to draws</Button>
      {query.isPending && <Spin />}
      {query.error && <Alert type="error" title={query.error.message} />}
      {bracket && (
        <>
          <h2 className="text-lg font-semibold">
            {bracket.category} · Pool {bracket.pool}
          </h2>
          <p>
            {bracket.team_count} teams · Drawn{" "}
            {new Date(bracket.drawed).toLocaleString()}
          </p>
          <Button
            href={`?${new URLSearchParams({
              section: "draw",
              view: "placements",
              weight: bracket.weight_id,
              event: bracket.event_id,
              pool: String(bracket.pool),
            })}`}
          >
            View placements
          </Button>
          <DrawBracketView matches={bracket.matches} teams={bracket.teams} pdfBracket={bracket} />
        </>
      )}
    </div>
  );
}
