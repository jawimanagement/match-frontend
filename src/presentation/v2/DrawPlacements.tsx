import { useState } from "react";
import { Alert, Button, Space, Table } from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { DataTableRequest, Row } from "@/application/v2/contracts";
import type { ExportPage } from "@/application/v2/table-export";
import { useV2Api, useV2Write } from "./queries";
import RecordForm from "./RecordForm";
import RecordDetails from "./RecordDetails";
import { display, fieldLabel } from "./resources";
import FilterDrawer from "./FilterDrawer";
import { drawFilters, listFilters, type FilterValues } from "./filters";
import RowActions, { useConfirmRemoval } from "./RowActions";
import TableExport from "./TableExport";
import { V2_DEFAULT_DATATABLE_PAGESIZE } from "@/shared/lib/constants";

const pageSize = V2_DEFAULT_DATATABLE_PAGESIZE;

interface GroupSelection {
  weightId: string;
  pool?: number;
  eventId?: string;
  drawType?: string;
}
const placementColumns = [
  "participant_team_id",
  "events_id",
  "weight_id",
  "pool",
  "draw_number",
  "corner",
  "draw_type",
];
const placementFilters = drawFilters.map((field) =>
  field.key === "match_status"
    ? {
        ...field,
        choices: field.choices?.filter((choice) => choice !== "unassigned"),
      }
    : field,
);

/** Browse draw placements and manage standalone rows through their CRUD endpoints. */
export default function DrawPlacements({
  all,
  selection,
}: {
  all: boolean;
  selection?: GroupSelection;
}) {
  const api = useV2Api();
  const [filterValues, setFilterValues] = useState<FilterValues>({
    weight_id: selection?.weightId,
    pool: selection?.pool,
    events_id: selection?.eventId,
    draw_type: selection?.drawType,
  });
  const weightId =
    typeof filterValues.weight_id === "string"
      ? filterValues.weight_id
      : undefined;
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<{ id?: string }>();
  const [details, setDetails] = useState<string>();
  const confirmRemoval = useConfirmRemoval();
  const params: DataTableRequest = {
    limit: all ? pageSize + 1 : pageSize,
    offset: (page - 1) * pageSize,
    filter: listFilters(filterValues),
    columns: [{ column: "draw_number", sortDir: "asc", searchable: false }],
    search: { column: "", value: "" },
  };
  const load: ExportPage<Row> = async (options, signal) =>
    all
      ? { items: await api.resources.draw.all(options, signal) }
      : api.draw.placements(weightId!, options, signal);
  const query = useQuery({
    queryKey: ["draw", all ? "all" : "placements", weightId, params],
    queryFn: ({ signal }) => load(params, signal),
    enabled: all || Boolean(weightId),
    placeholderData: keepPreviousData,
  });
  const remove = useV2Write(api.resources.draw.remove, () => {
    if (page > 1 && query.data?.items.length === 1) setPage(page - 1);
  });
  const rows = (query.data?.items ?? []).slice(0, pageSize);
  return (
    <div className="space-y-3">
      <div className="v2-table-toolbar">
        <FilterDrawer
          title="Placement filters"
          fields={placementFilters}
          value={filterValues}
          onChange={(value) => {
            setFilterValues(value);
            setPage(1);
          }}
        />
        <div className="v2-spacer" />
        <TableExport
          title={all ? "All draw placements" : "Weight placements"}
          columns={placementColumns.map((key) => ({
            key,
            title: fieldLabel(key),
          }))}
          rows={rows}
          params={params}
          load={load}
          disabled={
            (!all && !weightId) ||
            query.isPending ||
            query.isPlaceholderData ||
            query.isError
          }
        />
        <Button icon={<PlusOutlined />} onClick={() => setEditor({})}>
          Add standalone placement
        </Button>
      </div>
      {(query.error || remove.error) && (
        <Alert type="error" message={(query.error ?? remove.error)?.message} />
      )}
      {!all && !weightId ? (
        <Alert
          type="info"
          title="Choose a weight in Filters to see its placements."
        />
      ) : (
        <Table<Row>
          rowKey="id"
          dataSource={rows}
          loading={query.isFetching}
          scroll={{ x: "max-content" }}
          pagination={
            all
              ? false
              : {
                  current: page,
                  pageSize,
                  total: query.data?.total,
                  showSizeChanger: false,
                  onChange: setPage,
                }
          }
          columns={[
            ...placementColumns.map((key) => ({
              title: fieldLabel(key),
              key,
              render: (_: unknown, row: Row) => display(row[key], key),
            })),
            {
              title: "Actions",
              width: 76,
              fixed: "right",
              render: (_, row) => (
                <RowActions
                  disabled={query.isPlaceholderData || remove.isPending}
                  actions={[
                    {
                      key: "details",
                      label: "Details",
                      icon: <EyeOutlined />,
                      run: () => setDetails(row.id),
                    },
                    ...(row.match_schedule_id == null
                      ? [
                          {
                            key: "edit",
                            label: "Edit",
                            icon: <EditOutlined />,
                            run: () => setEditor({ id: row.id }),
                          },
                          {
                            key: "remove",
                            label: "Delete",
                            danger: true,
                            icon: <DeleteOutlined />,
                            run: () => {
                              confirmRemoval("Delete this placement?", () =>
                                remove.mutateAsync(row.id),
                              );
                            },
                          },
                        ]
                      : []),
                  ]}
                />
              ),
            },
          ]}
        />
      )}
      {all && (
        <Space>
          <Button
            disabled={page <= 1 || query.isFetching}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <span>Page {page}</span>
          <Button
            disabled={
              (query.data?.items.length ?? 0) <= pageSize || query.isFetching
            }
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </Space>
      )}
      {editor && (
        <RecordForm
          resource="draw"
          id={editor.id}
          defaults={{
            weight_id: weightId,
            events_id: filterValues.events_id,
            pool: filterValues.pool,
            draw_type: filterValues.draw_type,
          }}
          onClose={() => setEditor(undefined)}
        />
      )}
      {details && (
        <RecordDetails
          resource="draw"
          id={details}
          onClose={() => setDetails(undefined)}
        />
      )}
    </div>
  );
}
