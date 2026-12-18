import { useState } from "react";
import { Button, Dropdown, Modal, Space, Table, Tag, Typography, message } from "antd";
import { MoreOutlined } from "@ant-design/icons";
import type { LogServiceStatus } from "@/application/v2/log-service";
import { useV2Api, useV2Write } from "./queries";
import PeerIncomingApplications from "./PeerIncomingApplications";
import PeerAttemptHistory from "./PeerAttemptHistory";

/** Show accepted/application/catch-up checkpoints separately without exposing captured event payloads. */
export default function PeerSynchronizationProgress({ status, available, applyEnabled }: { status: LogServiceStatus; available: boolean; applyEnabled: boolean }) {
  const api = useV2Api();
  const retry = useV2Write(api.logService.peers.retryForward);
  // One expanded history at a time bounds per-operator polling, like the incoming queue.
  const [expanded, setExpanded] = useState<string>();
  const [modal, modalHolder] = Modal.useModal();
  const [messages, messageHolder] = message.useMessage();
  /** Confirm a new attempt cycle on the same frozen route; the backend rechecks current authorization. */
  function confirmRetry(id: string) { modal.confirm({ title: "Retry this delivery?", content: "The original group and destination are retained. Fix the connection or permission issue first; this does not resolve ownership conflicts or skip predecessors.", okText: "Retry", onOk: async () => {
    try { await retry.mutateAsync(id); void messages.success("Delivery retry scheduled"); }
    catch (error) { void messages.error(error instanceof Error ? error.message : "Unable to retry this delivery"); }
  } }); }
  return <Space orientation="vertical" size="large" style={{ display: "flex" }}>
    {modalHolder}{messageHolder}
    <PeerIncomingApplications available={available} applyEnabled={applyEnabled} />
    <div><Typography.Title level={5}>LAN forwarding</Typography.Title>
      <Table rowKey="id" size="small" scroll={{ x: 900 }} pagination={{ pageSize: 10 }} dataSource={status.peer_forwarding || []}
        expandable={{ expandedRowKeys: expanded ? [expanded] : [], onExpand: (open, row) => setExpanded(open ? row.id : undefined), expandedRowRender: row => <PeerAttemptHistory kind="forwarding" id={row.id} available={available} /> }} columns={[
        { title: "Peer", dataIndex: "peer_node_id", ellipsis: true }, { title: "Event", dataIndex: "event_id", ellipsis: true },
        { title: "Sequence", dataIndex: "sequence" }, { title: "Delivery", dataIndex: "state", render: (value: string) => <Tag>{value}</Tag> },
        { title: "Remote application", dataIndex: "remote_state" }, { title: "Attempts", key: "attempts", render: (_, row) => `${row.attempts}/${row.max_attempts}` },
        { title: "Connection waits", dataIndex: "connection_waits" }, { title: "Diagnostic", dataIndex: "error_code" },
        { title: "Actions", key: "actions", fixed: "right", width: 76, render: (_, row) => <Dropdown trigger={["click"]} menu={{ items: [{ key: "retry", label: "Retry delivery", disabled: !available || row.state !== "needs_attention" || retry.isPending, onClick: () => confirmRetry(row.id) }] }}><Button icon={<MoreOutlined />} aria-label={`Actions for delivery ${row.id}`} /></Dropdown> },
      ]} />
    </div>
    <div><Typography.Title level={5}>Cloud retrieval</Typography.Title>
      <Table rowKey="id" size="small" scroll={{ x: 900 }} pagination={{ pageSize: 10 }} dataSource={status.cloud_pulls || []}
        expandable={{ expandedRowKeys: expanded ? [expanded] : [], onExpand: (open, row) => setExpanded(open ? row.id : undefined), expandedRowRender: row => <PeerAttemptHistory kind="pull" id={row.id} available={available} /> }} columns={[
        { title: "Cloud", dataIndex: "peer_node_id", ellipsis: true }, { title: "Generation", dataIndex: "generation" },
        { title: "Received", dataIndex: "received_position" }, { title: "Applied", dataIndex: "applied_position" },
        { title: "Cloud acknowledged", key: "acknowledged", render: (_, row) => `${row.acknowledged_received}/${row.acknowledged_applied}` },
        { title: "Recovery", key: "recovery", render: (_, row) => <Tag color={row.needs_attention ? "red" : row.snapshot_required ? "orange" : "default"}>{row.needs_attention ? "Needs review" : row.snapshot_required ? "Snapshot required" : row.in_progress ? "Working" : "Ready / waiting"}</Tag> },
        { title: "Diagnostic", dataIndex: "error_code" },
      ]} />
    </div>
    <div><Typography.Title level={5}>Cloud subscribers</Typography.Title>
      <Table rowKey={row => `${row.id}:${row.generation}`} size="small" scroll={{ x: 800 }} pagination={{ pageSize: 10 }} dataSource={status.cloud_subscriptions || []} columns={[
        { title: "Subscriber", dataIndex: "peer_node_id", ellipsis: true }, { title: "Generation", dataIndex: "generation" },
        { title: "Published", dataIndex: "published_position" }, { title: "Received", dataIndex: "received_position" }, { title: "Applied", dataIndex: "applied_position" },
        { title: "Retained from", dataIndex: "retained_from" }, { title: "Baseline", dataIndex: "snapshot_required", render: (value: boolean) => value ? "Required" : "Ready" },
      ]} />
    </div>
    <div><Typography.Title level={5}>Snapshot recovery</Typography.Title>
      <Table rowKey="id" size="small" scroll={{ x: 800 }} pagination={{ pageSize: 10 }} dataSource={status.snapshots || []} columns={[
        { title: "Direction", dataIndex: "direction" }, { title: "Peer", dataIndex: "peer_node_id", ellipsis: true }, { title: "State", dataIndex: "state" },
        { title: "Pages", key: "pages", render: (_, row) => `${row.pages}/${row.total_pages || "?"}` },
        { title: "Size", dataIndex: "bytes", render: (value: number) => `${(value / 1024).toFixed(1)} KiB` },
        { title: "Attempts", key: "attempts", render: (_, row) => `${row.attempts}/${row.max_attempts}` }, { title: "Diagnostic", dataIndex: "error_code" },
      ]} />
    </div>
  </Space>;
}
