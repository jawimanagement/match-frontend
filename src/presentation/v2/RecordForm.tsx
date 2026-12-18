import { useState } from "react";
import {
  Alert,
  Button,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Row as AntRow,
  Select,
  Spin,
} from "antd";
import { useQuery } from "@tanstack/react-query";
import type {
  Fields,
  FieldSchema,
  ResourceKey,
  Row,
} from "@/application/v2/contracts";
import { useV2Api, useV2OpenApi, useV2Write } from "./queries";
import ReferenceSelect from "./ReferenceSelect";
import { display, fieldLabel, referenceFor, views } from "./resources";
import { inputShape } from "./form-fields";
import DateField from "./DateField";

interface Props {
  resource: ResourceKey;
  id?: string;
  defaults?: Fields;
  onClose: () => void;
}

/** Identify fields that use JSON text in the form. */
function isJson(field: FieldSchema) {
  return ["object", "array"].includes(inputShape(field).type ?? "");
}

/** Render an input using the write DTO and known relationships. */
function FieldControl({
  id,
  name,
  schema,
  value,
  onChange,
}: {
  id?: string;
  name: string;
  schema: FieldSchema;
  value?: unknown;
  onChange?: (value: unknown) => void;
}) {
  const shape = inputShape(schema);
  const target = referenceFor(name);
  if (target)
    return (
      <ReferenceSelect
        id={id}
        resource={target}
        value={value as string | undefined}
        onChange={onChange}
      />
    );
  if (shape.choices)
    return (
      <Select
        id={id}
        value={value}
        onChange={onChange}
        allowClear={shape.nullable}
        options={shape.choices.map((item) => ({
          value: item,
          label: display(item, name),
        }))}
      />
    );
  if (shape.type === "boolean")
    return (
      <Select
        id={id}
        value={value}
        onChange={onChange}
        options={[
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ]}
      />
    );
  if (shape.type === "number" || shape.type === "integer") {
    return (
      <InputNumber
        id={id}
        value={value as number}
        onChange={onChange}
        min={shape.minimum}
        max={shape.maximum}
        precision={shape.type === "integer" ? 0 : undefined}
        style={{ width: "100%" }}
      />
    );
  }
  if (name === "password")
    return (
      <Input.Password
        id={id}
        value={value as string}
        onChange={(event) => onChange?.(event.target.value)}
        autoComplete="new-password"
      />
    );
  if (isJson(schema))
    return (
      <Input.TextArea
        id={id}
        value={value as string}
        onChange={(event) => onChange?.(event.target.value)}
        rows={5}
      />
    );
  if (name === "date" || name === "dob")
    return <DateField id={id} value={value} onChange={onChange} />;
  return (
    <Input
      id={id}
      value={value as string}
      onChange={(event) => onChange?.(event.target.value)}
      maxLength={shape.maxLength}
    />
  );
}

/** Create or edit a canonical record using the server's published write fields. */
export default function RecordForm({ resource, id, defaults, onClose }: Props) {
  const api = useV2Api();
  const spec = useV2OpenApi();
  const [saved, setSaved] = useState<{ row: Row; revision: number }>();
  const recordId = id ?? saved?.row.id;
  const detail = useQuery({
    queryKey: [resource, "detail", id],
    queryFn: ({ signal }) => api.resources[resource].detail(id!, signal),
    enabled: Boolean(id),
  });
  const repo = api.resources[resource];
  /** Reset the form to the server's saved record, including its generated ID. */
  function applySavedRow(row: Row) {
    setSaved((previous) => ({ row, revision: (previous?.revision ?? 0) + 1 }));
  }
  const create = useV2Write(repo.create, applySavedRow);
  const update = useV2Write(repo.update, applySavedRow);
  const mutation = recordId ? update : create;
  const saving = create.isPending || update.isPending;
  const key = resource === "sessions" ? "user_login" : resource;
  const schema =
    spec.data?.components?.schemas?.[key + (recordId ? "Update" : "Create")];
  const fields = Object.entries(schema?.properties ?? {}).filter(
    ([name]) => name !== "id",
  );
  const initial: Fields = {};
  for (const [name, field] of fields) {
    if (name === "password") continue;
    const value = recordId
      ? (saved?.row ?? detail.data)?.[name]
      : (defaults?.[name] ?? field.default);
    if (value == null) continue;
    initial[name] = isJson(field)
      ? JSON.stringify(value, null, 2)
      : typeof value === "boolean"
        ? String(value)
        : value;
  }

  /** Convert the current inputs to the write DTO and submit the matching action. */
  function submit(values: Fields) {
    const data: Fields = {};
    for (const [name, schema] of fields) {
      const value = values[name];
      const shape = inputShape(schema);
      if (value == null || value === "") {
        if (shape.nullable && (recordId || value === null)) data[name] = null;
        continue;
      }
      data[name] = isJson(schema)
        ? JSON.parse(String(value))
        : shape.type === "boolean"
          ? value === "true"
          : value;
    }

    if (recordId) update.mutate({ ...data, id: recordId });
    else create.mutate(data);
  }

  const error =
    (spec.data ? null : spec.error) ??
    (id && !saved && !detail.data ? detail.error : null);
  const loading = spec.isPending || Boolean(id && !saved && detail.isPending);
  return (
    <Modal
      open
      title={`${recordId ? "Edit" : "Add"} · ${views[resource].label}`}
      onCancel={() => {
        if (!saving) onClose();
      }}
      closable={!saving}
      footer={null}
      destroyOnHidden
    >
      {error ? (
        <Alert type="error" title={error.message} />
      ) : loading ? (
        <Spin />
      ) : !schema ? (
        <Alert
          type="error"
          title="The API did not provide a write schema for this resource."
        />
      ) : (
        <Form
          key={saved?.revision ?? 0}
          layout="vertical"
          initialValues={initial}
          onFinish={submit}
          autoComplete="off"
          disabled={saving}
        >
          {saved && !saving && !mutation.error && (
            <Alert className="mb-4" type="success" title="Record saved." />
          )}
          {mutation.error && (
            <Alert
              className="mb-4"
              type="error"
              title={mutation.error.message}
            />
          )}
          <div className="grid grid-cols-1 md:!grid-cols-2 gap-4">
            {fields.map(([name, field]) => {
              const shape = inputShape(field);
              return (
                <div className="w-full">
                  <Form.Item
                    key={name}
                    name={name}
                    label={fieldLabel(name)}
                    extra={
                      name === "password" && recordId
                        ? "Leave empty to keep the current password."
                        : undefined
                    }
                    rules={[
                      {
                        required:
                          schema.required?.includes(name) && !shape.nullable,
                      },
                      ...(isJson(field)
                        ? [
                            {
                              validator: async (_: unknown, value: unknown) => {
                                if (value == null || value === "") return;
                                try {
                                  JSON.parse(String(value));
                                } catch {
                                  throw new Error("Enter valid JSON");
                                }
                              },
                            },
                          ]
                        : []),
                    ]}
                  >
                    <FieldControl name={name} schema={field} />
                  </Form.Item>
                </div>
              );
            })}
          </div>
          <Button
            htmlType="submit"
            className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50"
            loading={saving}
          >
            Save
          </Button>
        </Form>
      )}
    </Modal>
  );
}
