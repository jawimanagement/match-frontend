import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Descriptions, Empty, Form, Modal, Select, Space, Table, Tag, Typography, message } from "antd";
import { catalogScopeId, type AuthorityEvent, type AuthorityView, type PeerView } from "@/application/v2/peer-configuration";
import { useV2Api, useV2Write } from "./queries";
import ArenaExecutionDialog from "./ArenaExecutionDialog";

interface Target { scopeId: string; label: string }

/** Show who provisions new records and assign first planning owners; changing an owner needs a fenced transfer. */
export default function PeerAuthorityRegistry({ available, localId, localName, peers }: { available: boolean; localId: string; localName: string; peers: PeerView[] }) {
  const api = useV2Api();
  const query = useQuery({ queryKey: ["log_service", "peers", "authorities"], queryFn: ({ signal }) => api.logService.peers.authorities(signal), retry: false, enabled: available });
  const assign = useV2Write(api.logService.peers.assignAuthority);
  const peerMode = useQuery({ queryKey: ["log_service", "peers", "mode"], queryFn: ({ signal }) => api.logService.peers.peerMode(signal), retry: false, enabled: available });
  const adopt = useV2Write(api.logService.peers.adopt);
  const enable = useV2Write(api.logService.peers.enablePeerMode);
  const mode = peerMode.data;
  const [target, setTarget] = useState<Target>();
  const [owner, setOwner] = useState<string>();
  const [arenas, setArenas] = useState<AuthorityEvent>();
  const [modal, modalHolder] = Modal.useModal();
  const [messages, messageHolder] = message.useMessage();
  const names = new Map([[localId, `${localName || "This node"} (this node)`], ...peers.map(peer => [peer.id, peer.name] as [string, string])]);
  const owners = [{ value: localId, label: names.get(localId)! }, ...peers.filter(peer => !peer.revoked).map(peer => ({ value: peer.id, label: peer.name }))];
  const data = query.data;
  const catalog = data?.entries.find(entry => entry.scope_id === catalogScopeId && entry.ownership_scope === "planning");
  const others = data?.entries.filter(entry => entry !== catalog) || [];

  /** Render a node identity with its configured name when known, without hiding the stable ID. */
  function node(id: string | null) {
    if (!id) return <Tag>Not assigned</Tag>;
    return <Space orientation="vertical" size={0}><span>{names.get(id) || "Unknown node"}</span><Typography.Text type="secondary" style={{ fontSize: 11 }}>{id}</Typography.Text></Space>;
  }

  /** Confirm the irreversible first assignment, then submit it through the protected v2 write. */
  function submit() {
    if (!target || !owner) return;
    modal.confirm({ title: `Assign ${names.get(owner) || owner} as planning owner?`,
      content: "This becomes the first planning owner at authority epoch 1. Changing it later needs a fenced authority transfer. Assign the same owner on every installation so their registry fingerprints match.",
      okText: "Assign owner", onOk: async () => {
        try { await assign.mutateAsync({ scope_id: target.scopeId, owner_node_id: owner }); setTarget(undefined); void messages.success("Planning owner assigned"); }
        catch (error) { void messages.error(error instanceof Error ? error.message : "Unable to assign the owner"); }
      } });
  }

  /** Bind existing records of one owned scope after confirmation; large scopes may need a repeat. */
  function confirmAdopt(scopeId: string, label: string) {
    modal.confirm({ title: `Adopt existing records — ${label}?`,
      content: "Existing rows in this scope get version-0 ownership from the registry. Run the same adoption on every installation that starts from the same data. Scoring writes pause briefly during each batch.",
      okText: "Adopt records", onOk: async () => {
        try { const result = await adopt.mutateAsync(scopeId); void messages.success(`${result.bound} records adopted`); }
        catch (error) { void messages.error(error instanceof Error ? error.message : "Unable to adopt records"); }
      } });
  }

  /** Enable ownership guards; afterwards every business write is checked against its owner. */
  function confirmEnable() {
    modal.confirm({ title: "Enable peer mode on this installation?",
      content: "Every scoring write will be checked against its owner and captured for synchronization. Records owned by other nodes become read-only here. This cannot be turned off from this page.",
      okText: "Enable peer mode", onOk: async () => {
        try { await enable.mutateAsync(undefined); void messages.success("Peer mode enabled"); }
        catch (error) { void messages.error(error instanceof Error ? error.message : "Unable to enable peer mode"); }
      } });
  }

  /** Open the assignment dialog with this installation preselected as the most common owner. */
  function open(scopeId: string, label: string) { setOwner(localId); setTarget({ scopeId, label }); }

  return <Space orientation="vertical" size="middle" style={{ display: "flex" }}>
    {modalHolder}{messageHolder}
    {query.isError && <Alert showIcon type="error" title="Authority registry unavailable" description={query.error.message} />}
    {data && !data.installed && <Alert showIcon type="warning" title="Authority registry is not installed"
      description="The registry is added by scoring metadata version 5, which installs automatically when the incoming-application role starts." />}
    {data?.installed && <>
      <Alert showIcon type="info" title="These owners provision new records"
        description="New records get their owners from this registry on every installation. The shared catalog owner creates events, athletes, categories, age groups, weight classes and weights. Arena execution stays with the event's planning owner until a fenced transfer delegates it." />
      {mode && <Descriptions size="small" column={{ xs: 1, sm: 2 }} title="Peer mode" extra={!mode.enabled && <Button type="primary" disabled={!available || !catalog || mode.unbound_total > 0 || enable.isPending} onClick={confirmEnable}>Enable peer mode</Button>} items={[
        { key: "state", label: "Ownership guards", children: <Space wrap size={4}><Tag color={mode.enabled ? "green" : "default"}>{mode.enabled ? "Enabled" : "Not enabled"}</Tag>{mode.enabled && mode.enabled_at && <Typography.Text type="secondary">{new Date(mode.enabled_at).toLocaleString()}</Typography.Text>}</Space> },
        { key: "unbound", label: "Records without owners", children: mode.unbound_total === 0 ? "None" : <Space wrap>{mode.unbound.map(item => <Tag key={item.kind}>{item.kind}: {item.count}</Tag>)}</Space> },
      ]} />}
      {mode && !mode.enabled && mode.unbound_total > 0 && <Typography.Text type="secondary">Assign owners, then adopt the shared catalog first and each event after it. Enable peer mode once no records are left without owners.</Typography.Text>}
      <Descriptions size="small" column={1} items={[
        { key: "fingerprint", label: "Registry fingerprint", children: <Typography.Text copyable code style={{ wordBreak: "break-all" }}>{data.fingerprint}</Typography.Text> },
        { key: "catalog", label: "Shared catalog owner", children: <Space wrap>{node(catalog?.owner_node_id || null)}
          {!catalog && <Button size="small" disabled={!available} onClick={() => open(catalogScopeId, "Shared catalog")}>Assign owner</Button>}
          {catalog && mode && mode.unbound_total > 0 && <Button size="small" disabled={!available || adopt.isPending} onClick={() => confirmAdopt(catalogScopeId, "Shared catalog")}>Adopt records</Button>}</Space> },
      ]} />
      <Typography.Text type="secondary">Peer identity verification compares this fingerprint with each recipient's. Only operator-assigned owners are included.</Typography.Text>
      <Table<AuthorityEvent> rowKey="id" size="small" dataSource={data.events} scroll={{ x: 640 }} pagination={{ pageSize: 10 }} locale={{ emptyText: <Empty description="No events on this installation" /> }}
        columns={[
          { title: "Event", dataIndex: "name", render: (value: string, row) => <Space orientation="vertical" size={0}><span>{value}</span><Typography.Text type="secondary" style={{ fontSize: 11 }}>{row.id}</Typography.Text></Space> },
          { title: "Planning owner", dataIndex: "planning_owner_node_id", render: (value: string | null) => node(value) },
          { title: "Actions", key: "actions", width: 150, render: (_, row) => row.planning_owner_node_id
            ? (mode && mode.unbound_total > 0 ? <Button size="small" disabled={!available || adopt.isPending} onClick={() => confirmAdopt(row.id, row.name)}>Adopt records</Button>
              : mode?.enabled ? <Button size="small" disabled={!available} onClick={() => setArenas(row)}>Arenas</Button> : null)
            : <Button size="small" disabled={!available} onClick={() => open(row.id, row.name)}>Assign owner</Button> },
        ]} />
      {others.length > 0 && <Table<AuthorityView> rowKey={row => `${row.scope_id}:${row.ownership_scope}:${row.arena}`} size="small" dataSource={others} scroll={{ x: 760 }} pagination={{ pageSize: 10 }}
        title={() => "All registry entries"} columns={[
          { title: "Scope", dataIndex: "scope_id", render: (value: string) => <Typography.Text style={{ fontSize: 12 }}>{data.events.find(event => event.id === value)?.name || value}</Typography.Text> },
          { title: "Authority", key: "authority", render: (_, row) => row.ownership_scope === "planning" ? "Planning" : `Execution · arena ${row.arena}` },
          { title: "Owner", dataIndex: "owner_node_id", render: (value: string) => node(value) },
          { title: "Epoch", dataIndex: "authority_epoch" },
          { title: "Source", dataIndex: "origin", render: (value: string) => <Tag color={value === "configured" ? "blue" : "default"}>{value === "configured" ? "Assigned" : "From event creation"}</Tag> },
        ]} />}
      {data.truncated && <Typography.Text type="secondary">Only the first entries and events are shown.</Typography.Text>}
    </>}
    <ArenaExecutionDialog event={arenas} entries={data?.entries || []} localId={localId} owners={owners} name={id => names.get(id) || id} onClose={() => setArenas(undefined)} />
    <Modal title={`Assign planning owner — ${target?.label || ""}`} open={!!target} onCancel={() => setTarget(undefined)} onOk={submit} okText="Continue" okButtonProps={{ disabled: !owner, loading: assign.isPending }} destroyOnHidden>
      <Form layout="vertical">
        <Form.Item label="Owner node" htmlFor="authority-owner" extra="Choose this installation or a configured peer. Revoked peers are not listed.">
          <Select id="authority-owner" value={owner} onChange={setOwner} options={owners} />
        </Form.Item>
      </Form>
    </Modal>
  </Space>;
}
