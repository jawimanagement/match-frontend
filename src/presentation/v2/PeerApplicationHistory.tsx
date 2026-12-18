import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Space, Table, Typography } from "antd";
import type { ApplicationRef } from "@/application/v2/peer-recovery";
import { useV2Api } from "./queries";

/** Fetch bounded attempt pages only while the parent row is expanded; old retry cycles remain inspectable. */
export default function PeerApplicationHistory({ record, available }: { record: ApplicationRef; available: boolean }) {
  const api = useV2Api();
  const [cursors, setCursors] = useState<(number | undefined)[]>([undefined]);
  const before = cursors[cursors.length - 1];
  const query = useQuery({ queryKey: ["log_service", "peers", "application_history", record.origin_node_id, record.group_id, before ?? null],
    queryFn: ({ signal }) => api.logService.peers.applicationHistory(record, before, signal), enabled: available, retry: false, refetchInterval: 10000, refetchIntervalInBackground: false });
  return <Space orientation="vertical" size="small" style={{ display: "flex" }}>
    <Typography.Text type="secondary">Processing history — newest first. Claim numbers continue across retries; dependency waits do not spend the failure budget.</Typography.Text>
    {query.isError && <Alert showIcon type="error" title="History unavailable" description={query.error.message} action={<Button onClick={() => void query.refetch()}>Retry read</Button>} />}
    <Table rowKey="claim_number" size="small" loading={query.isFetching} dataSource={query.data?.items || []} pagination={false} scroll={{ x: 700 }} locale={{ emptyText: "No processing attempts yet" }} columns={[
      { title: "Claim", dataIndex: "claim_number" }, { title: "Outcome", dataIndex: "outcome" },
      { title: "Started", dataIndex: "started_at", render: (value: string) => new Date(value).toLocaleString() },
      { title: "Finished", dataIndex: "finished_at", render: (value: string | null) => value ? new Date(value).toLocaleString() : "In progress" },
      { title: "Diagnostic", dataIndex: "error_code" },
    ]} />
    <Space><Button disabled={cursors.length === 1 || query.isFetching} onClick={() => setCursors(previous => previous.slice(0, -1))}>Newer attempts</Button>
      <Button disabled={!query.data?.next_before || query.isFetching} onClick={() => { const next = query.data?.next_before; if (next) setCursors(previous => [...previous, next]); }}>Older attempts</Button></Space>
  </Space>;
}
