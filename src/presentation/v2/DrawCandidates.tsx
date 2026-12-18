import { useState } from "react";
import { Alert, Button, Input, Table, Tag } from "antd";
import { ApartmentOutlined } from "@ant-design/icons";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type {
  DrawCandidate,
  DrawGroupResult,
  DataTableRequest,
} from "@/application/v2/contracts";
import { maxDrawTeams } from "@/application/v2/draw-bracket";
import DrawBracketForm from "./DrawBracketForm";
import { drawParticipantNames } from "./draw-display";
import FilterDrawer from "./FilterDrawer";
import {
  drawCandidateFilters,
  listFilters,
  type FilterValues,
} from "./filters";
import { useV2Api } from "./queries";
// import { display } from "./resources";
import TableExport from "./TableExport";
import type { ExportColumn } from "./export-files";
import { V2_DEFAULT_DATATABLE_PAGESIZE } from "@/shared/lib/constants";

const pageSize = V2_DEFAULT_DATATABLE_PAGESIZE;
const exportColumns: ExportColumn<DrawCandidate>[] = [
  {
    key: "participants",
    title: "Participants",
    format: (_, row) => drawParticipantNames(row),
  },
  { key: "contingent", title: "Contingent" },
  { key: "category", title: "Category" },
  { key: "gender", title: "Gender" },
  {
    key: "valid",
    title: "Eligibility",
    format: (value: unknown) => (value ? "Valid" : "Invalid"),
  },
  {
    key: "drawed",
    title: "Draw status",
    format: (value: unknown) => (value ? "Drawn" : "Undrawn"),
  },
];

/** Select valid undrawn teams from one event and weight across table pages. */
export default function DrawCandidates({
  bracketHref,
}: {
  bracketHref: (id: string) => string;
}) {
  const api = useV2Api();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterValues>({});
  const [selected, setSelected] = useState<DrawCandidate[]>([]);
  const [size, setSize] = useState(pageSize);
  const [draftTeams, setDraftTeams] = useState<DrawCandidate[]>();
  const [saved, setSaved] = useState<DrawGroupResult[]>();
  const [scope] = selected;
  const params: DataTableRequest = {
    limit: size,
    offset: (page - 1) * size,
    columns: [{ column: "name", sortDir: "asc", searchable: false }],
    search: { column: "", value: search },
    filter: listFilters(filters),
  };
  const query = useQuery({
    queryKey: ["draw", "candidates", params],
    queryFn: ({ signal }) => api.draw.candidates(params, signal),
    placeholderData: keepPreviousData,
  });

  /** Keep the retained selections valid when changing the explicit draw scope. */
  function applyFilters(next: FilterValues) {
    if (
      scope &&
      ((next.event_id && next.event_id !== scope.event_id) ||
        (next.weight_id && next.weight_id !== scope.weight_id))
    )
      setSelected([]);
    setFilters(next);
    setPage(1);
  }

  /** Give each disabled checkbox the reason its team cannot be selected. */
  function disabledReason(row: DrawCandidate) {
    if (query.isPlaceholderData) return "Wait for the current page to load";
    if (row.drawed) return "This team is already drawn";
    if (!row.valid) return "This team is ineligible";
    if (
      scope &&
      (row.event_id !== scope.event_id || row.weight_id !== scope.weight_id)
    )
      return "Choose teams from the same event and weight";
    if (
      selected.length >= maxDrawTeams &&
      !selected.some(({ id }) => id === row.id)
    )
      return `A bracket can include at most ${maxDrawTeams} teams`;
    return undefined;
  }

  return (
    <section className="space-y-3" aria-labelledby="draw-candidates-heading">
      <h2 id="draw-candidates-heading" className="text-lg font-semibold">
        Draw candidates
      </h2>
      <div className="v2-table-toolbar">
        <Input.Search
          className="v2-toolbar-search"
          allowClear
          placeholder="Search participants or contingent"
          onSearch={(value) => {
            setSearch(value.trim());
            setPage(1);
          }}
        />
        <FilterDrawer
          title="Draw candidate filters"
          fields={drawCandidateFilters}
          value={filters}
          onChange={applyFilters}
        />
        <div className="v2-spacer" />
        <TableExport
          title="Draw candidates"
          columns={exportColumns}
          params={params}
          rows={query.data?.items ?? []}
          load={api.draw.candidates}
          disabled={query.isPending || query.isPlaceholderData || query.isError}
        />
        <Button disabled={!selected.length} onClick={() => setSelected([])}>
          Clear selection
        </Button>
        <Button
          type="primary"
          icon={<ApartmentOutlined />}
          disabled={selected.length < 2}
          onClick={() => {
            setSaved(undefined);
            setDraftTeams(selected);
          }}
        >
          Draw selected teams
        </Button>
      </div>
      <p aria-live="polite">
        {selected.length
          ? `${selected.length} selected · ${scope.category}`
          : "Select at least two valid, undrawn teams from the same event and weight."}
      </p>
      {query.error && <Alert type="error" title={query.error.message} />}
      {saved && (
        <Alert
          type="success"
          showIcon
          title={
            saved.length === 1
              ? `Pool ${saved[0].pool} saved`
              : `${saved.length} brackets saved · Pools ${saved[0].pool}–${saved.at(-1)?.pool}`
          }
          description={
            saved.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {saved.map(({ id, pool }) => (
                  <Button
                    key={id}
                    href={bracketHref(id)}
                    target="_blank"
                    rel="noopener"
                  >
                    Pool {pool}
                  </Button>
                ))}
              </div>
            )
          }
          action={
            saved.length === 1 && (
              <Button
                href={bracketHref(saved[0].id)}
                target="_blank"
                rel="noopener"
              >
                Open bracket
              </Button>
            )
          }
        />
      )}
      <Table<DrawCandidate>
        rowKey="id"
        size="middle"
        loading={query.isFetching}
        scroll={{ x: "max-content" }}
        dataSource={query.data?.items ?? []}
        rowSelection={{
          selectedRowKeys: selected.map(({ id }) => id),
          hideSelectAll: false,
          getCheckboxProps: (row) => {
            const reason = disabledReason(row);
            return {
              disabled: Boolean(reason),
              title: reason,
              "aria-label": `Select ${drawParticipantNames(row) || row.contingent}`,
            };
          },
          onSelect: (row, checked) =>
            setSelected((current) =>
              checked
                ? [...current, row]
                : current.filter(({ id }) => id !== row.id),
            ),
          onChange(selectedRowKeys, rows) {
            setSelected(rows);
          },
        }}
        pagination={{
          current: page,
          pageSize: size,
          total: query.data?.total,
          showSizeChanger: true,
          onChange: (page, size) => {
            setPage(page);
            setSize(size);
          },
          pageSizeOptions: [10, 20, 50, 100, 250, 350, 500],
        }}
        columns={[
          {
            title: "Participants",
            key: "participants",
            render: (_, row) => drawParticipantNames(row) || "—",
          },
          {
            title: "Contingent",
            dataIndex: "contingent",
            render: (value: string) => value.toUpperCase(),
          },
          {
            title: "Category",
            dataIndex: "category",
            render: (value: string) => <Tag>{value.toUpperCase()}</Tag>,
          },
          {
            title: "Eligibility",
            dataIndex: "valid",
            render: (valid) => (
              <Tag color={valid ? "green" : "red"}>
                {valid ? "Valid" : "Invalid"}
              </Tag>
            ),
          },
          {
            title: "Draw status",
            dataIndex: "drawed",
            render: (drawed) => (
              <Tag color={drawed ? "blue" : undefined}>
                {drawed ? "Drawn" : "Undrawn"}
              </Tag>
            ),
          },
        ]}
      />
      {draftTeams && (
        <DrawBracketForm
          teams={draftTeams}
          bracketHref={bracketHref}
          onClose={() => setDraftTeams(undefined)}
          onSaved={(result) => {
            setSelected([]);
            setDraftTeams(undefined);
            setSaved(result);
          }}
        />
      )}
    </section>
  );
}
