import { useState } from "react";
import { Alert, Button, Modal, Radio, Select, Space, Table } from "antd";
import { useMutation } from "@tanstack/react-query";
import type { DrawGroupSummary, GenerateScheduleRequest, SchedulePlan } from "@/application/v2/contracts";
import { useV2Api, useV2Write } from "./queries";

interface Props {
  eventId: string;
  arenaCount: number;
  groups: DrawGroupSummary[];
  onClose: () => void;
  onSaved: () => void;
}

/** Configure arena assignment, preview the actual plan, and confirm the displayed result. */
export default function GenerateScheduleForm({ eventId, arenaCount, groups, onClose, onSaved }: Props) {
  const api = useV2Api();
  const [mode, setMode] = useState<GenerateScheduleRequest["mode"]>("manual");
  const [numbering, setNumbering] = useState<GenerateScheduleRequest["numbering"]>("continue");
  const [arenas, setArenas] = useState(() => Array.from({ length: arenaCount }, (_, i) => i + 1));
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [first, setFirst] = useState(1);
  const [last, setLast] = useState(arenaCount);
  const [review, setReview] = useState<{ request: GenerateScheduleRequest; plan: SchedulePlan }>();
  const preview = useMutation({ mutationFn: api.scheduleGeneration.preview });
  const save = useV2Write(api.scheduleGeneration.save, onSaved);
  const busy = preview.isPending || save.isPending;
  const arenaOptions = Array.from({ length: arenaCount }, (_, i) => ({ value: i + 1, label: `Arena ${i + 1}` }));
  const allowed = arenaOptions.filter(({ value }) => arenas.includes(value));
  const groupsById = new Map(groups.map((group) => [group.id, group]));

  /** Discard a preview whenever any input changes. */
  function clearPreview() {
    setReview(undefined);
    preview.reset();
    save.reset();
  }

  /** Prefer the operator's override, then rotate through the allowed arenas in table order. */
  function arenaFor(id: string, index: number) {
    return overrides[id] ?? arenas[index % arenas.length];
  }

  /** Keep the exact request so confirmation uses the same random seed and settings. */
  function requestPreview() {
    clearPreview();
    const common = {
      group_ids: groups.map(({ id }) => id), numbering,
      seed: crypto.getRandomValues(new Uint32Array(1))[0],
    };
    const request: GenerateScheduleRequest = mode === "manual"
      ? { ...common, mode, arenas, assignments: groups.map(({ id }, index) => ({ group_id: id, arena: arenaFor(id, index) })) }
      : mode === "range" ? { ...common, mode, first_arena: first, last_arena: last }
      : { ...common, mode };
    preview.mutate({ eventId, request }, { onSuccess: (plan) => setReview({ request, plan }) });
  }

  return (
    <Modal open width={850} title={`Generate schedule · ${groups.length} selected pools`}
      onCancel={onClose} closable={!busy} maskClosable={!busy} keyboard={!busy}
      footer={[
        <Button key="cancel" onClick={onClose} disabled={busy}>Cancel</Button>,
        <Button key="preview" loading={preview.isPending}
          disabled={busy || (mode === "manual" && !arenas.length) || (mode === "range" && first > last)}
          onClick={requestPreview}>Preview</Button>,
        <Button key="save" type="primary" loading={save.isPending} disabled={!review || busy}
          onClick={() => review && save.mutate({ eventId, request: review.request, fingerprint: review.plan.fingerprint })}>
          Confirm and save
        </Button>,
      ]}>
      <Space direction="vertical" size="middle" style={{ width: "100%" }}>
        <fieldset disabled={busy}>
          <legend>Arena assignment</legend>
          <Radio.Group value={mode} disabled={busy}
            onChange={({ target }) => { setMode(target.value); clearPreview(); }}
            options={[{ value: "manual", label: "Manual" }, { value: "range", label: "Arena range" }, { value: "random", label: "Randomized" }]} />
        </fieldset>
        {mode === "manual" && <Select mode="multiple" aria-label="Allowed arenas" placeholder="Select allowed arenas"
          maxTagCount="responsive" style={{ width: "100%" }} value={arenas} options={arenaOptions} disabled={busy}
          onChange={(values: number[]) => {
            setArenas([...values].sort((a, b) => a - b));
            setOverrides(Object.fromEntries(Object.entries(overrides).filter(([, arena]) => values.includes(arena))));
            clearPreview();
          }} />}
        {mode === "range" && <Space wrap>
          <label>From <Select value={first} options={arenaOptions} disabled={busy}
            onChange={(value) => { setFirst(value); clearPreview(); }} /></label>
          <label>Through <Select value={last} options={arenaOptions} disabled={busy}
            onChange={(value) => { setLast(value); clearPreview(); }} /></label>
          {first > last && <span>Select an ending arena at or above the starting arena.</span>}
        </Space>}
        <fieldset disabled={busy}>
          <legend>Schedule numbering</legend>
          <Radio.Group value={numbering} disabled={busy}
            onChange={({ target }) => { setNumbering(target.value); clearPreview(); }}
            options={[{ value: "continue", label: "Continue event numbering" }, { value: "restart", label: "Restart at 1" }]} />
        </fieldset>
        <Table rowKey="id" size="small" dataSource={groups} pagination={false} scroll={{ x: "max-content", y: 280 }}
          columns={[
            { title: "Category", dataIndex: "category" },
            { title: "Pool", dataIndex: "pool" },
            { title: "Teams", dataIndex: "team_count" },
            { title: "Arena", render: (_, group, index) => mode === "manual"
              ? <Radio.Group aria-label={`Arena for ${group.category}, pool ${group.pool}`}
                disabled={busy} value={arenaFor(group.id, index)} options={allowed}
                onChange={({ target }) => { setOverrides({ ...overrides, [group.id]: target.value }); clearPreview(); }} />
              : <Radio checked disabled>Assigned automatically</Radio> },
          ]} />
        {(preview.error || save.error) && <Alert type="error" title={(preview.error ?? save.error)?.message} />}
        {review && <>
          {review.plan.warnings.length > 0 && <Alert type="warning" title="Rest gaps need review"
            description={<ul style={{ maxHeight: 150, overflow: "auto" }}>{review.plan.warnings.map((warning, index) =>
              <li key={index}>{warning}</li>)}</ul>} />}
          <Table rowKey="id" size="small" dataSource={review.plan.matches} pagination={{ pageSize: 10, showSizeChanger: false }}
            scroll={{ x: "max-content" }}
            columns={[
              { title: "Schedule #", dataIndex: "schedule_number" },
              { title: "Arena", dataIndex: "arena" },
              { title: "Category", render: (_, match) => groupsById.get(match.group_id)?.category },
              { title: "Pool", render: (_, match) => groupsById.get(match.group_id)?.pool },
              { title: "Bracket match #", dataIndex: "bracket_number" },
              { title: "Qualification", dataIndex: "qualification" },
            ]} />
        </>}
      </Space>
    </Modal>
  );
}
