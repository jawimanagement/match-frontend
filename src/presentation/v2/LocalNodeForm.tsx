import { Alert, Button, Form, Input, Select } from "antd";
import { useState } from "react";
import type { LocalNodeSettings, LocalNodeView } from "@/application/v2/peer-configuration";
import { useV2Api, useV2Write } from "./queries";

/** Configure labels and responsibilities while retaining the orchestrator's stable source identity. */
export default function LocalNodeForm({ node, configuredId, onSaved }: { node: LocalNodeView | null; configuredId: string; onSaved(): void }) {
  const api = useV2Api();
  const save = useV2Write(api.logService.peers.saveLocal);
  const [error, setError] = useState<string>();
  /** Save an optimistic revision; capability changes cannot rewrite an installation already in use. */
  async function submit(values: LocalNodeSettings) {
    setError(undefined);
    try { await save.mutateAsync({ ...values, base_revision_id: node?.revision_id || "" }); onSaved(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Unable to save node"); }
  }
  return <Form layout="vertical" onFinish={submit} initialValues={{ name: node?.name || "", capabilities: node?.capabilities || ["centralized"] }}>
    {error && <Alert type="error" showIcon title={error} className="mb-4" />}
    <Form.Item label="Installation node ID" htmlFor="peer-local-node-id"><Input id="peer-local-node-id" value={configuredId} readOnly /></Form.Item>
    <Form.Item name="name" label="Name" rules={[{ required: true, max: 100 }]}><Input /></Form.Item>
    <Form.Item name="capabilities" label="Responsibilities" rules={[{ required: true }]} extra="These labels do not change startup flags, restart the service or enable scoring ownership."><Select mode="multiple" options={[{ value: "arena", label: "Arena" }, { value: "centralized", label: "Centralized" }, { value: "cloud", label: "Cloud" }]} /></Form.Item>
    <Button type="primary" htmlType="submit" disabled={!configuredId} loading={save.isPending}>Save node</Button>
  </Form>;
}
