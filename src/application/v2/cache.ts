import type { QueryPrefix, ResourceKey, Write } from "./contracts";

// Hydrated labels, group counts and session revocations can affect other prefixes.
const related: Partial<Record<ResourceKey, readonly QueryPrefix[]>> = {
  events: [
    "contingent",
    "participant_team",
    "participant",
    "draw",
    "match_schedule",
    "winner",
  ],
  category: [
    "weight",
    "participant_team",
    "participant",
    "draw",
    "match_schedule",
  ],
  age_group: [
    "weight",
    "participant_team",
    "participant",
    "draw",
    "match_schedule",
  ],
  weight_class: [
    "weight",
    "participant_team",
    "participant",
    "draw",
    "match_schedule",
  ],
  weight: [
    "participant_team",
    "participant",
    "draw",
    "match_schedule",
    "weight_verification",
  ],
  athletes: ["participant", "draw", "match_schedule"],
  contingent: ["participant_team", "participant", "draw", "winner", "match_schedule"],
  participant_team: [
    "participant",
    "draw",
    "match_schedule",
    "weight_verification",
    "winner",
  ],
  participant: ["draw", "match_schedule"],
  match_schedule_calls: ["match_schedule"],
  users: ["auth", "sessions"],
  roles: ["users", "auth", "sessions"],
  sessions: ["auth"],
};

/** Make the read prefixes affected by a write explicit at the adapter boundary. */
export function writeAction<I, O>(
  prefix: QueryPrefix,
  execute: Write<I, O>["execute"],
  affected: readonly QueryPrefix[] = [],
): Write<I, O> {
  const dependencies = related[prefix as ResourceKey] ?? [];
  return {
    execute,
    invalidates: [
      ...new Set([prefix, ...dependencies, ...affected, "logs" as const]),
    ],
  };
}

/** Business tables that peer synchronization can change on this installation. */
export const synchronizedResources = [
  "events", "category", "age_group", "weight_class", "weight", "athletes", "contingent", "participant_team",
  "participant", "draw", "match_schedule", "match_schedule_calls", "weight_verification", "weight_verification_calls",
  "scores", "final_score", "winner",
] as const satisfies readonly ResourceKey[];

/** Read prefixes to refresh after incoming changes to these entity kinds; unknown kinds are ignored. */
export function prefixesForKinds(kinds: readonly string[]): QueryPrefix[] {
  const prefixes = new Set<QueryPrefix>();
  for (const kind of kinds) {
    const key = synchronizedResources.find(item => item === kind);
    if (!key) continue;
    prefixes.add(key);
    for (const dependency of related[key] ?? []) prefixes.add(dependency);
  }
  return [...prefixes];
}
