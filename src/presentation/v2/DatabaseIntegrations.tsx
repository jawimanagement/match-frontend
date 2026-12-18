import IntegrationActivation from "./IntegrationActivation";
import { useState } from "react";
import { Alert, Button, Card, Dropdown, Empty, Modal, Space, Spin, Table, Tooltip } from "antd";
import { DatabaseOutlined, MoreOutlined, PlusOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import type { LogServiceStatus } from "@/application/v2/log-service";
import { useV2Api, useV2Write } from "./queries";
import DatabaseIntegrationForm from "./DatabaseIntegrationForm";

/** List persisted destinations and open a separate form for each configuration revision. */
export default function DatabaseIntegrations({ databases, available, workerReady }: { databases: LogServiceStatus["databases"]; available: boolean; workerReady: boolean }) {
  const api = useV2Api();
  const [modal, modalHolder] = Modal.useModal();
  const [activating, setActivating] = useState<string>();
  const disable = useV2Write(api.logService.disable);
  /** Confirm stopping new routing while preserving already captured obligations. */
  function confirmDisable(id: string) {
    modal.confirm({ title: "Disable new routing?", content: "Captured deliveries remain queued and finish when global processing is enabled. Reactivating requires a new initialization.", okText: "Disable", onOk: () => disable.mutateAsync(id) });
  }
  const [editing, setEditing] = useState<string | null>();
  const detail = useQuery({
    queryKey: ["log_service", "database", editing],
    queryFn: ({ signal }) => api.logService.database(editing!, signal),
    enabled: !!editing,
    retry: false,
  });
  return <Card title={<Space><DatabaseOutlined />Database integrations</Space>}
    extra={<Button disabled={!available} icon={<PlusOutlined />} onClick={() => setEditing(null)}>Add database</Button>}>
    {modalHolder}
    {activating && <IntegrationActivation id={activating} onClose={() => setActivating(undefined)} />}
    <Table rowKey="id" size="small" dataSource={databases} scroll={{ x: 850 }} pagination={{ pageSize: 10 }}
      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No database integrations are configured." /> }}
      columns={[
        { title: "Name", dataIndex: "name" },
        { title: "Database", dataIndex: "database_name" },
        { title: "Enabled", dataIndex: "enabled", render: (value: boolean) => value ? "Yes" : "No" },
        { title: "Tables", dataIndex: "table_count" },
        { title: "Max attempts", dataIndex: "max_attempts" },
        { title: "Bootstrap", dataIndex: "bootstrap_status", render: (value: string, row) => <Tooltip title={row.bootstrap_error}>{value}</Tooltip> },
        { title: "Actions", key: "actions", render: (_, row) => <Dropdown trigger={["click"]} menu={{ items: [
          { key: "initialize", label: "Initialize and enable", onClick: () => setActivating(row.id), disabled: !available || !workerReady || ["copying", "catching_up"].includes(row.bootstrap_status) },
          { key: "disable", label: "Disable new routing", onClick: () => confirmDisable(row.id), disabled: !available || !row.enabled || disable.isPending },
          { key: "edit", label: "Edit configuration", onClick: () => setEditing(row.id), disabled: !available || ["copying", "catching_up"].includes(row.bootstrap_status) },
        ] }}>
          <Button aria-label={`Actions for ${row.name}`} icon={<MoreOutlined />} />
        </Dropdown> },
      ]} />
    <Modal title={editing ? "Edit database integration" : "Add database integration"} open={editing !== undefined}
      onCancel={() => setEditing(undefined)} footer={null} width={760} destroyOnHidden mask={{ closable: false }} style={{ top: 24 }} styles={{ body: { maxHeight: "calc(100dvh - 140px)", overflowY: "auto", paddingInlineEnd: 8 } }}>
      {editing && detail.isPending ? <Spin /> : editing && detail.isError ? <Alert showIcon type="error" title="Cannot load integration" description={detail.error.message} />
        : editing !== undefined && (!editing || detail.data) && <DatabaseIntegrationForm key={editing ? `${editing}:${detail.data?.revision_id}` : "new"} detail={editing ? detail.data : undefined} onClose={() => setEditing(undefined)} />}
    </Modal>
  </Card>;
}
