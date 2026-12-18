import { useState } from "react";
import { Alert, Button, Form, Modal, Popconfirm, Select } from "antd";
import { matchScheduleSessionSchema } from "@musthida/scoring-entities";
import type { BulkDateSession } from "@/application/v2/contracts";
import DateField from "./DateField";
import { useV2Api, useV2Write } from "./queries";

type Fields = Pick<BulkDateSession, "date" | "session">;

/** Confirm a shared date and session before applying them to the selected matches. */
export default function BulkDateSessionForm({ eventId, ids, onClose, onSaved }: {
  eventId: string;
  ids: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const api = useV2Api();
  const [confirmedValues, setConfirmedValues] = useState<Fields>();
  const action = useV2Write(api.bulkDateSession, onSaved);

  return (
    <Modal open title={`Assign date and session · ${ids.length} matches`}
      onCancel={onClose} footer={null} closable={!action.isPending}
      keyboard={!action.isPending} maskClosable={!action.isPending}>
      {action.error && <Alert type="error" title={action.error.message} className="mb-4" />}
      <Form<Fields> layout="vertical" disabled={action.isPending}
        onValuesChange={() => setConfirmedValues(undefined)} onFinish={setConfirmedValues}>
        <Form.Item name="date" label="Date" rules={[{ required: true }]}>
          <DateField />
        </Form.Item>
        <Form.Item name="session" label="Session" rules={[{ required: true }]}>
          <Select options={matchScheduleSessionSchema.options.map(value => ({ value, label: value }))} />
        </Form.Item>
        <Popconfirm open={Boolean(confirmedValues)} title={`Assign this date and session to ${ids.length} matches?`}
          description={confirmedValues && `${confirmedValues.date} · ${confirmedValues.session}`}
          okText="Assign" onOpenChange={open => { if (!open) setConfirmedValues(undefined); }}
          onConfirm={() => {
            if (!confirmedValues) return;
            action.mutate({ eventId, ids, ...confirmedValues });
            setConfirmedValues(undefined);
          }}>
          <Button type="primary" htmlType="submit" loading={action.isPending}>Save assignment</Button>
        </Popconfirm>
      </Form>
    </Modal>
  );
}
