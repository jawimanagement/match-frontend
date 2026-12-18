import { useState } from "react";
import { Alert, Button, Form, InputNumber, Modal, Select, Table, Typography } from "antd";
import type { AuthorityEvent, AuthorityView, TransferResult } from "@/application/v2/peer-configuration";
import { useV2Api, useV2Write } from "./queries";

interface ArenaRow { arena: number; owner: string; epoch: number; delegated: boolean }

/** List an event's arenas with their execution owner and run the fenced transfer for one of them. */
export default function ArenaExecutionDialog({ event, entries, localId, owners, name, onClose }: {
  event: AuthorityEvent | undefined; entries: AuthorityView[]; localId: string; owners: { value: string; label: string }[];
  name(id: string): string; onClose(): void;
}) {
  const api = useV2Api();
  const transfer = useV2Write(api.logService.peers.transferExecution);
  const [selected, setSelected] = useState<ArenaRow>();
  const [owner, setOwner] = useState<string>();
  const [fence, setFence] = useState<number | null>(null);
  const [error, setError] = useState<string>();
  const [result, setResult] = useState<TransferResult>();
  const [modal, modalHolder] = Modal.useModal();
  const planning = entries.find(entry => entry.scope_id === event?.id && entry.ownership_scope === "planning");
  const count = Math.max(event?.arenas ?? 0, ...entries.filter(entry => entry.scope_id === event?.id && entry.ownership_scope === "execution").map(entry => entry.arena));
  const rows: ArenaRow[] = planning ? Array.from({ length: count }, (_, index) => {
    const explicit = entries.find(entry => entry.scope_id === event?.id && entry.ownership_scope === "execution" && entry.arena === index + 1);
    return { arena: index + 1, owner: explicit?.owner_node_id || planning.owner_node_id, epoch: explicit?.authority_epoch || planning.authority_epoch, delegated: !!explicit };
  }) : [];
  const ownsCurrent = selected?.owner === localId;

  /** Start a transfer form for one arena; the current owner's fence is recorded automatically. */
  function choose(row: ArenaRow) { setSelected(row); setOwner(undefined); setFence(null); setError(undefined); setResult(undefined); }

  /** Confirm and submit the transfer with the epoch shown, so a repeated or stale transfer is refused. */
  function submit() {
    if (!event || !selected || !owner) return;
    modal.confirm({ title: `Transfer arena ${selected.arena} to ${name(owner)}?`,
      content: ownsCurrent ? "This node stops executing the arena immediately. Share the fence sequence shown next with every other installation." : "Only continue after the current owner transferred first and this node has applied its changes up to the fence.",
      okText: "Transfer", onOk: async () => {
        setError(undefined);
        try { setResult(await transfer.mutateAsync({ event_id: event.id, arena: selected.arena, owner_node_id: owner, expected_epoch: selected.epoch, fence_sequence: ownsCurrent ? null : fence, confirmed: true })); }
        catch (failure) { setError(failure instanceof Error ? failure.message : "Unable to transfer the arena"); }
      } });
  }

  return <Modal title={`Arena execution — ${event?.name || ""}`} open={!!event} onCancel={onClose} footer={null} width={720} destroyOnHidden>
    {modalHolder}
    {!planning && <Alert showIcon type="warning" title="Assign this event's planning owner first" />}
    {planning && rows.length === 0 && <Alert showIcon type="info" title="This event has no arena count configured" />}
    {rows.length > 0 && <Table<ArenaRow> rowKey="arena" size="small" dataSource={rows} pagination={false} scroll={{ x: 520 }} columns={[
      { title: "Arena", dataIndex: "arena" },
      { title: "Execution owner", dataIndex: "owner", render: (value: string, row) => <>{name(value)}{row.delegated ? "" : <Typography.Text type="secondary"> (planning owner)</Typography.Text>}</> },
      { title: "Epoch", dataIndex: "epoch" },
      { title: "", key: "action", width: 110, render: (_, row) => <Button size="small" onClick={() => choose(row)}>Transfer</Button> },
    ]} />}
    {selected && <Form layout="vertical" className="mt-4">
      <Typography.Title level={5}>Transfer arena {selected.arena} (epoch {selected.epoch} → {selected.epoch + 1})</Typography.Title>
      {error && <Alert showIcon type="error" title={error} className="mb-4" />}
      {result && <Alert showIcon type="success" className="mb-4" title={`Arena ${result.arena} now belongs to ${name(result.owner_node_id)} at epoch ${result.authority_epoch}`}
        description={<>Fence sequence: <Typography.Text copyable strong>{String(result.fence_sequence)}</Typography.Text>. Enter it when transferring on every other installation. {result.records_moved} records moved.</>} />}
      <Form.Item label="New execution owner" htmlFor="transfer-owner">
        <Select id="transfer-owner" value={owner} onChange={setOwner} options={owners.filter(item => item.value !== selected.owner)}
          placeholder="Select the arena node" notFoundContent="Add and verify the arena node as a peer first" />
      </Form.Item>
      {!ownsCurrent && <Form.Item label="Fence sequence from the current owner" htmlFor="transfer-fence" required extra={`Reported by ${name(selected.owner)} when it transferred first.`}>
        <InputNumber id="transfer-fence" min={0} precision={0} value={fence} onChange={value => setFence(typeof value === "number" ? value : null)} style={{ width: "100%" }} />
      </Form.Item>}
      <Button type="primary" disabled={!owner || (!ownsCurrent && fence === null) || !!result} loading={transfer.isPending} onClick={submit}>Transfer</Button>
    </Form>}
  </Modal>;
}
