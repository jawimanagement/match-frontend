import { EyeOutlined } from "@ant-design/icons";
import { useRef, useState } from "react";
import { Alert, Button, Input, Table, Tag } from "antd";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type {
  DataTableRequest,
  DrawGroupSummary,
} from "@/application/v2/contracts";
import { V2GlobalHelper } from "@/shared/lib/helpers";
import { useV2Api } from "./queries";
import GenerateScheduleForm from "./GenerateScheduleForm";
import FilterDrawer from "./FilterDrawer";
import { drawFilters, listFilters, type FilterValues } from "./filters";
import TableExport from "./TableExport";
import RowActions from "./RowActions";
import type { ExportColumn } from "./export-files";
import { V2_DEFAULT_DATATABLE_PAGESIZE } from "@/shared/lib/constants";

const pageSize = V2_DEFAULT_DATATABLE_PAGESIZE;

const helpers = new V2GlobalHelper();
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

/** List saved knockout brackets and open a selected group by its stable ID. */
export default function DrawGroups({
  bracketHref,
}: {
  bracketHref: (id: string) => string;
}) {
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
