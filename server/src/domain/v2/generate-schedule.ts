import type { GenerateScheduleRequest, GenerateScheduleResult } from "@musthida/scoring-entities";
import { ApiError } from "./contracts";

export interface ScheduleMatch {
  id: string;
  group_id: string;
  bracket_number: number;
  qualification: string;
  next_match_schedule_id: string | null;
}

export interface SchedulePool {
  teamCount: number;
  matches: ScheduleMatch[];
}

type ScheduledMatch = GenerateScheduleResult["matches"][number];

/** Validate manual and range arena choices and calculate their numbering lanes. */
function arenaOrder(input: Exclude<GenerateScheduleRequest, { mode: "random" }>, arenaCount: number) {
  const first = input.mode === "range" ? input.first_arena : 1;
  const last = input.mode === "range" ? input.last_arena : arenaCount;
  if (first > last || last > arenaCount)
    throw new ApiError(400, "INVALID_ARENA", "Arena range exceeds the event's arena count.");
  if (input.mode === "manual") {
    const arenas = [...new Set(input.arenas)];
    if (arenas.some((arena) => arena > arenaCount))
      throw new ApiError(400, "INVALID_ARENA", "Selected arenas exceed the event's arena count.");
    return { arenas, stride: arenas.length };
  }

  const stride = last - first + 1;
  const arenas = Array.from({ length: Math.min(stride, input.group_ids.length) }, (_, index) => first + index);
  return { arenas, stride };
}

/** Sample a repeatable arena order with space proportional to the number of bouts. */
function randomizedArenas(arenaCount: number, matchCount: number, seed: number) {
  const count = Math.min(arenaCount, matchCount);
  const swaps = new Map<number, number>();
  return Array.from({ length: count }, (_, index) => {
    // Sample without replacement without allocating an entry for every event arena.
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const other = index + Math.floor(seed / 2 ** 32 * (arenaCount - index));
    const arena = swaps.get(other) ?? other;
    swaps.set(other, swaps.get(index) ?? index);
    return arena + 1;
  });
}

/** Number every bout in a round before advancing and rotate arenas across rounds. */
function planRandomized(
  groups: SchedulePool[], arenaCount: number, firstNumber: number, seed: number,
  depths: Map<string, number>, feeders: Map<string, string[]>,
): GenerateScheduleResult {
  const rounds = new Map<number, ScheduleMatch[]>();
  const pools = [...groups].sort((a, b) => b.teamCount - a.teamCount);
  for (const pool of pools) {
    for (const match of [...pool.matches].sort((a, b) => a.bracket_number - b.bracket_number)) {
      const depth = depths.get(match.id)!;
      const round = rounds.get(depth) ?? [];
      round.push(match);
      rounds.set(depth, round);
    }
  }
  const matchCount = groups.reduce((count, group) => count + group.matches.length, 0);
  const arenas = randomizedArenas(arenaCount, matchCount, seed);
  const waves = new Map<string, number>();
  const matches: ScheduledMatch[] = [];
  const warnings: string[] = [];
  for (const [, round] of [...rounds].sort(([a], [b]) => b - a)) {
    // Feeders belong to earlier rounds, so each bout's earliest start is known here.
    const pending = round.map((match) => ({
      match,
      readyAt: Math.max(-3, ...(feeders.get(match.id) ?? []).map((id) => waves.get(id)!)) + 3,
    }));
    while (pending.length) {
      const wave = Math.floor(matches.length / arenas.length);
      const ready = pending.findIndex(({ readyAt }) => readyAt <= wave);
      // If every bout needs a break, pick the one whose feeder winners have rested longest.
      const index = ready >= 0 ? ready : pending.reduce(
        (best, entry, candidate) => entry.readyAt < pending[best].readyAt ? candidate : best, 0,
      );
      const [{ match, readyAt }] = pending.splice(index, 1);
      const { id, group_id, bracket_number, qualification } = match;
      const arena = arenas[matches.length % arenas.length];
      const schedule_number = firstNumber + matches.length;
      if (readyAt > wave) {
        warnings.push(`Rest break required before schedule #${schedule_number} on Arena ${arena}. Check when its feeder bouts finished before calling the athletes.`);
      }
      waves.set(id, wave);
      matches.push({ id, group_id, bracket_number, qualification, arena, schedule_number });
    }
  }
  return { matches, warnings };
}

/** Order bouts by feeder dependencies, then apply the selected arena policy. */
export function planSchedule(
  input: GenerateScheduleRequest,
  arenaCount: number,
  groups: SchedulePool[],
  firstNumber: number,
): GenerateScheduleResult {
  if (!Number.isSafeInteger(arenaCount) || arenaCount < 1)
    throw new ApiError(400, "INVALID_ARENA", "Set the arena count for this event before generating schedules.");
  const depths = new Map<string, number>();
  const feeders = new Map<string, string[]>();
  for (const { matches: group } of groups) {
    const groupMatches = new Map(group.map((match) => [match.id, match]));
    for (const match of group) {
      let depth = 0;
      for (let next = match.next_match_schedule_id; next; next = groupMatches.get(next)?.next_match_schedule_id ?? null) {
        if (!groupMatches.has(next) || ++depth >= group.length)
          throw new ApiError(409, "INVALID_BRACKET", "A selected pool has invalid feeder links.");
      }
      depths.set(match.id, depth);
      if (match.next_match_schedule_id) {
        const incoming = feeders.get(match.next_match_schedule_id) ?? [];
        incoming.push(match.id);
        feeders.set(match.next_match_schedule_id, incoming);
      }
    }
  }

  if (input.mode === "random")
    return planRandomized(groups, arenaCount, firstNumber, input.seed, depths, feeders);

  const { arenas, stride } = arenaOrder(input, arenaCount);
  const manual = input.mode === "manual";
  const assignments = new Map(manual ? input.assignments.map(({ group_id, arena }) => [group_id, arena]) : []);
  if (manual && (input.assignments.length !== groups.length || assignments.size !== groups.length ||
      groups.some(({ matches: [match] }) => !arenas.includes(assignments.get(match.group_id) ?? 0))))
    throw new ApiError(400, "INVALID_ARENA", "Choose an allowed arena for every selected pool.");

  const matches: ScheduledMatch[] = [];
  const warnings: string[] = [];

  const byArena = new Map<number, ScheduleMatch[]>();
  const ordered = manual ? groups : [...groups].sort((a, b) => b.matches.length - a.matches.length);
  for (const [index, { matches: group }] of ordered.entries()) {
    const arena = manual ? assignments.get(group[0].group_id)! : arenas[index % arenas.length];
    const queue = byArena.get(arena) ?? [];
    queue.push(...group);
    byArena.set(arena, queue);
  }

  for (const [arenaIndex, arena] of arenas.entries()) {
    const queue = byArena.get(arena) ?? [];
    queue.sort((a, b) => depths.get(b.id)! - depths.get(a.id)!);
    const positions = new Map<string, number>();
    for (let position = 0; queue.length; position++) {
      let index = 0;
      if (manual) {
        let firstReady = -1;
        let firstSpaced = -1;
        let preferred = -1;
        for (const [candidate, match] of queue.entries()) {
          const previous = (feeders.get(match.id) ?? []).map((id) => positions.get(id));
          if (previous.some((value) => value === undefined)) continue;
          if (firstReady === -1) firstReady = candidate;
          if (previous.some((value) => position - value! < 3)) continue;
          if (firstSpaced === -1) firstSpaced = candidate;
          if (previous.some((value) => position - value! >= 5)) {
            preferred = candidate;
            break;
          }
        }
        index = preferred >= 0 ? preferred : firstSpaced >= 0 ? firstSpaced : firstReady;
      }
      const [match] = queue.splice(index, 1);
      const schedule_number = firstNumber + arenaIndex + position * stride;
      const gaps = (feeders.get(match.id) ?? []).map((id) => position - positions.get(id)! - 1);
      if (gaps.some((gap) => gap < 2 || (manual && gap > 4)))
        warnings.push(`Arena ${arena}, schedule #${schedule_number}: ${gaps.join(" and ")} intervening bouts since its feeders.`);
      positions.set(match.id, position);
      matches.push({
        id: match.id, group_id: match.group_id, bracket_number: match.bracket_number,
        qualification: match.qualification, arena, schedule_number,
      });
    }
  }
  return { matches: matches.sort((a, b) => a.schedule_number - b.schedule_number), warnings };
}
