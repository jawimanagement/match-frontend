import { Alert, Button, Card, Popconfirm, Table, Tooltip } from "antd";
import { useQuery } from "@tanstack/react-query";
import { useV2Api, useV2Write } from "./queries";

/** Show bounded operational history and confirm a new retry cycle for blocked transactions. */
export default function DeliveryProgressTable({ available }: { available: boolean }) {
  const api = useV2Api();
  const progress = useQuery({ queryKey: ["log_service", "deliveries"], queryFn: ({ signal }) => api.logService.deliveries(signal), enabled: available, refetchInterval: 5000, retry: false });
  const retry = useV2Write(api.logService.retry);
  return <Card title="Recent delivery progress">
    {progress.isError && <Alert type="error" showIcon title={progress.error.message} />}
    {retry.isError && <Alert type="error" showIcon title={retry.error.message} />}
    <Table rowKey="id" size="small" dataSource={progress.data ?? []} loading={progress.isPending && available} pagination={{ pageSize: 10 }} scroll={{ x: 950 }} columns={[
      { title: "Integration", dataIndex: "database_name" },
      { title: "Table", dataIndex: "table" },
      { title: "Status", dataIndex: "status" },
      { title: "Attempts", key: "attempts", render: (_, row) => `${row.attempts}/${row.maximum} (cycle ${row.cycle})` },
      { title: "Error", key: "error", render: (_, row) => <Tooltip title={row.error_message}>{row.error_code || "—"}</Tooltip> },
      { title: "Next retry", key: "next", render: (_, row) => row.next_attempt_at ? new Date(row.next_attempt_at).toLocaleString() : "—" },
      { title: "Action", key: "action", render: (_, row) => row.status === "needs_attention" ? <Popconfirm title="Retry this source transaction?" description="Repair the destination first. All records in this transaction receive a new attempt cycle." onConfirm={() => retry.mutateAsync(row.id)} okText="Confirm" cancelText="Cancel">
        <Button size="small" disabled={!available} loading={retry.isPending}>Retry</Button>
      </Popconfirm> : null },
    ]} />
  </Card>;
}
