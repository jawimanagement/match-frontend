import DeliveryProgressTable from "./DeliveryProgressTable";
import DatabaseIntegrations from "./DatabaseIntegrations";
import PeerSynchronization from "./PeerSynchronization";
import { Alert, Button, Card, Col, Descriptions, Popconfirm, Row, Space, Spin, Statistic, Tag, message } from "antd";
import { PauseCircleOutlined, PlayCircleOutlined, ReloadOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { useV2Api, useV2Write } from "./queries";

/** Display live process state and persisted controls through the scoring API. */
export default function LogServiceSettings({ isAdmin }: { isAdmin: boolean }) {
  const api = useV2Api();
  const [messages, contextHolder] = message.useMessage();
  const status = useQuery({
    queryKey: ["log_service", "status"],
    queryFn: ({ signal }) => api.logService.status(signal),
    enabled: isAdmin,
    refetchInterval: 5000,
    refetchIntervalInBackground: false,
    retry: false,
  });
  const control = useV2Write(api.logService.control);
  const data = status.data;
  const available = !!data && !status.isError;

  /** Confirm and persist only the operator preference; automatic refresh reads the new state. */
  async function setEnabled() {
    if (!data) return;
    try {
      await control.mutateAsync({ enabled: !data.control.enabled });
      void messages.success("Service preference saved");
    } catch (error) {
      void messages.error(error instanceof Error ? error.message : "Unable to update the service");
    }
  }

  if (!isAdmin) return <Alert showIcon type="warning" title="Super administrator required" description="Service configuration is restricted to administrators." />;

  return (
    <Space orientation="vertical" size="large" style={{ display: "flex" }}>
      {contextHolder}
      <Space wrap style={{ justifyContent: "space-between", width: "100%" }}>
        <Space><Tag color={available ? "green" : "default"}>{available ? "Connected" : "Disconnected"}</Tag><span>Live status refreshes every 5 seconds</span></Space>
        <Button icon={<ReloadOutlined />} loading={status.isFetching} onClick={() => void status.refetch()}>Refresh</Button>
      </Space>
      {status.isError && <Alert showIcon type="error" title="Service unavailable" description={status.error instanceof Error ? status.error.message : "Unable to read service state"} />}
      {status.isPending && <Spin description="Connecting to Log Service…" />}
      {data && <>
        {!available && <Alert showIcon type="warning" title="Showing the last received state" description="Controls are disabled until the connection is restored." />}
        {!data.delivery_available && <Alert showIcon type="info" title="Delivery runtime is unavailable" description={data.delivery_message || "Check source database settings, scoring migrations and service logs."} />}
        <Row gutter={[20, 20]}>
          <Col xs={24} lg={14}>
            <Card title="Processing" extra={<Tag color={data.state === "degraded" ? "orange" : "default"}>{data.state}</Tag>} style={{ height: "100%" }}>
              <Descriptions size="small" column={1} items={[
                { key: "enabled", label: "Requested processing", children: data.control.enabled ? "Enabled" : "Paused" },
                { key: "heartbeat", label: "Last heartbeat", children: new Date(data.last_heartbeat_at).toLocaleString() },
                { key: "started", label: "Process started", children: new Date(data.started_at).toLocaleString() },
                { key: "version", label: "Version", children: data.version },
                { key: "saved", label: "Control updated", children: new Date(data.control.updated_at).toLocaleString() },
              ]} />
              <Popconfirm title={data.control.enabled ? "Pause processing?" : "Enable processing?"}
                description={data.delivery_available ? "The service will apply this setting." : "The requested preference will be saved, but the runtime must recover before delivery can proceed."}
                onConfirm={setEnabled} okText="Confirm" cancelText="Cancel" disabled={!available || control.isPending}>
                <Button className="mt-3" disabled={!available} loading={control.isPending} icon={data.control.enabled ? <PauseCircleOutlined /> : <PlayCircleOutlined />}>
                  {data.control.enabled ? "Pause processing" : "Enable processing"}
                </Button>
              </Popconfirm>
            </Card>
          </Col>
          <Col xs={24} lg={10}>
            <Card title="Default retry policy" style={{ height: "100%" }}>
              <Descriptions size="small" column={1} items={[
                { key: "attempts", label: "Total attempts", children: data.default_retry.max_attempts },
                { key: "delay", label: "Initial retry delay", children: `${data.default_retry.initial_delay_secs} seconds` },
                { key: "maximum", label: "Maximum retry delay", children: `${data.default_retry.max_delay_secs} seconds` },
              ]} />
              <p className="mt-3 text-sm" style={{ color: "var(--console-muted)" }}>Existing database integrations use their saved revision's retry policy.</p>
            </Card>
          </Col>
        </Row>
        <Card title="Delivery records">
          <Row gutter={[16, 16]}>{["queued", "processing", "retry_waiting", "succeeded", "needs_attention"].map(key =>
            <Col xs={12} md={8} xl={4} key={key}><Statistic title={key.replaceAll("_", " ")} value={data.deliveries[key] ?? 0} /></Col>)}</Row>
        </Card>
        <DatabaseIntegrations databases={data.databases} available={available} workerReady={data.delivery_available} />
        <PeerSynchronization available={available} status={data} />
        <DeliveryProgressTable available={available} />
      </>}
    </Space>
  );
}
