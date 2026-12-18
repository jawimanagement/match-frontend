import { useEffect, useRef, useState } from "react";
import { App, Button, Dropdown } from "antd";
import {
  // DownloadOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  FileTextOutlined,
  ShareAltOutlined,
} from "@ant-design/icons";
import type { DataTableRequest } from "@/application/v2/contracts";
import {
  collectExportRows,
  type ExportPage,
} from "@/application/v2/table-export";
import {
  exportTable,
  type ExportColumn,
  type ExportFormat,
} from "./export-files";

const formats = [
  {
    key: "xlsx",
    label: "Excel",
    icon: <FileExcelOutlined className="!text-green-500/80" />,
  },
  {
    key: "csv",
    label: "CSV",
    icon: <FileTextOutlined className="!text-blue-500/80" />,
  },
  {
    key: "pdf",
    label: "PDF",
    icon: <FilePdfOutlined className="!text-red-500/80" />,
  },
];

/** Offer page and full filtered exports using the table's own column formatting. */
export default function TableExport<T>({
  title,
  columns,
  rows,
  params,
  load,
  disabled,
}: {
  title: string;
  columns: ExportColumn<T>[];
  rows: T[];
  params: DataTableRequest;
  load: ExportPage<T>;
  disabled?: boolean;
}) {
  const { message } = App.useApp();
  const active = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => () => active.current?.abort(), []);

  async function run(key: string) {
    if (active.current) return;
    const [scope, format] = key.split(":") as ["page" | "all", ExportFormat];
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    try {
      const records =
        scope === "page"
          ? rows
          : await collectExportRows(load, params, controller.signal);
      if (!records.length) {
        void message.info("There are no matching rows to export.");
        return;
      }
      const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/-$/, "");
      await exportTable(
        format,
        slug + "-" + scope,
        title,
        columns,
        records,
        controller.signal,
      );
    } catch (error) {
      if (!controller.signal.aborted)
        void message.error(
          error instanceof Error ? error.message : "Export failed",
        );
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <Dropdown
      trigger={["click"]}
      disabled={disabled || busy}
      menu={{
        triggerSubMenuAction: "click",
        onClick: ({ key }) => void run(key),
        items: (["page", "all"] as const).map((scope) => ({
          key: scope,
          label: scope === "page" ? "Current page" : "All filtered rows",
          children: formats.map((format) => ({
            ...format,
            key: scope + ":" + format.key,
          })),
        })),
      }}
    >
      <Button
        icon={<ShareAltOutlined />}
        aria-label="Export table"
        loading={busy}
        disabled={disabled}
      >
        Export
      </Button>
    </Dropdown>
  );
}
