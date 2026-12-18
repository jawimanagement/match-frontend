import { useEffect, useRef, useState } from "react";
import { Alert, Button, Checkbox, InputNumber, Modal, Popconfirm, Select, Space } from "antd";
import type {
  DrawCandidate,
  DrawGroupInput,
  DrawGroupResult,
} from "@/application/v2/contracts";
import { buildDrawBracket } from "@/application/v2/draw-bracket";
import { splitDraw } from "@/application/v2/split-draw";
import { DrawBracketView } from "./DrawBracketView";
import { drawTeamLabel, previewDrawMatches } from "./draw-display";
import { useV2Api, useV2Write } from "./queries";

/** Preview a shuffled knockout bracket and persist only the frozen arrangement. */
export default function DrawBracketForm({
  teams,
  bracketHref,
  onClose,
  onSaved,
}: {
  teams: DrawCandidate[];
  bracketHref: (id: string) => string;
  onClose: () => void;
  onSaved: (results: DrawGroupResult[]) => void;
}) {
  const api = useV2Api();
  const [result, setResult] = useState<DrawGroupInput["result"]>();
  const [drawing, setDrawing] = useState(false);
  const [limited, setLimited] = useState(false);
  const [limit, setLimit] = useState<number | null>(null);
  const [groups, setGroups] = useState<ReturnType<typeof splitDraw>>();
  const [groupIndex, setGroupIndex] = useState(0);
  const [invalidLimit, setInvalidLimit] = useState<string>();
  const shuffleTimer = useRef<number | undefined>(undefined);
  const save = useV2Write(api.draw.save);
  const saveBatch = useV2Write(api.draw.saveBatch);
  const saving = save.isPending || saveBatch.isPending;
  const error = save.error ?? saveBatch.error;
  const preview = limited ? groups?.[groupIndex]?.result : result;

  useEffect(() => () => window.clearInterval(shuffleTimer.current), []);

  /** Start a fresh shuffle and show the first arrangement immediately. */
  function startDraw() {
    if (limited) {
      saveBatch.reset();
      try {
        setGroups(splitDraw(teams, limit ?? 0));
        setGroupIndex(0);
        setInvalidLimit(undefined);
      } catch (error) {
        setGroups(undefined);
        setInvalidLimit(error instanceof Error ? error.message : "Could not split the draw.");
      }
      return;
    }
    const ids = teams.map(({ id }) => id);
    save.reset();
    setResult(buildDrawBracket(ids));
    shuffleTimer.current = window.setInterval(
      () => setResult(buildDrawBracket(ids)),
      150,
    );
    setDrawing(true);
  }

  /** Freeze the current preview so the saved payload matches what the operator sees. */
  function stopDraw() {
    window.clearInterval(shuffleTimer.current);
    shuffleTimer.current = undefined;
    setDrawing(false);
  }

  /** Reserve a tab from the click before waiting on the server response. */
  async function confirmSave() {
    if (!preview || drawing || saving) return;
    const [scope] = teams;
    const tab = limited ? null : window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    let saved: DrawGroupResult[];
    try {
      const input = { weightId: scope.weight_id, event_id: scope.event_id };
      saved = limited && groups
        ? await saveBatch.mutateAsync({ ...input, brackets: groups.map(({ result }) => result) })
        : [await save.mutateAsync({ ...input, draw_type: "match", result: preview })];
    } catch {
      tab?.close();
      return;
    }
    tab?.location.replace(bracketHref(saved[0].id));
    onSaved(saved);
  }

  return (
    <Modal
      open
      title={`Draw ${teams.length} teams · ${teams[0].category}`}
      width={1040}
      styles={{ body: { maxHeight: "65vh", overflowY: "auto" } }}
      closable={!saving}
      onCancel={() => {
        if (!saving) onClose();
      }}
      footer={
        <Space wrap>
          <Button disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          {!limited && <Button disabled={!drawing || saving} onClick={stopDraw}>
            Stop
          </Button>}
          <Button
            type={preview ? "default" : "primary"}
            disabled={drawing || saving}
            onClick={startDraw}
          >
            {limited ? "Generate brackets" : "Draw"}
          </Button>
          <Popconfirm
            title="Save this draw?"
            description="This creates the draw placements and match schedules."
            okText="Confirm"
            cancelText="Cancel"
            disabled={!preview || drawing || saving}
            onConfirm={confirmSave}
          >
            <Button
              type="primary"
              disabled={!preview || drawing}
              loading={saving}
            >
              Save
            </Button>
          </Popconfirm>
        </Space>
      }
    >
      <Space wrap className="mb-3">
        <Checkbox checked={limited} disabled={drawing || saving} onChange={({ target }) => {
          setLimited(target.checked);
          setResult(undefined);
          setGroups(undefined);
          setInvalidLimit(undefined);
          save.reset();
          saveBatch.reset();
        }}>Limit teams per bracket</Checkbox>
        {limited && <InputNumber aria-label="Maximum teams per bracket" placeholder="Team limit" min={2}
          precision={0} value={limit} disabled={saving} onChange={(value) => {
            setLimit(value);
            setGroups(undefined);
            setInvalidLimit(undefined);
            saveBatch.reset();
          }} />}
      </Space>
      {(error || invalidLimit) && (
        <Alert className="mb-3" type="error" title={invalidLimit ?? error?.message} />
      )}
      <p aria-live="polite" className="mb-3">
        {drawing
          ? "Shuffling teams. Select Stop to freeze the bracket."
          : preview
            ? limited ? `${groups?.length} brackets ready to save.` : "Bracket ready to save."
            : limited ? "Enter a team limit and generate brackets."
            : "Review the selected teams, then select Draw."}
      </p>
      {limited && groups && <Space direction="vertical" className="mb-3">
        <Select aria-label="Preview bracket" value={groupIndex} onChange={setGroupIndex} options={groups.map((group, index) => ({
          value: index,
          label: `Bracket ${index + 1} · ${group.result.reduce((count, match) => count + match.teams.length, 0)} teams${group.openingClashes.length ? " · Same-contingent matchup" : ""}`,
        }))} />
        {groups[groupIndex].openingClashes.length > 0 && <Alert type="warning"
          title={`Same-contingent matchup: ${groups[groupIndex].openingClashes.join(", ")}`} />}
      </Space>}
      {preview ? (
        <DrawBracketView matches={previewDrawMatches(preview)} teams={teams} />
      ) : (
        <ol className="max-h-72 list-decimal overflow-auto pl-6">
          {teams.map((team) => (
            <li key={team.id}>{drawTeamLabel(team)}</li>
          ))}
        </ol>
      )}
    </Modal>
  );
}
