import { useState } from "react";
import { Badge, Button, Drawer, Form, InputNumber, Select } from "antd";
import { FilterOutlined } from "@ant-design/icons";
import { listFilters, type FilterField, type FilterValues } from "./filters";
import ReferenceSelect from "./ReferenceSelect";
import { display } from "./resources";
import DateField from "./DateField";

/** Edit filters as a draft and apply them together to the server query. */
export default function FilterDrawer({
  title,
  fields,
  value,
  onChange,
  defaults = {},
}: {
  title: string;
  fields: FilterField[];
  value: FilterValues;
  onChange: (values: FilterValues) => void;
  defaults?: FilterValues;
}) {
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm<FilterValues>();
  const count = listFilters(value).length;

  function reset() {
    form.resetFields();
    form.setFieldsValue(
      Object.fromEntries(
        fields.map((field) => [field.key, defaults[field.key]]),
      ),
    );
    onChange(defaults);
  }

  return (
    <>
      <Button
        icon={<FilterOutlined />}
        aria-label={count ? `Filters, ${count} active` : "Filters"}
        onClick={() => {
          form.setFieldsValue(
            Object.fromEntries(
              fields.map((field) => [field.key, value[field.key]]),
            ),
          );
          setOpen(true);
        }}
      >
        Filters {count > 0 && <Badge count={count} color="#3569d8" />}
      </Button>
      <Drawer
        rootClassName="v2-filters"
        title={title}
        open={open}
        size={420}
        onClose={() => setOpen(false)}
        forceRender
        footer={
          <div className="v2-filter-footer">
            <Button onClick={reset}>Reset filters</Button>
            <Button type="primary" onClick={() => form.submit()}>
              Apply filters
            </Button>
          </div>
        }
      >
        <p className="mb-5 text-sm opacity-75">
          Choose any combination to narrow the table and its exports.
        </p>
        <Form
          form={form}
          layout="vertical"
          onFinish={(values) => {
            onChange(
              Object.fromEntries(
                listFilters(values).map((filter) => [
                  filter.column,
                  filter.value,
                ]),
              ) as FilterValues,
            );
            setOpen(false);
          }}
        >
          {fields.map((field) => (
            <Form.Item key={field.key} name={field.key} label={field.label}>
              {field.resource ? (
                <ReferenceSelect resource={field.resource} disabled={!open} />
              ) : field.choices ? (
                <Select
                  mode="multiple"
                  allowClear
                  placeholder="Any"
                  options={field.choices.map((value) => ({
                    value,
                    label:
                      field.labels?.[String(value)] ??
                      display(value, field.key),
                  }))}
                />
              ) : field.kind === "date" ? (
                <DateField />
              ) : (
                <InputNumber
                  min={1}
                  precision={0}
                  style={{ width: "100%" }}
                  placeholder="Any"
                />
              )}
            </Form.Item>
          ))}
        </Form>
      </Drawer>
    </>
  );
}
