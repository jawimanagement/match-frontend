import type {
  DataTableRequest,
  DataTableResponse,
  ReadRepository,
  WriteRepository,
} from "@musthida/scoring-entities";
import type { Entity } from "../../domain/v2/contracts";

interface QueryPort {
  all(query: DataTableRequest): Promise<Entity[]>;
  list(query: DataTableRequest): Promise<DataTableResponse<Entity>>;
}

export type EntityPort = WriteRepository<Entity> &
  ReadRepository<Entity> &
  QueryPort;

interface EntityWrite {
  operation: "create" | "update";
  id: string;
}

interface RecordMetadata {
  actorId: string;
  timestamp: number;
  columns: readonly string[];
  creationTimestamp: "iso" | "epoch";
}

/** Add server-owned metadata to validated input before persisting the record. */
export function writeEntity(
  repository: Pick<EntityPort, "save" | "update">,
  input: Record<string, unknown>,
  { operation, id }: EntityWrite,
  { actorId, timestamp, columns, creationTimestamp }: RecordMetadata,
) {
  const row: Entity = { ...input, id };

  if (operation === "create") {
    if (columns.includes("created_at")) {
      row.created_at =
        creationTimestamp === "iso"
          ? new Date(timestamp).toISOString()
          : timestamp;
    }
    if (columns.includes("created_by")) row.created_by = actorId;
  }
  if (columns.includes("updated_at")) row.updated_at = timestamp;
  if (columns.includes("updated_by")) row.updated_by = actorId;

  return operation === "create" ? repository.save(row) : repository.update(row);
}
