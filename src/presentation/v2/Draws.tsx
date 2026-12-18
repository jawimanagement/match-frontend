import { useRef, useState } from "react";
import { Alert, Button, Input, Space, Table, Tag } from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import type {
  DrawGroupSummary,
  DataTableRequest,
  Row,
} from "@/application/v2/contracts";
import { useV2Api, useV2Write } from "./queries";
import GenerateScheduleForm from "./GenerateScheduleForm";
import DrawCandidates from "./DrawCandidates";
import SavedDrawBracket from "./DrawBracketView";
import RecordForm from "./RecordForm";
import RecordDetails from "./RecordDetails";
import { display, fieldLabel } from "./resources";
import FilterDrawer from "./FilterDrawer";
import { drawFilters, listFilters, type FilterValues } from "./filters";
import RowActions, { useConfirmRemoval } from "./RowActions";
import TableExport from "./TableExport";
import type { ExportColumn } from "./export-files";
import type { ExportPage } from "@/application/v2/table-export";
import { V2GlobalHelper } from "@/shared/lib/helpers";
import { V2_DEFAULT_DATATABLE_PAGESIZE } from "@/shared/lib/constants";

const helpers = new V2GlobalHelper();

const pageSize = V2_DEFAULT_DATATABLE_PAGESIZE;
interface GroupSelection {
  weightId: string;
  pool?: number;
  eventId?: string;
  drawType?: string;
}
const groupColumns: ExportColumn<DrawGroupSummary>[] = [
  { key: "category", title: "Category" },
  { key: "pool", title: "Pool" },
  {
    key: "drawed",
    title: "Drawn at",
    format: (value: number) => helpers.unixToDateTime(value),
  },
  { key: "team_count", title: "Team count" },
];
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

/** List saved knockout brackets and open a selected group by its stable ID. */
function DrawGroups({ bracketHref }: { bracketHref: (id: string) => string }) {
  const api = useV2Api();
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(pageSize);
  const [filterValues, setFilterValues] = useState<FilterValues>({});
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{
    column: "pool" | "team_count";
    sortDir: "asc" | "desc";
  }>();
  const [selected, setSelected] = useState<DrawGroupSummary[]>([]);
  const [generation, setGeneration] = useState<{
    eventId: string;
    arenaCount: number;
    groups: DrawGroupSummary[];
  }>();
  const [checking, setChecking] = useState(false);
  const [scheduleError, setScheduleError] = useState<string>();
  const eventId =
    typeof filterValues.events_id === "string"
      ? filterValues.events_id
      : undefined;
  const selectionEvent = useRef(eventId);
  const order = sort ?? { column: "drawed" as const, sortDir: "desc" as const };
  const params: DataTableRequest = {
    limit: size,
    offset: (page - 1) * size,
    columns: [{ ...order, searchable: false }],
    search: { column: "", value: search },
    filter: listFilters({
      ...filterValues,
      draw_type: "match",
      has_bracket: true,
    }),
  };
  const query = useQuery({
    queryKey: ["draw", "groups", params],
    queryFn: ({ signal }) => api.draw.groups(params, signal),
    placeholderData: keepPreviousData,
  });

  /** Check the latest event configuration and snapshot the selection in table order. */
  async function openGeneration() {
    if (!eventId || !selected.length) return;
    setChecking(true);
    setScheduleError(undefined);
    try {
      const event = await api.resources.events.detail(eventId);
      if (selectionEvent.current !== eventId) return;
      const arenaCount = event.arena;
      if (
        typeof arenaCount !== "number" ||
        !Number.isInteger(arenaCount) ||
        arenaCount < 1
      ) {
        setScheduleError(
          "Set the arena count for this event before generating schedules.",
        );
        return;
      }
      const groups = [...selected].sort(
        (a, b) =>
          (a[order.column] - b[order.column]) *
            (order.sortDir === "asc" ? 1 : -1) || a.id.localeCompare(b.id),
      );
      setGeneration({ eventId, arenaCount, groups });
    } catch (error) {
      if (selectionEvent.current === eventId)
        setScheduleError((error as Error).message);
    } finally {
      setChecking(false);
    }
  }

  return (
    <section className="space-y-3" aria-labelledby="draw-groups-heading">
      <h2 id="draw-groups-heading" className="text-lg font-semibold">
        Saved draw groups
      </h2>
      <div className="v2-table-toolbar">
        <Input.Search
          className="v2-toolbar-search"
          allowClear
          placeholder="Search category or class"
          onSearch={(value) => {
            setSearch(value.trim());
            setPage(1);
          }}
        />
        <FilterDrawer
          title="Draw group filters"
          fields={drawFilters.filter(({ key }) => key !== "draw_type")}
          value={filterValues}
          onChange={(value) => {
            const nextEvent =
              typeof value.events_id === "string" ? value.events_id : undefined;
            if (nextEvent !== eventId) {
              selectionEvent.current = nextEvent;
              setSelected([]);
              setScheduleError(undefined);
            }
            setFilterValues(value);
            setPage(1);
          }}
        />
        <div className="v2-spacer" />
        <Button
          type="primary"
          disabled={!eventId || !selected.length || query.isPlaceholderData}
          loading={checking}
          onClick={openGeneration}
        >
          Generate schedule{selected.length ? ` (${selected.length})` : ""}
        </Button>
        <TableExport
          title="Saved draw groups"
          columns={groupColumns}
          rows={query.data?.items ?? []}
          params={params}
          load={api.draw.groups}
          disabled={query.isPending || query.isPlaceholderData || query.isError}
        />
      </div>
      {!eventId && (
        <Alert
          type="info"
          title="Choose an event in Filters to select pools for scheduling."
        />
      )}
      {(scheduleError || query.error) && (
        <Alert type="error" title={scheduleError ?? query.error?.message} />
      )}
      <Table<DrawGroupSummary>
        rowKey="id"
        rowSelection={{
          preserveSelectedRowKeys: true,
          selectedRowKeys: selected.map(({ id }) => id),
          getCheckboxProps: (row) => ({
            disabled:
              !eventId ||
              checking ||
              query.isPlaceholderData ||
              (selected.length >= 100 &&
                !selected.some(({ id }) => id === row.id)),
          }),
          onChange: (_, rows) => {
            if (rows.length > 100)
              setScheduleError("Select up to 100 pools per generation.");
            else setScheduleError(undefined);
            setSelected(rows.slice(0, 100));
          },
        }}
        onChange={(_, __, sorter, extra) => {
          if (extra.action !== "sort") return;
          const active = Array.isArray(sorter) ? sorter[0] : sorter;
          const column = active?.field;
          setSort(
            active?.order && (column === "pool" || column === "team_count")
              ? { column, sortDir: active.order === "ascend" ? "asc" : "desc" }
              : undefined,
          );
          setPage(1);
        }}
        size="middle"
        dataSource={query.data?.items ?? []}
        loading={query.isFetching}
        scroll={{ x: "max-content" }}
        pagination={{
          current: page,
          pageSize: size,
          total: query.data?.total,
          showSizeChanger: true,
          onChange: (page, size) => {
            setPage(page);
            setSize(size);
          },
          pageSizeOptions: [10, 15, 20, 25, 30, 50, 100, 250, 350, 500],
        }}
        columns={[
          {
            title: "Category",
            dataIndex: "category",
            render: (value: string) => <Tag>{value.toUpperCase()}</Tag>,
          },
          {
            title: "Pool",
            dataIndex: "pool",
            sorter: true,
            sortOrder:
              sort?.column === "pool"
                ? sort.sortDir === "asc"
                  ? "ascend"
                  : "descend"
                : null,
          },
          {
            title: "Drawn at",
            dataIndex: "drawed",
            render: (value: number) => (
              <Tag>{helpers.unixToDateTime(value)}</Tag>
            ),
          },
          {
            title: "Team count",
            dataIndex: "team_count",
            sorter: true,
            sortOrder:
              sort?.column === "team_count"
                ? sort.sortDir === "asc"
                  ? "ascend"
                  : "descend"
                : null,
          },
          {
            title: "Scheduling",
            render: (_, { match_count, scheduled_match_count }) => {
              if (!scheduled_match_count)
                return <Tag color={"gold"}>Not generated</Tag>;
              return scheduled_match_count === match_count
                ? `${match_count} matches`
                : `${scheduled_match_count} of ${match_count}`;
            },
          },
          {
            title: "Actions",
            width: 76,
            fixed: "right",
            render: (_, row) => (
              <RowActions
                disabled={query.isPlaceholderData}
                actions={[
                  {
                    key: "bracket",
                    label: "Open bracket",
                    icon: <EyeOutlined />,
                    run: () => {
                      window.open(bracketHref(row.id), "_blank", "noopener");
                    },
                  },
                ]}
              />
            ),
          },
        ]}
      />
      {generation && (
        <GenerateScheduleForm
          {...generation}
          onClose={() => setGeneration(undefined)}
          onSaved={() => {
            setSelected([]);
            setGeneration(undefined);
          }}
        />
      )}
    </section>
  );
}

/** Browse draw placements and manage standalone rows through their CRUD endpoints. */
function Placements({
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

/** Route draw tables, saved bracket links, and standalone placement tools. */
export default function Draws() {
  const [params, setParams] = useSearchParams();
  const id = params.get("id");
  const view = params.get("view");
  const weight = params.get("weight");
  const pool = Number(params.get("pool"));

  /** Keep the current deployment path when opening a bracket in another tab. */
  function bracketHref(groupId: string) {
    const url = new URL(window.location.pathname, window.location.origin);
    url.search = new URLSearchParams({
      section: "draw",
      id: groupId,
    }).toString();
    return url.href;
  }

  if (id) return <SavedDrawBracket id={id} backHref="?section=draw" />;
  if (view === "placements")
    return (
      <div className="space-y-4">
        <Button onClick={() => setParams({ section: "draw" })}>
          Back to draws
        </Button>
        <Placements
          key={params.toString()}
          all={!weight}
          selection={
            weight
              ? {
                  weightId: weight,
                  pool: Number.isInteger(pool) && pool > 0 ? pool : undefined,
                  eventId: params.get("event") ?? undefined,
                  drawType: "match",
                }
              : undefined
          }
        />
      </div>
    );

  return (
    <div className="space-y-8">
      <Button
        onClick={() => setParams({ section: "draw", view: "placements" })}
      >
        Placement records
      </Button>
      <DrawCandidates bracketHref={bracketHref} />
      <DrawGroups bracketHref={bracketHref} />
    </div>
  );
}
