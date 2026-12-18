import type {
  DataTableResponse,
  ReadRepository,
  WriteRepository,
  MatchScheduleRepository,
  DataTableRequest,
} from "@musthida/scoring-entities";
import type { Entity } from "../../domain/v2/contracts";

// Each use case receives only the repository methods it needs.
export type CreatePort<T> = Pick<WriteRepository<T>, "save">;
export type UpdatePort<T> = Pick<WriteRepository<T>, "update">;
export type DeletePort<T> = Pick<WriteRepository<T>, "delete">;
export type DetailPort<T> = Pick<ReadRepository<T>, "getById">;
export type MatchScheduleWritePort = Pick<
  MatchScheduleRepository,
  "save" | "update" | "delete"
>;
export interface QueryPort<T> {
  /** Read a bounded collection without counting every matching row. */
  all(query: DataTableRequest): Promise<T[]>;
  /** Read a page and the total required by a datatable. */
  list(query: DataTableRequest): Promise<DataTableResponse<T>>;
}

export class CreateEntity<T> {
  /** Require only the create method from the package write contract. */
  constructor(private readonly repo: CreatePort<T>) {}
  /** Persist one validated new entity through its audited adapter. */
  execute(input: T) {
    return this.repo.save(input);
  }
}

export class UpdateEntity<T> {
  /** Require only the update method from the package write contract. */
  constructor(private readonly repo: UpdatePort<T>) {}
  /** Apply the editable fields to the identified entity. */
  execute(input: T) {
    return this.repo.update(input);
  }
}

export class DeleteEntity<T> {
  /** Require only the delete method from the package write contract. */
  constructor(private readonly repo: DeletePort<T>) {}
  /** Delete by ID through the adapter's transaction and relationship checks. */
  execute(id: string) {
    return this.repo.delete(id);
  }
}

export class GetEntity<T> {
  /** Require only the detail method from the package read contract. */
  constructor(private readonly repo: DetailPort<T>) {}
  /** Read the entity visible to the adapter's current actor, if present. */
  execute(id: string) {
    return this.repo.getById(id);
  }
}

export class GetAllEntities<T> {
  /** Require the collection query without a datatable count. */
  constructor(private readonly repo: Pick<QueryPort<T>, "all">) {}
  /** Fetch one bounded collection page. */
  execute(query: DataTableRequest) {
    return this.repo.all(query);
  }
}

export class ListEntities<T> {
  /** Require the datatable query without unrelated write or detail methods. */
  constructor(private readonly repo: Pick<QueryPort<T>, "list">) {}
  /** Fetch the datatable page and matching total. */
  execute(query: DataTableRequest) {
    return this.repo.list(query);
  }
}
export type EntityPort = WriteRepository<Entity> &
  ReadRepository<Entity> &
  QueryPort<Entity>;
/** Compose independent CRUD use cases around one actor-scoped adapter. */
export function entityUseCases(repo: EntityPort) {
  return {
    create: new CreateEntity(repo),
    update: new UpdateEntity(repo),
    remove: new DeleteEntity(repo),
    detail: new GetEntity(repo),
    all: new GetAllEntities(repo),
    list: new ListEntities(repo),
  };
}
