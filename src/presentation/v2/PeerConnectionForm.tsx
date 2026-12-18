import { Alert, Button, Form, Input, Select, Space, Switch } from "antd";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { catalogScopeId, type NodeCapability, type PeerSettings, type PeerView } from "@/application/v2/peer-configuration";
import { useV2Api } from "./queries";
import { invalidateV2 } from "./query-cache";

const capabilities: { value: NodeCapability; label: string }[] = [{ value: "arena", label: "Arena" }, { value: "centralized", label: "Centralized" }, { value: "cloud", label: "Cloud" }];
const ulid = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/;

/** Save inactive peer revisions while keeping saved credentials write-only and out of component defaults. */
export default function PeerConnectionForm({ peer, onSaved }: { peer?: PeerView; onSaved(): void }) {
  const api = useV2Api();
  const client = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<PeerSettings>();
  const [useSaved, setUseSaved] = useState(!!peer?.has_outbound_token);
  const [error, setError] = useState<string>();
  const events = useQuery({ queryKey: ["events", "peer-configuration-options"], queryFn: ({ signal }) => api.resources.events.all({ limit: 1000, offset: 0, search: { column: "", value: "" }, columns: [] }, signal), staleTime: 60000 });

  /** Persist the current form as a new draft; the service requires another test for that exact revision. */
  async function submit(values: PeerSettings) {
    setError(undefined);
    setSaving(true);
    try {
      // Credential-bearing variables must not be retained in TanStack's mutation cache.
      const action = api.logService.peers.savePeer;
      await action.execute({ ...values, token: useSaved ? "" : values.token || "", use_stored_token: useSaved, base_revision_id: peer?.revision_id || "" });
      form.setFieldValue("token", "");
      await invalidateV2(client, action.invalidates);
      onSaved();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Unable to save peer"); }
    finally { form.setFieldValue("token", ""); setSaving(false); }
  }

  return <Form form={form} layout="vertical" onFinish={submit} initialValues={{ id: peer?.id, name: peer?.name, capabilities: peer?.capabilities || ["centralized"], endpoint: peer?.endpoint,
    event_ids: peer?.event_ids || [catalogScopeId], origin_node_ids: peer?.origin_node_ids || [] }}>
    <Alert showIcon type="info" title="Save a draft, then verify the recipient" description="Use the node ID shown on the recipient's Log Service page. Both nodes exchange a separately issued credential. Saving does not enable event access or distributed writes." className="mb-4" />
    {error && <Alert type="error" showIcon title={error} className="mb-4" />}
    <Form.Item name="id" label="Recipient node ID" rules={[{ required: true }, { pattern: ulid, message: "Use the recipient's 26-character node ID" }]}><Input disabled={!!peer} autoComplete="off" /></Form.Item>
    <Form.Item name="name" label="Name" rules={[{ required: true, max: 100 }]}><Input /></Form.Item>
    <Form.Item name="capabilities" label="Recipient capabilities" rules={[{ required: true }]}><Select mode="multiple" options={capabilities} /></Form.Item>
    <Form.Item name="endpoint" label="Peer endpoint" rules={[{ required: true, type: "url" }]} extra="Use the peer listener's root address, for example https://scoring.example.com or an explicitly allowed LAN HTTP address."><Input autoComplete="off" placeholder="https://scoring.example.com" /></Form.Item>
    <Form.Item name="event_ids" label="Complete events" rules={[{ required: true, type: "array", min: 1 }]} extra={events.isError ? "The event list is unavailable. Valid event IDs can still be entered." : "Planning and all arenas are included for each selected event. Keep the shared catalog selected: event records refer to its athletes and weights."}>
      <Select mode="tags" loading={events.isFetching} options={[{ value: catalogScopeId, label: "Shared catalog (athletes, categories, weights)" }, ...(events.data?.map(row => ({ value: row.id, label: String(row.name || row.id) })) || [])]} tokenSeparators={[",", " "]} />
    </Form.Item>
    <Form.Item name="origin_node_ids" label="Permitted original node IDs" rules={[{ required: true, type: "array", min: 1 }]} extra="Include every arena or centralized writer this peer may relay. This selection does not grant access until activation."><Select mode="tags" tokenSeparators={[",", " "]} /></Form.Item>
    {peer?.has_outbound_token && <Space className="mb-4"><Switch checked={useSaved} onChange={setUseSaved} /><span>Keep saved recipient credential</span></Space>}
    {!useSaved && <Form.Item name="token" label="Credential issued by recipient" extra="Optional while setting up both nodes. Stored encrypted on the service; never returned in configuration reads."><Input.Password autoComplete="new-password" /></Form.Item>}
    <Button type="primary" htmlType="submit" loading={saving}>Save draft</Button>
  </Form>;
}
