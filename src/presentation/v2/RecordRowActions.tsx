import {
  CalendarOutlined,
  CheckCircleFilled,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
} from "@ant-design/icons";
import { Popconfirm } from "antd";
import type {
  ResourceKey,
  Row,
  StartMatchInput,
} from "@/application/v2/contracts";
import RowActions, { type RowAction } from "./RowActions";

interface RecordRowActionsProps {
  resource: ResourceKey;
  row: Row;
  disabled: boolean;
  confirmingStart: boolean;
  onOpenStart: () => void;
  onCloseStart: () => void;
  onStart: (input: StartMatchInput) => void;
  onFinish: () => void;
  onDetails: () => void;
  onAssignment: () => void;
  onEdit?: () => void;
  onRemove?: () => void;
}

function startInput(row: Row): StartMatchInput | undefined {
  const { id, arena, events_id, status } = row;
  if (
    typeof arena === "number" &&
    arena > 0 &&
    typeof events_id === "string" &&
    status !== "running"
  ) {
    return { id, arena, events_id };
  }
}

export default function RecordRowActions({
  resource,
  row,
  disabled,
  confirmingStart,
  onOpenStart,
  onCloseStart,
  onStart,
  onFinish,
  onDetails,
  onAssignment,
  onEdit,
  onRemove,
}: RecordRowActionsProps) {
  const schedule = resource === "match_schedule";
  const start = schedule ? startInput(row) : undefined;
  const managedSchedule = schedule && row.bracket_number != null;
  const actions: RowAction[] = [];

  if (schedule) {
    actions.push({
      key: "finish",
      label: "Finish",
      icon: <CheckCircleFilled />,
      run: onFinish,
    });
  }
  if (start) {
    actions.push({ key: "start", label: "Start match", run: onOpenStart });
  }
  actions.push({
    key: "details",
    label: "Details",
    icon: <EyeOutlined />,
    run: onDetails,
  });
  if (schedule && row.status === "pending") {
    actions.push({
      key: "assign",
      label: "Assign schedule",
      icon: <CalendarOutlined />,
      run: onAssignment,
    });
  }
  if (!managedSchedule && onEdit) {
    actions.push({
      key: "edit",
      label: "Edit",
      icon: <EditOutlined />,
      run: onEdit,
    });
  }
  if (!managedSchedule && onRemove) {
    actions.push({
      key: "remove",
      label: resource === "sessions" ? "Revoke" : "Delete",
      danger: true,
      icon: <DeleteOutlined />,
      run: onRemove,
    });
  }

  return (
    <Popconfirm
      open={confirmingStart}
      placement="left"
      title="Start this match?"
      description={`Any other running match on Arena ${row.arena} for this event will be marked finished.`}
      okText="Start match"
      onOpenChange={(open) => {
        if (!open) onCloseStart();
      }}
      onCancel={onCloseStart}
      onConfirm={() => {
        if (start) onStart(start);
        onCloseStart();
      }}
    >
      <span style={{ display: "inline-block" }}>
        <RowActions disabled={disabled} actions={actions} />
      </span>
    </Popconfirm>
  );
}
