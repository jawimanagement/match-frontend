import { useState, type Key } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Dropdown, Modal, Space, Table, Tag, Typography, message } from "antd";
import { MoreOutlined, ReloadOutlined } from "@ant-design/icons";
import type { ApplicationRef, IncomingApplication } from "@/application/v2/peer-recovery";
import { useV2Api, useV2Write } from "./queries";
import PeerApplicationHistory from "./PeerApplicationHistory";

/** Inspect unresolved incoming work with lazy history and confirmed retries that preserve original identity. */
export default function PeerIncomingApplications({ available, applyEnabled }: { available: boolean; applyEnabled: boolean }) {
  const api = useV2Api();
  const [cursors, setCursors] = useState<(ApplicationRef | undefined)[]>([undefined]);
  const [expanded, setExpanded] = useState<readonly Key[]>([]);
  const after = cursors[cursors.length - 1];
  const query = useQuery({ queryKey: ["log_service", "peers", "applications", after ?? null], queryFn: ({ signal }) => api.logService.peers.applications(after, signal),
    enabled: available, retry: false, refetchInterval: 10000, refetchIntervalInBackground: false });
  const retry = useV2Write(api.logService.peers.retryApplication);
  const [modal, modalHolder] = Modal.useModal();
  const [messages, messageHolder] = message.useMessage();
  /** Require cause repair and explicit confirmation before starting a fresh processing budget. */
  function confirmRetry(record: IncomingApplication) {
    modal.confirm({ title: "Retry this incoming update?", content: "Repair the reported cause first. The service will repeat receipt, ownership, schema and predecessor checks for the same original update. Existing history is retained; retry cannot force a conflict through.", okText: "Retry update", onOk: async () => {
      try { await retry.mutateAsync({ origin_node_id: record.origin_node_id, group_id: record.group_id }); void messages.success("Incoming update retry scheduled"); }
      catch (error) { void messages.error(error instanceof Error ? error.message : "Unable to retry this incoming update"); throw error; }
    } });
  }
  /** Reset expanded row requests whenever the operator changes the stable cursor page. */
  function changePage(next: (ApplicationRef | undefined)[]) { setExpanded([]); setCursors(next); }
  return <Space orientation="vertical" size="middle" style={{ display: "flex" }}>
    {modalHolder}{messageHolder}
    <Space wrap style={{ justifyContent: "space-between", width: "100%" }}><Typography.Title level={5} style={{ margin: 0 }}>Incoming updates</Typography.Title>
      <Button icon={<ReloadOutlined />} disabled={!available} loading={query.isFetching} onClick={() => void query.refetch()}>Refresh incoming updates</Button></Space>
    <Typography.Text type="secondary">Unresolved updates, oldest acceptance first, 50 per page. Expand a row for processing history. Applied updates leave this queue.</Typography.Text>
    {!applyEnabled && <Alert showIcon type="info" title="Incoming application is disabled in this running service" description="Queue inspection remains available. Enable the application role through the deployment configuration before retrying." />}
    {query.isError && <Alert showIcon type="error" title="Incoming queue unavailable" description={query.error.message} />}
    <Table<IncomingApplication> rowKey={applicationKey} size="small" loading={query.isFetching} dataSource={query.data?.items || []} pagination={false} scroll={{ x: 1100 }}
      expandable={{ expandedRowKeys: expanded, onExpandedRowsChange: keys => setExpanded(keys.slice(-1)), expandedRowRender: row => expanded.includes(applicationKey(row)) ? <PeerApplicationHistory record={row} available={available} /> : null }}
      columns={[
        { title: "Origin / group", key: "identity", width: 230, render: (_, row) => <Space orientation="vertical" size={0}><Typography.Text ellipsis copyable>{row.origin_node_id}</Typography.Text><Typography.Text type="secondary" ellipsis copyable>{row.group_id}</Typography.Text></Space> },
        { title: "Event", dataIndex: "event_id", ellipsis: true, width: 200 }, { title: "Sequence", dataIndex: "sequence" },
        { title: "Application", dataIndex: "state", render: (value: string) => <Tag color={["conflict", "needs_attention"].includes(value) ? "red" : value === "waiting_predecessor" ? "orange" : "default"}>{value}</Tag> },
        { title: "Attempt budget", key: "attempts", render: (_, row) => `${row.attempts}/${row.max_attempts}` },
        { title: "Total claims", dataIndex: "claim_count" }, { title: "Diagnostic", dataIndex: "error_code" },
        { title: "Actions", key: "actions", fixed: "right", width: 76, render: (_, row) => <Dropdown trigger={["click"]} menu={{ items: [{ key: "retry", label: "Retry incoming update", disabled: !available || !applyEnabled || query.isError || !["conflict", "needs_attention"].includes(row.state) || retry.isPending, onClick: () => confirmRetry(row) }] }}><Button icon={<MoreOutlined />} aria-label={`Actions for incoming update ${row.group_id}`} /></Dropdown> },
      ]} />
    <Space wrap><Button disabled={cursors.length === 1 || query.isFetching} onClick={() => changePage(cursors.slice(0, -1))}>Previous updates</Button>
      <Typography.Text>Page {cursors.length}</Typography.Text>
      <Button disabled={!query.data?.next || query.isFetching} onClick={() => { const next = query.data?.next; if (next) changePage([...cursors, next]); }}>Next updates</Button>
      {cursors.length > 1 && <Button onClick={() => changePage([undefined])}>Oldest unresolved</Button>}</Space>
  </Space>;
}

/** Use both origin and group because forwarded nodes preserve the original group namespace. */
function applicationKey(record: ApplicationRef) { return `${record.origin_node_id}:${record.group_id}`; }
