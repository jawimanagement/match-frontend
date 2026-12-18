import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Space, Table, Tag, Typography } from "antd";
import { useV2Api } from "./queries";

interface Row { key: number; label: string; outcome: string; started_at: string; finished_at: string | null; error_code: string | null }

/** Lazily page one delivery's or cloud pull's attempts while its row is expanded (newest first, 25 per page). */
export default function PeerAttemptHistory({ kind, id, available }: { kind: "forwarding" | "pull"; id: string; available: boolean }) {
  const api = useV2Api();
  const [cursors, setCursors] = useState<(number | undefined)[]>([undefined]);
  const before = cursors[cursors.length - 1];
  const query = useQuery({ queryKey: ["log_service", "peers", `${kind}_history`, id, before ?? null], retry: false, enabled: available, refetchInterval: 10000, refetchIntervalInBackground: false,
    queryFn: async ({ signal }) => {
      if (kind === "forwarding") {
        const page = await api.logService.peers.forwardingHistory(id, before, signal);
        return { next: page.next_before, rows: page.items.map((item): Row => ({ key: item.ordinal, label: `Cycle ${item.retry_cycle} · attempt ${item.attempt_number}${item.status_check ? " (status check)" : ""}`, outcome: item.outcome, started_at: item.started_at, finished_at: item.finished_at, error_code: item.error_code })) };
      }
      const page = await api.logService.peers.pullHistory(id, before, signal);
      return { next: page.next_before, rows: page.items.map((item): Row => ({ key: item.claim_number, label: `Claim ${item.claim_number} · ${item.kind}`, outcome: item.outcome, started_at: item.started_at, finished_at: item.finished_at, error_code: item.error_code })) };
    } });
  return <Space orientation="vertical" size="small" style={{ display: "flex" }}>
    <Typography.Text type="secondary">{kind === "forwarding" ? "Delivery attempts — newest first. Connection waits do not spend attempts." : "Cloud read and acknowledgment claims — newest first."}</Typography.Text>
    {query.isError && <Alert showIcon type="error" title="History unavailable" description={query.error.message} action={<Button onClick={() => void query.refetch()}>Retry read</Button>} />}
    <Table<Row> rowKey="key" size="small" loading={query.isFetching} dataSource={query.data?.rows || []} pagination={false} scroll={{ x: 700 }} locale={{ emptyText: "No attempts yet" }} columns={[
      { title: "Attempt", dataIndex: "label" },
      { title: "Outcome", dataIndex: "outcome", render: (value: string) => <Tag color={value === "accepted" || value === "succeeded" ? "green" : value === "running" ? "blue" : value === "waiting" ? "default" : "orange"}>{value}</Tag> },
      { title: "Started", dataIndex: "started_at", render: (value: string) => new Date(value).toLocaleString() },
      { title: "Finished", dataIndex: "finished_at", render: (value: string | null) => value ? new Date(value).toLocaleString() : "In progress" },
      { title: "Diagnostic", dataIndex: "error_code" },
    ]} />
    <Space><Button disabled={cursors.length === 1 || query.isFetching} onClick={() => setCursors(previous => previous.slice(0, -1))}>Newer attempts</Button>
      <Button disabled={!query.data?.next || query.isFetching} onClick={() => { const next = query.data?.next; if (next) setCursors(previous => [...previous, next]); }}>Older attempts</Button></Space>
  </Space>;
}
