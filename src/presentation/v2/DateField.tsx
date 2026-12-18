import { DatePicker, type DatePickerProps } from "antd";
import dayjs from "@/shared/lib/dayjs";

type Props = Omit<DatePickerProps, "value" | "defaultValue" | "onChange" | "format" | "multiple" | "picker"> & {
  value?: unknown;
  onChange?: (value: string | null) => void;
};

const dateFormat = "YYYY-MM-DD";

/** Keep form values as calendar dates while supplying Dayjs values to the picker. */
export default function DateField({ value, onChange, ...props }: Props) {
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? dayjs(value)
    : null;

  return (
    <DatePicker
      {...props}
      className={`w-full ${props.className ?? ""}`}
      format={dateFormat}
      value={date?.format(dateFormat) === value ? date : null}
      onChange={(_, formatted) => onChange?.(typeof formatted === "string" && formatted ? formatted : null)}
    />
  );
}
