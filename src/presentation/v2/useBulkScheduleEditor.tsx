import { useState } from "react";
import { Alert, Button, InputNumber, Popconfirm, Select } from "antd";
import type { TableProps } from "antd";
import { useQuery } from "@tanstack/react-query";
import type { Row } from "@/application/v2/contracts";
import { useV2Api, useV2Write } from "./queries";

interface AssignmentDraft {
  arena: number | null;
  schedule_number: number | null;
}

/** Keep schedule drafts across table pages and submit changed rows together. */
export function useBulkScheduleEditor(eventId: string | undefined, loading: boolean) {
  const api = useV2Api();
  const [selected, setSelected] = useState<Row[]>([]);
  const [drafts, setDrafts] = useState<Record<string, AssignmentDraft>>();
  const event = useQuery({
    queryKey: ["events", "detail", eventId],
    queryFn: ({ signal }) => api.resources.events.detail(eventId!, signal),
    enabled: Boolean(eventId && selected.length),
  });
  const save = useV2Write(api.bulkAssignment, () => {
    setDrafts(undefined);
    setSelected([]);
  });
  const count = event.data?.arena;
  const arenaOptions = typeof count === "number" && count > 0
    ? Array.from({ length: count }, (_, index) => ({ value: index + 1, label: `Arena ${index + 1}` }))
    : [];
  const changed = selected.filter(row => drafts && (
    drafts[row.id].arena !== (row.arena ?? null) || drafts[row.id].schedule_number !== (row.schedule_number ?? null)
  ));
  const valid = changed.every(({ id }) => {
    const draft = drafts![id];
    return draft.arena != null && draft.arena > 0 && draft.arena <= arenaOptions.length &&
      draft.schedule_number != null && Number.isInteger(draft.schedule_number) && draft.schedule_number > 0 &&
      draft.schedule_number <= 2147483647;
  });

  /** Discard the draft or clear all state when switching events. */
  function reset(clearSelection = false) {
    setDrafts(undefined);
    if (clearSelection) setSelected([]);
    save.reset();
  }

  /** Preserve a stable set of values while the operator moves between pages. */
  function begin() {
    reset();
    setDrafts(Object.fromEntries(selected.map(row => [row.id, {
      arena: typeof row.arena === "number" ? row.arena : null,
      schedule_number: typeof row.schedule_number === "number" ? row.schedule_number : null,
    }])));
  }

  /** Apply changes to all selected rows in a single request. */
  function submit() {
    if (!eventId || !valid || !changed.length) return;
    save.mutate({
      eventId,
      matches: changed.map(({ id }) => ({ id, arena: drafts![id].arena!, schedule_number: drafts![id].schedule_number! })),
    });
  }

  const rowSelection: TableProps<Row>["rowSelection"] = {
    preserveSelectedRowKeys: true,
    selectedRowKeys: selected.map(({ id }) => id),
    getCheckboxProps: row => ({
      disabled: !eventId || loading || Boolean(drafts) || row.status !== "pending" ||
        (selected.length >= 500 && !selected.some(({ id }) => id === row.id)),
    }),
    onChange: (_, rows) => setSelected(rows.slice(0, 500)),
  };

  /** Render inline fields only for selected rows and editable columns. */
  function field(key: string, row: Row) {
    const draft = drafts?.[row.id];
    if (!draft) return undefined;
    if (key === "arena")
      return <Select aria-label={`Arena for match ${row.bracket_number ?? row.id}`} value={draft.arena}
        options={arenaOptions} disabled={save.isPending} style={{ minWidth: 105 }}
        onChange={(arena: number) => setDrafts({ ...drafts, [row.id]: { ...draft, arena } })} />;
    if (key === "schedule_number")
      return <InputNumber aria-label={`Schedule number for match ${row.bracket_number ?? row.id}`}
        min={1} max={2147483647} precision={0} value={draft.schedule_number} disabled={save.isPending}
        onChange={schedule_number => setDrafts({ ...drafts, [row.id]: { ...draft, schedule_number } })} />;
    return undefined;
  }

  return {
    selectedIds: selected.map(({ id }) => id),
    editing: Boolean(drafts), reset, rowSelection, field,
    controls: drafts ? <>
      <Select aria-label="Set arena for selected matches" placeholder="Set arena for selected"
        options={arenaOptions} disabled={save.isPending} value={undefined} style={{ minWidth: 180 }}
        onChange={(arena: number) => setDrafts(Object.fromEntries(
          Object.entries(drafts).map(([id, draft]) => [id, { ...draft, arena }]),
        ))} />
      <Popconfirm title={`Save changes to ${changed.length} matches?`} onConfirm={submit} okText="Save"
        disabled={!changed.length || !valid || save.isPending}>
        <Button type="primary" loading={save.isPending} disabled={!changed.length || !valid}>Save</Button>
      </Popconfirm>
      <Button disabled={save.isPending} onClick={() => reset()}>Cancel</Button>
    </> : <Button disabled={!eventId || !selected.length || loading || !arenaOptions.length}
      loading={event.isFetching} onClick={begin}>Edit{selected.length ? ` (${selected.length})` : ""}</Button>,
    feedback: save.error || event.error
      ? <Alert type="error" title={(save.error ?? event.error)?.message} />
      : event.data && !arenaOptions.length
        ? <Alert type="warning" title="Configure the event’s arenas before editing matches." />
        : null,
  };
}
