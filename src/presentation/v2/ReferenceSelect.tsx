import { useState } from "react";
import { Button, Select } from "antd";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { DataTableRequest, ResourceKey } from "@/application/v2/contracts";
import { useV2Api } from "./queries";
import { optionLabel, queryColumns, views } from "./resources";

interface Props {
  id?: string;
  resource: ResourceKey;
  value?: string;
  onChange?: (value?: string) => void;
  filters?: DataTableRequest["filter"];
  disabled?: boolean;
  placeholder?: string;
}

/** Fetch a bounded set of relation choices and resolve an existing selection by ID. */
export default function ReferenceSelect({
  id,
  resource,
  value,
  onChange,
  filters,
  disabled,
  placeholder,
}: Props) {
  const api = useV2Api();
  const [search, setSearch] = useState("");
  const columns = queryColumns(views[resource].columns);
  const canSearch = columns.some(({ searchable }) => searchable);
  const params: DataTableRequest = {
    limit: 25,
    offset: 0,
    filter: filters,
    columns,
    search: { column: "", value: canSearch ? search.trim() : "" },
  };
  const page = useInfiniteQuery({
    queryKey: [resource, "options", params],
    queryFn: ({ signal, pageParam }) =>
      api.resources[resource].all({ ...params, offset: pageParam }, signal),
    initialPageParam: 0,
    getNextPageParam: (rows, pages) =>
      rows.length === params.limit ? pages.length * params.limit : undefined,
    enabled: !disabled,
  });
  const choices = page.data?.pages.flat() ?? [];
  const current = useQuery({
    queryKey: [resource, "detail", value],
    queryFn: ({ signal }) => api.resources[resource].detail(value!, signal),
    enabled:
      !disabled && Boolean(value) && !choices.some((row) => row.id === value),
  });
  const options = choices.map((row) => ({
    value: row.id,
    label: optionLabel(row),
  }));
  if (value && !options.some((option) => option.value === value)) {
    options.push({
      value,
      label: current.data ? optionLabel(current.data) : value,
    });
  }
  // A known ID remains usable when a relation has more than one page of options.
  if (
    /^[A-Za-z0-9]{26}$/.test(search) &&
    !options.some((option) => option.value === search)
  ) {
    options.push({ value: search, label: search });
  }
  return (
    <Select
      id={id}
      value={value ?? undefined}
      onChange={onChange}
      disabled={disabled}
      allowClear
      showSearch={{
        onSearch: setSearch,
        filterOption: canSearch
          ? false
          : (input, option) =>
              String(option?.label ?? "")
                .toLowerCase()
                .includes(input.toLowerCase()),
      }}
      placeholder={
        placeholder ??
        (canSearch ? "Search or paste an ID" : "Select or paste an ID")
      }
      options={options}
      loading={page.isFetching}
      status={page.isError ? "error" : undefined}
      notFoundContent={
        page.isError ? page.error.message : "No matching records"
      }
      popupRender={(menu) => (
        <>
          {menu}
          {page.hasNextPage && (
            <Button
              type="text"
              block
              loading={page.isFetchingNextPage}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => void page.fetchNextPage()}
            >
              Load more choices
            </Button>
          )}
        </>
      )}
      style={{ width: "100%" }}
    />
  );
}
