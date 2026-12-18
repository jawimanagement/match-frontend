import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Card, Descriptions, Dropdown, Empty, Input, Modal, Space, Table, Tabs, Tag, Tooltip, Typography, message } from "antd";
import { ApiOutlined, MoreOutlined, PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import type { LogServiceStatus } from "@/application/v2/log-service";
import type { PeerCredential, PeerView } from "@/application/v2/peer-configuration";
import { invalidateV2 } from "./query-cache";
import { useV2Api, useV2Write } from "./queries";
import PeerConnectionForm from "./PeerConnectionForm";
import LocalNodeForm from "./LocalNodeForm";
import PeerSynchronizationProgress from "./PeerSynchronizationProgress";
import PeerAuthorityRegistry from "./PeerAuthorityRegistry";
import PeerActivationDialog from "./PeerActivationDialog";

/** Short operator labels for stored identity checks; the full code stays in the tooltip. */
const testLabels: Record<string, string> = { IDENTITY_VERIFIED: "Verified", AUTHORITY_REGISTRY_MISMATCH: "Registry differs" };

/** Read actual service configuration and expose confirmed setup controls without bypassing ownership activation. */
export default function PeerSynchronization({ available, status }: { available: boolean; status: LogServiceStatus }) {
  const api = useV2Api();
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["log_service", "peers"], queryFn: ({ signal }) => api.logService.peers.read(signal), retry: false,
    enabled: available, refetchInterval: 10000, refetchIntervalInBackground: false });
  const [editing, setEditing] = useState<PeerView | null>();
  const [editingLocal, setEditingLocal] = useState(false);
  const [credential, setCredential] = useState<PeerCredential>();
  const [issuing, setIssuing] = useState(false);
  const [activating, setActivating] = useState<PeerView>();
  const [modal, modalHolder] = Modal.useModal();
  const [messages, messageHolder] = message.useMessage();
  const test = useV2Write(api.logService.peers.testPeer);
  const pause = useV2Write(api.logService.peers.pausePeer);
  const data = query.data;
  const connected = available && query.isSuccess && !query.isError;

  /** Verify only a saved immutable connection revision and display the service's bounded result. */
  async function verify(peer: PeerView) {
    try { const result = await test.mutateAsync({ id: peer.id, revision_id: peer.revision_id });
      if (result.passed) void messages.success(result.message); else modal.warning({ title: result.code === "AUTHORITY_REGISTRY_MISMATCH" ? "Authority registries differ" : "Identity check failed", content: result.message });
    } catch (error) { void messages.error(error instanceof Error ? error.message : "Unable to verify peer"); }
  }

  /** Keep newly issued material in modal state only, outside TanStack's mutation/query caches. */
  async function issue(peer: PeerView) {
    setIssuing(true);
    try {
      const action = api.logService.peers.issueCredential;
      const result = await action.execute(peer.id);
      setCredential(result);
      await invalidateV2(client, action.invalidates);
    } finally { setIssuing(false); }
  }

  /** Require explicit confirmation before revoking earlier incoming credentials or pausing a peer. */
  function confirm(action: "credential" | "pause", peer: PeerView) {
    modal.confirm({ title: action === "credential" ? "Issue a replacement incoming credential?" : "Pause this peer connection?",
      content: action === "credential" ? "Previous incoming credentials for this peer will be revoked. The new credential is shown once; transfer it securely to the other node." : "New traffic stops. Accepted groups, history and pending delivery obligations remain stored.",
      okText: "Confirm", onOk: async () => {
        try { if (action === "credential") await issue(peer); else await pause.mutateAsync(peer.id); }
        catch (error) { void messages.error(error instanceof Error ? error.message : "Unable to update this peer"); }
      } });
  }

  return <Card title={<Space><ApiOutlined />Peer synchronization</Space>} extra={<Button icon={<ReloadOutlined />} loading={query.isFetching} disabled={!available} onClick={() => void query.refetch()}>Refresh</Button>}>
    {modalHolder}{messageHolder}
    {query.isError && <Alert showIcon type="error" title="Peer configuration unavailable" description={query.error.message} className="mb-4" />}
    {data && <Space orientation="vertical" size="middle" style={{ display: "flex" }}>
      {data.activation_ready && !data.runtime.forward && !data.runtime.apply && <Alert showIcon type="warning" title="Synchronization roles are not running"
        description="Activated peers exchange changes only while this service runs with its forwarding and application roles enabled in the deployment configuration." />}
      {!data.activation_ready && <Alert showIcon type="info" title="Finish these steps before activating peers"
        description={<ul>{data.activation_concerns.map(item => <li key={item}>{item}</li>)}</ul>} />}
      <Descriptions size="small" column={{ xs: 1, sm: 2 }} extra={<Button disabled={!connected || !data.configured_id} onClick={() => setEditingLocal(true)}>Configure this node</Button>}
        items={[
          { key: "node", label: "This node", children: data.local?.name || "Not configured" },
          { key: "identity", label: "Stable node ID", children: <Typography.Text copyable={!!data.configured_id}>{data.configured_id || "Source identity is not configured"}</Typography.Text> },
          { key: "roles", label: "Responsibilities", children: data.local ? <Space wrap>{data.local.capabilities.map(value => <Tag key={value}>{value}</Tag>)}</Space> : "None" },
          { key: "runtime", label: "Running roles", children: <Space wrap>{Object.entries(data.runtime).filter(([name]) => name !== "allow_http").map(([name, enabled]) => <Tag key={name} color={enabled ? "green" : "default"}>{name}: {enabled ? "on" : "off"}</Tag>)}</Space> },
        ]} />
      <Tabs destroyOnHidden items={[
        { key: "connections", label: "Peer connections", children: <>
          <Space wrap className="mb-3" style={{ justifyContent: "space-between", width: "100%" }}>
            <Typography.Text type="secondary">Create both drafts, exchange incoming credentials, then verify each recipient.</Typography.Text>
            <Button icon={<PlusOutlined />} disabled={!connected || !data.local} onClick={() => setEditing(null)}>Add peer</Button>
          </Space>
          <Table<PeerView> rowKey="id" size="small" dataSource={data.peers} scroll={{ x: 950 }} pagination={{ pageSize: 10 }} locale={{ emptyText: <Empty description="No peer connections configured" /> }}
            columns={[
              { title: "Node", dataIndex: "name", render: (value: string, row) => <Space orientation="vertical" size={0}><span>{value}</span><Typography.Text type="secondary" style={{ fontSize: 11 }}>{row.id}</Typography.Text></Space> },
              { title: "Endpoint", dataIndex: "endpoint", ellipsis: true },
              { title: "Capabilities", dataIndex: "capabilities", render: (value: string[]) => value.join(", ") },
              { title: "Events", dataIndex: "event_ids", render: (value: string[]) => value.length },
              { title: "State", key: "state", render: (_, row) => <Tag color={row.enabled ? "green" : "default"}>{row.revoked ? "Revoked" : row.enabled ? "Enabled" : "Draft / paused"}</Tag> },
              { title: "Identity verification", dataIndex: "test_code", render: (value: string | null, row) => <Tooltip title={row.tested_at ? `${value}: ${new Date(row.tested_at).toLocaleString()}` : "Not yet tested"}><Tag color={value === "IDENTITY_VERIFIED" ? "green" : value ? "orange" : "default"}>{value ? testLabels[value] || "Check failed" : "Not tested"}</Tag></Tooltip> },
              { title: "Credentials", key: "credentials", render: (_, row) => <Space orientation="vertical" size={0}><span>Outbound: {row.has_outbound_token ? "Saved" : "Missing"}</span><span>Incoming: {row.has_inbound_token ? "Issued" : "Missing"}</span></Space> },
              { title: "Actions", key: "actions", fixed: "right", width: 76, render: (_, row) => <Dropdown trigger={["click"]} menu={{ items: [
                { key: "edit", label: "Edit draft", disabled: !connected || row.enabled || row.revoked, onClick: () => setEditing(row) },
                { key: "verify", label: "Verify recipient identity", disabled: !connected || !row.has_outbound_token || !row.revision_id || row.revoked || test.isPending, onClick: () => void verify(row) },
                { key: "credential", label: "Issue incoming credential", disabled: !connected || row.enabled || row.revoked || issuing, onClick: () => confirm("credential", row) },
                { key: "pause", label: "Pause connection", disabled: !connected || !row.enabled || pause.isPending, onClick: () => confirm("pause", row) },
                { key: "activate", label: "Activate", disabled: !connected || !data.activation_ready || row.enabled || row.revoked || !row.has_outbound_token || !row.has_inbound_token || row.test_code !== "IDENTITY_VERIFIED", onClick: () => setActivating(row) },
              ] }}><Button aria-label={`Actions for peer ${row.name}`} icon={<MoreOutlined />} /></Dropdown> },
            ]} />
        </> },
        { key: "ownership", label: "Ownership", children: <PeerAuthorityRegistry available={connected} localId={data.configured_id} localName={data.local?.name || ""} peers={data.peers} /> },
        { key: "progress", label: "Replication progress", children: <PeerSynchronizationProgress status={status} available={connected} applyEnabled={data.runtime.apply} /> },
      ]} />
    </Space>}
    <PeerActivationDialog peer={activating} localCapabilities={data?.local?.capabilities || []} onClose={() => setActivating(undefined)}
      onActivated={text => { setActivating(undefined); void messages.success(text); }} />
    <Modal title="Configure this node" open={editingLocal} onCancel={() => setEditingLocal(false)} footer={null} destroyOnHidden>
      {data && <LocalNodeForm node={data.local} configuredId={data.configured_id} onSaved={() => setEditingLocal(false)} />}
    </Modal>
    <Modal title={editing ? "Edit peer draft" : "Add peer draft"} open={editing !== undefined} onCancel={() => setEditing(undefined)} footer={null} width={720} destroyOnHidden mask={{ closable: false }} style={{ top: 24 }} styles={{ body: { maxHeight: "calc(100dvh - 140px)", overflowY: "auto" } }}>
      {editing !== undefined && <PeerConnectionForm key={editing?.revision_id || "new"} peer={editing || undefined} onSaved={() => setEditing(undefined)} />}
    </Modal>
    <Modal title="Incoming peer credential — shown once" open={!!credential} onCancel={() => setCredential(undefined)} footer={<Button type="primary" onClick={() => setCredential(undefined)}>I have saved it securely</Button>} destroyOnHidden mask={{ closable: false }}>
      <Alert showIcon type="warning" title="Transfer this only to the intended node" description="The service stores its hash. Closing this dialog clears the displayed token; it cannot be retrieved again." className="mb-4" />
      <Input.Password aria-label="Incoming peer credential" readOnly value={credential?.token || ""} autoComplete="off" />
      <Typography.Paragraph className="mt-3" copyable={credential ? { text: credential.token } : false}>Copy credential</Typography.Paragraph>
      <Typography.Text type="secondary">Expires: {credential ? new Date(credential.expires_at).toLocaleString() : ""}</Typography.Text>
    </Modal>
  </Card>;
}
