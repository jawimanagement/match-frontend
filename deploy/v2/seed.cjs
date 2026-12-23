const { ulid } = require("ulid");
const db = require("../dist/infrastructure/database/knexPostgresDB").default;

const eventKey = "scoring-v2-demo-1000";
const target = 1000;
const categories = [
  ["tanding", "Tanding", 1],
  ["ganda", "Ganda", 2],
  ["regu", "Regu", 3],
  ["jurus_baku", "Jurus Baku", 1],
  ["solo_kreatif", "Solo Kreatif", 1],
  ["tunggal", "Tunggal", 1],
];
const classes = [
  ["A", 45, 50],
  ["B", 50, 55],
  ["C", 55, 60],
  ["D", 60, 65],
];

async function seed(trx) {
  await trx.raw("SELECT pg_advisory_xact_lock(?)", [684261935]);
  const existing = await trx("events").where({ external_id: eventKey }).first("id");
  if (existing) return summarize(trx, existing.id);

  const eventId = ulid();
  await trx("events").insert({
    id: eventId,
    external_id: eventKey,
    name: "V2 Demo Championship",
    arena: 8,
  });

  const categoryRows = categories.map(([code, name, teamSize]) => ({
    id: ulid(),
    external_id: `v2-demo-${code}`,
    code,
    name,
    min_athlete: teamSize,
    max_athlete: teamSize,
  }));
  const ageRows = [
    { id: ulid(), external_id: "v2-demo-junior", name: "Junior", min_age: 15, max_age: 17 },
    { id: ulid(), external_id: "v2-demo-senior", name: "Senior", min_age: 18, max_age: 35 },
  ];
  const classRows = classes.map(([code]) => ({
    id: ulid(),
    external_id: `v2-demo-class-${code.toLowerCase()}`,
    name: `Class ${code}`,
  }));
  const contingents = Array.from({ length: 12 }, (_, index) => ({
    id: ulid(),
    events_id: eventId,
    external_id: `v2-demo-club-${index + 1}`,
    name: `Demo Club ${index + 1}`,
  }));

  await trx("category").insert(categoryRows);
  await trx("age_group").insert(ageRows);
  await trx("weight_class").insert(classRows);
  await trx("contingent").insert(contingents);

  const divisions = [];
  for (const category of categoryRows) {
    for (const age of ageRows) {
      for (const gender of [1, 2]) {
        for (const [index, weightClass] of classRows.entries()) {
          const [, lower, upper] = classes[index];
          divisions.push({
            teamSize: category.min_athlete,
            weight: {
              id: ulid(),
              external_id: `${category.external_id}-${age.name.toLowerCase()}-${gender}-${index + 1}`,
              category_id: category.id,
              age_group_id: age.id,
              weight_class_id: weightClass.id,
              gender,
              min_weight: category.code === "tanding" ? lower : null,
              max_weight: category.code === "tanding" ? upper : null,
            },
          });
        }
      }
    }
  }
  await trx("weight").insert(divisions.map(({ weight }) => weight));

  const teams = [];
  const athletes = [];
  const participants = [];
  while (participants.length < target) {
    for (const { weight, teamSize } of divisions) {
      if (participants.length + teamSize > target) continue;
      const teamId = ulid();
      teams.push({
        id: teamId,
        weight_id: weight.id,
        events_id: eventId,
        contingent_id: contingents[teams.length % contingents.length].id,
      });
      for (let member = 0; member < teamSize; member += 1) {
        const sequence = String(participants.length + 1).padStart(4, "0");
        const athleteId = ulid();
        athletes.push({
          id: athleteId,
          national_id: `V2-DEMO-${sequence}`,
          name: `Demo Athlete ${sequence}`,
          gender: weight.gender,
        });
        participants.push({
          id: ulid(),
          external_id: `v2-demo-entry-${sequence}`,
          athletes_id: athleteId,
          participant_team_id: teamId,
          valid: true,
        });
      }
    }
  }
  await trx.batchInsert("participant_team", teams, 200);
  await trx.batchInsert("athletes", athletes, 200);
  await trx.batchInsert("participant", participants, 200);
  return summarize(trx, eventId);
}

async function summarize(trx, eventId) {
  const result = await trx("participant as p")
    .join("participant_team as t", "p.participant_team_id", "t.id")
    .join("weight as w", "t.weight_id", "w.id")
    .where("t.events_id", eventId)
    .first([
      trx.raw("count(*)::int as participants"),
      trx.raw("count(distinct p.athletes_id)::int as athletes"),
      trx.raw("count(distinct t.id)::int as teams"),
      trx.raw("count(distinct w.category_id)::int as categories"),
      trx.raw("count(distinct w.gender)::int as genders"),
      trx.raw("count(distinct w.weight_class_id)::int as classes"),
    ]);
  if (result.participants !== target) {
    throw new Error(`Demo event has ${result.participants} entries. Expected ${target}.`);
  }
  return { eventId, ...result };
}

(async () => {
  try {
    console.log(JSON.stringify(await db.transaction(seed), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await db.destroy();
  }
})();
