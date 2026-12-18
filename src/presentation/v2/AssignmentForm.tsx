import { Alert, Button, Form, InputNumber, Modal, Select } from "antd";
import type { Row, ScheduleAssignment } from "@/application/v2/contracts";
import { useV2Api, useV2Write } from "./queries";
import DateField from "./DateField";

/** Edit the scheduling fields through the dedicated assignment workflow. */
export default function AssignmentForm({
  row,
  onClose,
}: {
  row: Row;
  onClose: () => void;
}) {
  const api = useV2Api();
  const assignment = useV2Write(api.assignment, onClose);
  return (
    <Modal
      open
      title="Assign match schedule"
      onCancel={onClose}
      footer={null}
      destroyOnHidden
    >
      <Form<ScheduleAssignment>
        layout="vertical"
        initialValues={{
          date: row.date,
          session: row.session,
          arena: row.arena ?? 1,
          schedule_number: row.schedule_number,
        }}
        onFinish={(values) => assignment.mutate({ id: row.id, ...values })}
      >
        {assignment.error && (
          <Alert
            className="mb-4"
            type="error"
            message={assignment.error.message}
          />
        )}
        <Form.Item name="date" label="Date" rules={[{ required: true }]}>
          <DateField />
        </Form.Item>
        <Form.Item name="session" label="Session" rules={[{ required: true }]}>
          <Select
            options={["morning", "afternoon", "evening"].map((value) => ({
              value,
              label: value,
            }))}
          />
        </Form.Item>
        <Form.Item name="arena" label="Arena" rules={[{ required: true }]}>
          <InputNumber min={1} precision={0} />
        </Form.Item>
        <Form.Item
          name="schedule_number"
          label="Schedule number"
          rules={[{ required: true }]}
        >
          <InputNumber min={1} precision={0} />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={assignment.isPending}>
          Save assignment
        </Button>
      </Form>
    </Modal>
  );
}
