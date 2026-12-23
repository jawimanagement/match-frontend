import {
  CheckCircleFilled,
  ClockCircleFilled,
  FireFilled,
} from "@ant-design/icons";
import { Tag } from "antd";
import { display } from "./resources";

const taggedFields = [
  "pool",
  "qualification",
  "category_info",
  "weight",
  "category",
  "weight_info",
  "arena",
];

function statusColor(label: string) {
  if (["valid", "finished", "success", "winner"].includes(label))
    return "green";
  if (label === "running") return "blue";
  if (["failed", "overweight", "underweight"].includes(label)) return "red";
  return "default";
}

export default function RecordValue({
  field,
  value,
}: {
  field: string;
  value: unknown;
}) {
  const label = display(value, field);
  if (field === "status" || field === "winner_status") {
    return (
      <Tag
        className="!flex !flex-row !items-center !justify-center uppercase w-fit"
        color={statusColor(label)}
      >
        {label === "running" && (
          <FireFilled className="!animate-pulse !text-orange-500 !rounded-full !mr-2" />
        )}
        {label === "pending" && (
          <ClockCircleFilled className="!text-muted !rounded-full !mr-2" />
        )}
        {label === "finished" && (
          <CheckCircleFilled className="!text-muted !rounded-full !mr-2" />
        )}
        {label}
      </Tag>
    );
  }
  return taggedFields.includes(field) ? (
    <Tag color="default">{label}</Tag>
  ) : (
    label
  );
}
