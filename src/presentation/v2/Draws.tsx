import { Button } from "antd";
import { useSearchParams } from "react-router-dom";
import DrawCandidates from "./DrawCandidates";
import DrawGroups from "./DrawGroups";
import DrawPlacements from "./DrawPlacements";
import SavedDrawBracket from "./DrawBracketView";

/** Route draw tables, saved bracket links, and standalone placement tools. */
export default function Draws() {
  const [params, setParams] = useSearchParams();
  const id = params.get("id");
  const view = params.get("view");
  const weight = params.get("weight");
  const pool = Number(params.get("pool"));

  /** Keep the current deployment path when opening a bracket in another tab. */
  function bracketHref(groupId: string) {
    const url = new URL(window.location.pathname, window.location.origin);
    url.search = new URLSearchParams({
      section: "draw",
      id: groupId,
    }).toString();
    return url.href;
  }

  if (id) return <SavedDrawBracket id={id} backHref="?section=draw" />;
  if (view === "placements")
    return (
      <div className="space-y-4">
        <Button onClick={() => setParams({ section: "draw" })}>
          Back to draws
        </Button>
        <DrawPlacements
          key={params.toString()}
          all={!weight}
          selection={
            weight
              ? {
                  weightId: weight,
                  pool: Number.isInteger(pool) && pool > 0 ? pool : undefined,
                  eventId: params.get("event") ?? undefined,
                  drawType: "match",
                }
              : undefined
          }
        />
      </div>
    );

  return (
    <div className="space-y-8">
      <Button
        onClick={() => setParams({ section: "draw", view: "placements" })}
      >
        Placement records
      </Button>
      <DrawCandidates bracketHref={bracketHref} />
      <DrawGroups bracketHref={bracketHref} />
    </div>
  );
}
