import { resourceKeys, type ResourceKey } from "./contracts";

/** Workspace pages include entity screens and dedicated configuration pages. */
export type WorkspaceSection = ResourceKey | "log_service";

export const workspaceSections: readonly WorkspaceSection[] = [...resourceKeys, "log_service"];
