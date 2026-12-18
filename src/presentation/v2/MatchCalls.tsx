import { listMatchScheduleSchema } from "@musthida/scoring-entities";
import { Alert, Button, Popconfirm, Space } from "antd";
import type { Row } from "@/application/v2/contracts";
import { useV2Api, useV2Write } from "./queries";

/** Confirm one call for all occupied corners and advance the match's call count. */
export default function MatchCalls({ row, disabled }: { row: Row; disabled: boolean }) {
  const api = useV2Api();
  const create = useV2Write(api.resources.match_schedule_calls.create);
  if (!row.blue_corner && !row.red_corner) return null;

  const history = listMatchScheduleSchema.shape.calls.safeParse(row.calls);
  const last = history.success ? Math.max(0, ...history.data.map(call => call.count)) : 0;
  return <Space orientation="vertical" size="small">
    <Space>
      {[1, 2, 3].map(number => {
        const available = !disabled && history.success && !create.isPending && number === last + 1;
        return <Popconfirm key={number} disabled={!available}
          title={`Record call ${number} for this match?`}
          description="This records the call for all assigned corners." okText="Record call"
          onConfirm={() => create.mutate({ match_schedule_id: row.id, call_count: number })}>
          <Button size="small" disabled={!available} aria-label={`Match call ${number}`}>
            {number <= last ? `✓ ${number}` : number}
          </Button>
        </Popconfirm>;
      })}
    </Space>
    {create.error && <Alert type="error" title={create.error.message} />}
  </Space>;
}
