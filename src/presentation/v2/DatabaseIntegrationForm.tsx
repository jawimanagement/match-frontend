import { useEffect, useState } from "react";
import { Alert, Button, Checkbox, Col, Form, Input, InputNumber, Popconfirm, Row, Select, Space, message } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { DatabaseConnectionTest, DatabaseIntegrationDetail, DatabaseIntegrationSettings } from "@/application/v2/log-service";
import { useV2Api } from "./queries";
import { invalidateV2 } from "./query-cache";

/** Keep credentials inside the mounted form; every edit invalidates its connection proof. */
export default function DatabaseIntegrationForm({ detail, onClose }: { detail?: DatabaseIntegrationDetail; onClose(): void }) {
  const api = useV2Api();
  const client = useQueryClient();
  const [form] = Form.useForm<DatabaseIntegrationSettings>();
  const [proof, setProof] = useState<DatabaseConnectionTest>();
  const [failure, setFailure] = useState<string>();
  const [messages, holder] = message.useMessage();
  const storedPassword = Form.useWatch("use_stored_password", form);
  const tables = useQuery({ queryKey: ["log_service", "tables"], queryFn: ({ signal }) => api.logService.tables(signal), retry: false });

  /** Validate current values without returning saved connection passwords to the browser. */
  async function settings(): Promise<DatabaseIntegrationSettings> {
    const values = await form.validateFields();
    return { ...values, id: detail?.id, base_revision_id: detail?.revision_id, password: values.use_stored_password ? undefined : values.password };
  }

  // Mutations receive no password-bearing variables; their cache is discarded on unmount.
  const test = useMutation({
    gcTime: 0,
    mutationFn: async () => api.logService.testDatabase.execute(await settings()),
    onSuccess: async result => {
      setProof(result.passed ? result : undefined);
      setFailure(result.passed ? undefined : result.message);
      await invalidateV2(client, api.logService.testDatabase.invalidates);
    },
    onError: error => setFailure(error.message),
  });
  const save = useMutation({
    gcTime: 0,
    mutationFn: async () => {
      if (!proof || new Date(proof.expires_at).getTime() <= Date.now()) throw new Error("Run a new connection test before saving");
      return api.logService.saveDatabase.execute({ ...await settings(), test_id: proof.test_id });
    },
    onSuccess: async () => {
      await invalidateV2(client, api.logService.saveDatabase.invalidates);
      form.resetFields();
      void messages.success("Database integration saved");
      onClose();
    },
    onError: error => { setProof(undefined); setFailure(error.message); },
  });
  const busy = test.isPending || save.isPending;

  /** Expire the proof locally; the service also enforces its deadline during the save transaction. */
  useEffect(() => {
    if (!proof) return;
    const timeout = window.setTimeout(() => setProof(undefined), Math.max(0, new Date(proof.expires_at).getTime() - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [proof]);

  /** Clear all plaintext form values when the operator closes the dialog. */
  function cancel() { form.resetFields(); onClose(); }

  return <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
    {holder}
    <Alert showIcon type="info" title={detail ? `Current revision: ${detail.revision_number}` : "Test before saving"}
      description="Saving creates a disabled integration with bootstrap required. Selected tables must already exist and match the scoring schema. After saving, choose Initialize and enable to establish a consistent copy and start routing incoming changes." />
    {tables.isError && <Alert showIcon type="error" title="Cannot read source tables" description={tables.error.message} />}
    {failure && <Alert showIcon type="error" title="Connection or save failed" description={failure} />}
    {proof && <Alert showIcon type="success" title="Connection verified" description={`${proof.message}. Valid until ${new Date(proof.expires_at).toLocaleTimeString()}.`} />}
    <Form form={form} layout="vertical" disabled={busy} initialValues={detail ? { ...detail, use_stored_password: true } : {
      host: "127.0.0.1", port: 5432, tls_mode: "disable", connect_timeout_secs: 5, tables: [], max_attempts: 3, initial_delay_secs: 5, max_delay_secs: 300, use_stored_password: false,
    }} onValuesChange={() => { setProof(undefined); setFailure(undefined); }}>
      <Form.Item name="name" label="Integration name" rules={[{ required: true, whitespace: true }]}><Input maxLength={100} /></Form.Item>
      <Row gutter={16}>
        <Col xs={24} sm={16}><Form.Item name="host" label="Host" rules={[{ required: true }]}><Input maxLength={253} /></Form.Item></Col>
        <Col xs={24} sm={8}><Form.Item name="port" label="Port" rules={[{ required: true }]}><InputNumber min={1} max={65535} style={{ width: "100%" }} /></Form.Item></Col>
        <Col xs={24} sm={12}><Form.Item name="database_name" label="Database" rules={[{ required: true }]}><Input maxLength={63} /></Form.Item></Col>
        <Col xs={24} sm={12}><Form.Item name="username" label="Username" rules={[{ required: true }]}><Input autoComplete="off" maxLength={63} /></Form.Item></Col>
      </Row>
      {detail && <Form.Item name="use_stored_password" valuePropName="checked"><Checkbox>Keep saved password</Checkbox></Form.Item>}
      <Form.Item name="password" label="Password" rules={[{ required: !storedPassword }]}><Input.Password disabled={busy || storedPassword} autoComplete="new-password" maxLength={4096} /></Form.Item>
      <Row gutter={16}>
        <Col xs={24} sm={12}><Form.Item name="tls_mode" label="TLS mode" rules={[{ required: true }]}><Select options={[{ value: "disable", label: "Disabled — local database" }, { value: "verify-full", label: "Verify certificate and hostname" }]} /></Form.Item></Col>
        <Col xs={24} sm={12}><Form.Item name="connect_timeout_secs" label="Connection timeout (seconds)" rules={[{ required: true }]}><InputNumber min={1} max={10} style={{ width: "100%" }} /></Form.Item></Col>
      </Row>
      <Form.Item name="tables" label="Tables to synchronize" rules={[{ required: true, type: "array", min: 1 }]}><Select mode="multiple" loading={tables.isFetching} disabled={busy || tables.isError} placeholder="Select source tables" options={tables.data?.map(table => ({ value: table.name, label: `${table.schema}.${table.name}` }))} /></Form.Item>
      <Row gutter={16}>
        <Col xs={24} sm={8}><Form.Item name="max_attempts" label="Total attempts" rules={[{ required: true }]}><InputNumber min={1} max={20} style={{ width: "100%" }} /></Form.Item></Col>
        <Col xs={24} sm={8}><Form.Item name="initial_delay_secs" label="Initial retry delay (seconds)" rules={[{ required: true }]}><InputNumber min={1} max={3600} style={{ width: "100%" }} /></Form.Item></Col>
        <Col xs={24} sm={8}><Form.Item name="max_delay_secs" label="Maximum retry delay (seconds)" rules={[{ required: true }]}><InputNumber min={1} max={86400} style={{ width: "100%" }} /></Form.Item></Col>
      </Row>
    </Form>
    <Space wrap style={{ justifyContent: "flex-end", width: "100%" }}>
      <Button disabled={busy} onClick={cancel}>Cancel</Button>
      <Button loading={test.isPending} disabled={busy || tables.isError || !tables.data?.length} onClick={() => { setProof(undefined); setFailure(undefined); test.mutate(); }}>Test connection</Button>
      <Popconfirm title="Save this database configuration?" description="A new revision will be created with bootstrap required." okText="Confirm" cancelText="Cancel" onConfirm={() => save.mutate()} disabled={!proof || busy}>
        <Button type="primary" loading={save.isPending} disabled={!proof || busy}>Save integration</Button>
      </Popconfirm>
    </Space>
  </Space>;
}
