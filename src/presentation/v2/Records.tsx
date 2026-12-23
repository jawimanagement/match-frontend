import { useState } from "react";
import type { TableProps } from "antd";
import { Alert, Button, Input, Space, Table } from "antd";
import { PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type {
  DataTableRequest,
  ResourceKey,
  Row,
} from "@/application/v2/contracts";
import { useV2Api, useV2Write } from "./queries";
import RecordDetails from "./RecordDetails";
import RecordForm from "./RecordForm";
import { useBulkScheduleEditor } from "./useBulkScheduleEditor";
import BulkDateSessionForm from "./BulkDateSessionForm";
import MatchCalls from "./MatchCalls";
import MatchScheduleRowDetails from "./MatchScheduleRowDetails";
import FinishMatchForm from "./FinishMatchForm";
import AssignmentForm from "./AssignmentForm";
import { fieldLabel, queryColumns, views } from "./resources";
import { listFilters, recordFilters, type FilterValues } from "./filters";
import FilterDrawer from "./FilterDrawer";
import { useConfirmRemoval } from "./RowActions";
import RecordRowActions from "./RecordRowActions";
import RecordValue from "./RecordValue";
import TableExport from "./TableExport";
import { V2_DEFAULT_DATATABLE_PAGESIZE } from "@/shared/lib/constants";

/** Browse and edit a canonical resource with server pagination. */
export default function Records({
  resource,
  isAdmin,
  expandable,
}: {
  resource: ResourceKey;
  isAdmin: boolean;
  expandable?: TableProps<Row>["expandable"];
}) {
  const api = useV2Api();
  const repo = api.resources[resource];
  const view = views[resource];
  const columns = queryColumns(view.columns);
  const searchable = columns.filter((column) => column.searchable);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(V2_DEFAULT_DATATABLE_PAGESIZE);
  const [search, setSearch] = useState("");
  const [filterValues, setFilterValues] = useState<FilterValues>({});
  const [editor, setEditor] = useState<{ id?: string }>();
  const [details, setDetails] = useState<string>();
  const [dateSession, setDateSession] = useState<{
    eventId: string;
    ids: string[];
  }>();
  const [assignment, setAssignment] = useState<Row>();
  const confirmRemoval = useConfirmRemoval();
  const fields =
    recordFilters[resource] ??
    (view.scope
      ? [{ key: "events_id", label: "Event", resource: view.scope }]
      : undefined);
  const params: DataTableRequest = {
    limit: size,
    offset: (page - 1) * size,
    columns,
    search: { column: "", value: search },
    filter: listFilters(filterValues),
  };
  const query = useQuery({
    queryKey: [resource, "list", params],
    queryFn: ({ signal }) => repo.list(params, signal),
    placeholderData: keepPreviousData,
  });
  const schedule = resource === "match_schedule";
  const eventId =
    schedule && typeof filterValues.events_id === "string"
      ? filterValues.events_id
      : undefined;
  const bulk = useBulkScheduleEditor(
    eventId,
    query.isPlaceholderData || query.isPending,
  );
  const remove = useV2Write(repo.remove);
  const [finishId, setFinishId] = useState<string>();
  const [startId, setStartId] = useState<string>();
  const start = useV2Write(api.startMatch);
  const canManage =
    isAdmin || !["users", "roles", "sessions", "logs"].includes(resource);
  return (
    <Space orientation="vertical" size="middle" style={{ display: "flex" }}>
      <div className="v2-table-toolbar">
        {searchable.length > 0 && (
          <Input.Search
            className="v2-toolbar-search"
            allowClear
            placeholder={`Search by ${searchable.map(({ column }) => fieldLabel(column).toLowerCase()).join(" or ")}`}
            onSearch={(value) => {
              setSearch(value.trim());
              setPage(1);
            }}
          />
        )}
        {fields && (
          <FilterDrawer
            title={views[resource].label + " filters"}
            fields={
              bulk.editing
                ? fields.filter(({ key }) => key !== "events_id")
                : fields
            }
            value={filterValues}
            onChange={(value) => {
              const next = bulk.editing
                ? { ...value, events_id: eventId }
                : value;
              if (next.events_id !== filterValues.events_id) bulk.reset(true);
              setFilterValues(next);
              setPage(1);
            }}
          />
        )}
        <Button
          icon={<ReloadOutlined />}
          onClick={() => void query.refetch()}
          loading={query.isFetching}
        >
          Refresh
        </Button>
        <div className="v2-spacer" />
        <TableExport
          title={view.label}
          columns={[
            ...(view.useNumbering
              ? [
                  {
                    key: "numbering",
                    title: "#",
                    format: (_, row) =>
                      page * size - size + query.data?.items.indexOf(row) + 1,
                  },
                ]
              : []),
            ...view.columns.map(({ column }) => ({
              key: column,
              title: fieldLabel(column),
            })),
          ]}
          rows={query.data?.items ?? []}
          params={params}
          load={repo.list}
          disabled={query.isPending || query.isPlaceholderData || query.isError}
        />
        {schedule && bulk.controls}
        {schedule && !bulk.editing && (
          <Button
            disabled={
              !eventId || !bulk.selectedIds.length || query.isPlaceholderData
            }
            onClick={() =>
              eventId && setDateSession({ eventId, ids: bulk.selectedIds })
            }
          >
            Assign
          </Button>
        )}
        {repo.create && canManage && !bulk.editing && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setEditor({})}
          >
            Add record
          </Button>
        )}
      </div>
      {(query.error || remove.error) && (
        <Alert type="error" message={(query.error ?? remove.error)?.message} />
      )}
      {schedule && bulk.feedback}
      {start.error && <Alert type="error" title={start.error.message} />}
      <Table<Row>
        rowSelection={schedule ? bulk.rowSelection : undefined}
        expandable={
          expandable ??
          (schedule
            ? {
                expandedRowRender: (row) => (
                  <MatchScheduleRowDetails row={row} />
                ),
              }
            : undefined)
        }
        rowKey="id"
        size="middle"
        loading={query.isFetching}
        dataSource={query.data?.items ?? []}
        scroll={{ x: "max-content" }}
        pagination={{
          current: page,
          pageSize: size,
          total: query.data?.total,
          showSizeChanger: true,
          showTotal: (total, range) => `${range[0]}-${range[1]} of ${total}`,
          pageSizeOptions: [10, 15, 20, 25, 30, 50, 100, 250, 350, 500],
          onChange: (nextPage, nextSize) => {
            setPage(nextSize === size ? nextPage : 1);
            setSize(nextSize);
          },
        }}
        columns={[
          ...(view.useNumbering
            ? [
                {
                  title: "#",
                  key: "numbering",
                  // render based on current page
                  render: (_: unknown, row: Row) =>
                    page * size - size + query.data?.items.indexOf(row) + 1,
                },
              ]
            : []),
          ...view.columns.map(({ column: key }) => ({
            title: fieldLabel(key),
            key,
            render: (_: unknown, row: Row) => {
              const input = bulk.field(key, row);
              return input || <RecordValue field={key} value={row[key]} />;
            },
          })),
          ...(schedule
            ? [
                {
                  title: "Calls",
                  key: "calls",
                  render: (_: unknown, row: Row) => (
                    <MatchCalls
                      row={row}
                      disabled={bulk.editing || query.isPlaceholderData}
                    />
                  ),
                },
              ]
            : []),
          {
            title: "Actions",
            key: "actions",
            width: 76,
            fixed: "right",
            render: (_, row) => (
              <RecordRowActions
                resource={resource}
                row={row}
                disabled={
                  bulk.editing ||
                  query.isPlaceholderData ||
                  remove.isPending ||
                  start.isPending
                }
                confirmingStart={startId === row.id}
                onOpenStart={() => {
                  start.reset();
                  setStartId(row.id);
                }}
                onCloseStart={() =>
                  setStartId((current) =>
                    current === row.id ? undefined : current,
                  )
                }
                onStart={start.mutate}
                onFinish={() => setFinishId(row.id)}
                onDetails={() => setDetails(row.id)}
                onAssignment={() => setAssignment(row)}
                onEdit={
                  repo.update && canManage
                    ? () => setEditor({ id: row.id })
                    : undefined
                }
                onRemove={
                  repo.remove && canManage
                    ? () => {
                        const title =
                          resource === "sessions"
                            ? "Revoke this session?"
                            : "Delete this record?";
                        confirmRemoval(title, () => remove.mutateAsync(row.id));
                      }
                    : undefined
                }
              />
            ),
          },
        ]}
      />
      {editor && (
        <RecordForm
          resource={resource}
          id={editor.id}
          defaults={{ events_id: filterValues.events_id }}
          onClose={() => setEditor(undefined)}
        />
      )}
      {details && (
        <RecordDetails
          resource={resource}
          id={details}
          onClose={() => setDetails(undefined)}
        />
      )}
      {dateSession && (
        <BulkDateSessionForm
          {...dateSession}
          onClose={() => setDateSession(undefined)}
          onSaved={() => {
            setDateSession(undefined);
            bulk.reset(true);
          }}
        />
      )}
      {finishId && (
        <FinishMatchForm id={finishId} onClose={() => setFinishId(undefined)} />
      )}
      {assignment && (
        <AssignmentForm
          row={assignment}
          onClose={() => setAssignment(undefined)}
        />
      )}
    </Space>
  );
}
