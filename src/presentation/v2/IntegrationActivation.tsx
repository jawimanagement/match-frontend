import { Alert, Button, Descriptions, Modal, Popconfirm, Space, Spin, Tag } from "antd";
import { useQuery } from "@tanstack/react-query";
import { useV2Api, useV2Write } from "./queries";

/** Review the exact revision and destination before replacing its selected tables. */
export default function IntegrationActivation({ id, onClose }: { id: string; onClose(): void }) {
  const api = useV2Api();
  const detail = useQuery({ queryKey: ["log_service", "database", id], queryFn: ({ signal }) => api.logService.database(id, signal), retry: false });
  const activate = useV2Write(api.logService.activate, onClose);
  const data = detail.data;
  return <Modal open title="Initialize and enable integration" onCancel={onClose} footer={null} destroyOnHidden>
    <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
      <Alert showIcon type="warning" title="Replace the selected destination tables"
        description="Their contents will be synchronized with the current source snapshot. Required parent records are added without copying passwords. Scoring writes pause briefly during initialization, which can take up to two minutes. Incoming changes start after initialization succeeds." />
      {detail.isPending && <Spin />}
      {detail.isError && <Alert type="error" showIcon title={detail.error.message} />}
      {data && <>
        <Descriptions column={1} items={[
          { key: "name", label: "Integration", children: data.name },
          { key: "database", label: "Destination", children: `${data.host}:${data.port}/${data.database_name}` },
          { key: "revision", label: "Revision", children: data.revision_number },
          { key: "tables", label: "Selected tables", children: <Space wrap>{data.tables.map(table => <Tag key={table}>{table}</Tag>)}</Space> },
        ]} />
        {activate.isError && <Alert type="error" showIcon title={activate.error.message} />}
        <Space style={{ justifyContent: "flex-end", width: "100%" }}>
          <Button disabled={activate.isPending} onClick={onClose}>Cancel</Button>
          <Popconfirm title="Initialize this destination and enable routing?" okText="Confirm" cancelText="Cancel"
            onConfirm={() => activate.mutateAsync({ id, revision_id: data.revision_id })} disabled={detail.isFetching || activate.isPending}>
            <Button type="primary" disabled={detail.isFetching} loading={activate.isPending}>Initialize and enable</Button>
          </Popconfirm>
        </Space>
      </>}
    </Space>
  </Modal>;
}
