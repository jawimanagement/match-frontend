/* eslint-disable @typescript-eslint/no-unused-vars */
import { Alert, Tag, Descriptions, Drawer, Flex, Spin } from "antd";
import { useQuery } from "@tanstack/react-query";
import type { ResourceKey } from "@/application/v2/contracts";
import { useV2Api } from "./queries";
import { display, fieldLabel, views } from "./resources";
import { V2GlobalHelper } from "@/shared/lib/helpers";
import {
  CheckCircleFilled,
  ClockCircleFilled,
  FireFilled,
} from "@ant-design/icons";

/** Load the full current record and show its readable fields. */
export default function RecordDetails({
  resource,
  id,
  onClose,
}: {
  resource: ResourceKey;
  id: string;
  onClose: () => void;
}) {
  const helpers = new V2GlobalHelper();
  const api = useV2Api();
  const query = useQuery({
    queryKey: [resource, "detail", id],
    queryFn: ({ signal }) => api.resources[resource].detail(id, signal),
  });

  const show = (key: string, value: unknown) => {
    if (value && typeof value === "object") {
      if (["roles_info", "contingent_info"].includes(key)) {
        const rolesName = helpers.pick(
          value as Record<string, unknown>,
          "name",
        ) as string;
        return rolesName.toUpperCase();
      }

      if (["weight", "weight_info"].includes(key)) {
        return <Tag>{display(value, "category_info")}</Tag>;
      }

      return (
        <pre className="whitespace-pre-wrap break-all text-xs">
          {JSON.stringify(value, null, 2)}
        </pre>
      );
    }

    if (key === "next_corner" && resource === "match_schedule" && value) {
      const corner = String(value) as "red" | "blue";
      return <Tag color={corner}>{String(value).toUpperCase()}</Tag>;
    }

    if (
      [
        "pool",
        "qualification",
        "category_info",
        "weight",
        "round",
        "schedule_type",
        "category",
        "arena",
      ].includes(key)
    )
      return <Tag color="default">{display(value, key)}</Tag>;

    const label = display(value, key);
    if (["status", "winner_status"].includes(key))
      return (
        <Tag
          className="!flex !flex-row !items-center !justify-center uppercase w-fit"
          color={
            ["valid", "finished", "success", "winner"].includes(label)
              ? "green"
              : ["running"].includes(label)
                ? "blue"
                : ["failed", "overweight", "underweight"].includes(label)
                  ? "red"
                  : "default"
          }
        >
          {["running"].includes(label) && (
            <FireFilled className="!animate-pulse !text-orange-500 !rounded-full !mr-2" />
          )}

          {["pending"].includes(label) && (
            <ClockCircleFilled className="!text-muted !rounded-full !mr-2" />
          )}

          {["finished"].includes(label) && (
            <CheckCircleFilled className="!text-muted !rounded-full !mr-2" />
          )}

          {label}
        </Tag>
      );

    return display(value, key);
  };

  return (
    <Drawer
      open
      title={views[resource].label + " · Details"}
      onClose={onClose}
      size="large"
    >
      {query.isPending ? (
        <Flex className="h-full items-center justify-center">
          <Spin />
        </Flex>
      ) : query.isError ? (
        <Alert type="error" message={query.error.message} />
      ) : (
        <Descriptions
          column={1}
          bordered
          size="small"
          items={Object.entries(query.data)
            .filter(
              ([k, _]) =>
                ![
                  "id",
                  // "created_at",
                  "updated_at",
                  "created_by",
                  "updated_by",
                  "increment",
                  "reference_value",
                  "events_id",
                  "weight_id",
                  "next_match_schedule_id",
                  "category_id",
                  "contingent_id",
                  "athletes_id",
                  "participants_id",
                  "participant_team_id",
                  "match_schedule_id",
                  "roles_id",
                  "athletes_info",
                  "participant_team_info",
                  "red_corner",
                  "blue_corner",
                ].includes(k),
            )
            .map(([key, value]) => ({
              key,
              label: fieldLabel(key),
              children: show(key, value),
            }))}
        />
      )}
    </Drawer>
  );
}
